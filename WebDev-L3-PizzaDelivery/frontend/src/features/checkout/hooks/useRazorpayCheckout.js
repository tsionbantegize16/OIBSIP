import { useRef, useState } from "react";
import loadRazorpay from "@/features/checkout/lib/loadRazorpay";
import { createOrder, toOrderPayload, verifyPayment } from "@/features/checkout/api/orderApi";
import { getErrorMessage } from "@/shared/api/axiosClient";
import { env } from "@/shared/config/env";

const PLACEHOLDER_KEYS = ["", "rzp_test_your_key_id", "rzp_test_mock"];

/**
 * Checkout flow:
 *   1. POST /orders/create-order        -> PENDING order + Razorpay order
 *   2a. real keys: Razorpay modal opens  -> handler() on success
 *   2b. backend mock mode: simulated dialog (local dev only)
 *   3. POST /orders/verify-payment      -> PAID; onPaid() clears the draft
 *
 * phase: "idle" | "creating" | "paying" | "verifying" | "success"
 * If the modal is closed without paying, the PENDING order is reused for the
 * next attempt as long as the draft hasn't changed (no duplicate orders).
 */
export function useRazorpayCheckout({ items, user, onPaid }) {
  const [phase, setPhase] = useState("idle");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mockCheckout, setMockCheckout] = useState(null); // open simulated dialog
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [quote, setQuote] = useState(null); // { signature, total } from the server
  const pending = useRef(null); // { signature, data }
  const settled = useRef(false); // modal finished via handler (ignore ondismiss)

  const busy = phase === "creating" || phase === "paying" || phase === "verifying";

  const confirmPayment = async (data, response) => {
    settled.current = true;
    setMockCheckout(null);
    setPhase("verifying");
    setError("");
    try {
      const result = await verifyPayment({
        orderId: data.order._id,
        razorpayOrderId: response.razorpay_order_id,
        razorpayPaymentId: response.razorpay_payment_id,
        razorpaySignature: response.razorpay_signature,
      });
      pending.current = null;
      setConfirmedOrder(result.order);
      setPhase("success");
      onPaid?.(result.order);
    } catch (err) {
      // A rejected signature marks that order FAILED -> next attempt creates a new one.
      if (err.response?.status === 400) pending.current = null;
      setError(
        `${getErrorMessage(err, "We couldn't confirm your payment.")} ` +
          `If money was taken, contact support with order #${String(data.order._id).slice(-8)}.`
      );
      setPhase("idle");
    }
  };

  const cancel = (message = "Payment cancelled. Nothing was charged; your order is saved for when you're ready.") => {
    setMockCheckout(null);
    setNotice(message);
    setPhase("idle");
  };

  const startCheckout = async () => {
    if (busy || items.length === 0) return;
    setError("");
    setNotice("");
    setPhase("creating");

    // 1. Create (or reuse) the PENDING order.
    const signature = JSON.stringify(toOrderPayload(items));
    let data = pending.current?.signature === signature ? pending.current.data : null;
    if (!data) {
      try {
        data = await createOrder(items);
        pending.current = { signature, data };
      } catch (err) {
        setError(getErrorMessage(err, "Could not create your order."));
        setPhase("idle");
        return;
      }
    }
    setQuote({ signature, total: data.order.totalAmount });
    settled.current = false;

    // 2b. Backend in RAZORPAY_MOCK_MODE: simulated payment (no real gateway).
    if (data.mock) {
      setMockCheckout(data);
      setPhase("paying");
      return;
    }

    // 2a. Real Razorpay (test mode).
    const key = data.keyId || env.razorpayKeyId;
    if (PLACEHOLDER_KEYS.includes(key)) {
      setError("Razorpay key is not configured. Set RAZORPAY_KEY_ID in backend/.env (and VITE_RAZORPAY_KEY_ID).");
      setPhase("idle");
      return;
    }
    const loaded = await loadRazorpay();
    if (!loaded) {
      setError("Could not load Razorpay Checkout. Check your internet connection or ad blocker, then try again.");
      setPhase("idle");
      return;
    }

    const rzp = new window.Razorpay({
      key,
      amount: data.razorpayOrder.amount, // paise
      currency: data.razorpayOrder.currency || "INR",
      name: "Oasis Pizza Delivery",
      description: `Order #${String(data.order._id).slice(-8)}`,
      order_id: data.razorpayOrder.id,
      prefill: { name: user?.name || "", email: user?.email || "" },
      notes: { orderId: String(data.order._id) },
      theme: { color: "#d64218" },
      handler: (response) => confirmPayment(data, response),
      modal: {
        ondismiss: () => {
          if (!settled.current) cancel();
        },
      },
    });
    rzp.on("payment.failed", (response) => {
      // The modal stays open so the user can retry with another method.
      setError(`Payment failed: ${response.error?.description || "please try another method."}`);
    });
    setPhase("paying");
    rzp.open();
  };

  // Simulated gateway (mock mode only).
  const simulateSuccess = () =>
    mockCheckout &&
    confirmPayment(mockCheckout, {
      razorpay_order_id: mockCheckout.razorpayOrder.id,
      razorpay_payment_id: `pay_mock_${Date.now()}`,
      razorpay_signature: "mock_signature",
    });

  const simulateFailure = () => {
    setMockCheckout(null);
    setError("Simulated payment failure. No money was taken; you can try again.");
    setPhase("idle");
  };

  // Draft changed since the last attempt -> forget the stale server total.
  const signatureNow = JSON.stringify(toOrderPayload(items));
  const currentServerTotal = quote?.signature === signatureNow ? quote.total : null;

  return {
    phase,
    busy,
    error,
    notice,
    confirmedOrder,
    serverTotal: currentServerTotal,
    mockCheckout,
    startCheckout,
    simulateSuccess,
    simulateFailure,
    cancelMock: () => cancel(),
  };
}
