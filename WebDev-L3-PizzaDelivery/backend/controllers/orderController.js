const crypto = require("crypto");
const env = require("../config/env");
const Order = require("../models/Order");
const httpError = require("../utils/httpError");
const { priceOrderItems } = require("../services/orderPricing");
const { getRazorpay, isRazorpayConfigured, isMockMode } = require("../config/razorpay");
const { deductStockForOrder } = require("../services/inventoryService");
const { emitOrderStatusUpdate } = require("../sockets/orderSocket");

/**
 * Runs after an order is confirmed as PAID.
 * Stock deduction is guarded inside deductStockForOrder (atomic
 * inventoryDeducted flag), so calling this more than once is safe.
 * Low-stock emails are sent by the node-cron job (jobs/lowStockCron.js).
 * The Socket.io "order:statusUpdated" event is emitted by verifyPayment.
 */
const onOrderPaid = async (order) => {
  try {
    const r = await deductStockForOrder(order);
    if (r.skipped) return r;

    const problems = [...r.shortfalls, ...r.missing];
    if (problems.length) {
      console.warn(
        `[inventory] Order ${order._id}: stock problems -`,
        problems.map((p) => `${p.name || p.ingredientId} needed ${p.needed}, had ${p.available ?? 0}`).join("; ")
      );
    }
    console.log(`[inventory] Order ${order._id}: deducted ${r.deducted.length + r.shortfalls.length} ingredient(s)`);
    return r;
  } catch (err) {
    // Payment is already confirmed; never fail the response because of stock.
    console.error(`[inventory] Order ${order._id}: deduction failed -`, err.message);
    return null;
  }
};

const canAccessOrder = (user, order) =>
  user.role === "admin" || String(order.user) === String(user._id);

const safeEqual = (a, b) => {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
};

// POST /api/orders/create-order
const createOrder = async (req, res) => {
  const mock = isMockMode();
  if (!isRazorpayConfigured() && !mock) {
    throw httpError(
      503,
      "Payments are not configured. Set RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET (test keys), or RAZORPAY_MOCK_MODE=true for local development."
    );
  }

  // Server-side prices and total; anything price-like in the body is ignored.
  const { items, totalAmount } = await priceOrderItems(req.body.items);
  if (totalAmount <= 0) throw httpError(400, "Order total must be greater than zero");

  const order = new Order({
    user: req.user._id,
    items,
    totalAmount,
    paymentStatus: "PENDING",
    paymentMode: mock ? "mock" : "razorpay",
    orderStatus: "Order Received",
    statusHistory: [{ status: "Order Received", note: "Order created, awaiting payment" }],
  });

  const amountInPaise = Math.round(totalAmount * 100);
  const receipt = `ord_${order._id}`; // Razorpay limit: 40 chars

  let razorpayOrder;
  if (mock) {
    razorpayOrder = {
      id: `order_mock_${crypto.randomBytes(8).toString("hex")}`,
      entity: "order",
      amount: amountInPaise,
      currency: "INR",
      receipt,
      status: "created",
      mock: true,
    };
  } else {
    try {
      razorpayOrder = await getRazorpay().orders.create({
        amount: amountInPaise,
        currency: "INR",
        receipt,
        notes: { orderId: String(order._id), userId: String(req.user._id) },
      });
    } catch (err) {
      const reason = err?.error?.description || err.message || "unknown error";
      throw httpError(502, `Could not create Razorpay order: ${reason}`);
    }
  }

  order.razorpayOrderId = razorpayOrder.id;
  await order.save();

  res.status(201).json({
    success: true,
    order,
    razorpayOrder,
    keyId: mock ? "rzp_test_mock" : env.RAZORPAY_KEY_ID,
    mock,
  });
};

// POST /api/orders/verify-payment
const verifyPayment = async (req, res) => {
  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

  const order = await Order.findById(orderId);
  if (!order || !canAccessOrder(req.user, order)) {
    throw httpError(404, "Order not found");
  }
  if (order.razorpayOrderId !== razorpayOrderId) {
    throw httpError(400, "razorpayOrderId does not match this order");
  }

  // Idempotent: confirming an already-paid order just returns it.
  if (order.paymentStatus === "PAID") {
    // Self-heal: if an earlier attempt crashed before deducting, do it now.
    // deductStockForOrder never deducts twice.
    if (!order.inventoryDeducted) await onOrderPaid(order);
    return res.json({ success: true, order, message: "Payment already verified" });
  }

  let valid;
  if (order.paymentMode === "mock") {
    if (!isMockMode()) {
      throw httpError(400, "Mock payments are disabled; create a new order with real Razorpay test keys");
    }
    valid = true; // simulated local payment, no real money involved
  } else {
    if (!isRazorpayConfigured()) {
      throw httpError(503, "RAZORPAY_KEY_SECRET is not configured; cannot verify payment");
    }
    const expected = crypto
      .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");
    valid = safeEqual(expected, razorpaySignature);
  }

  if (!valid) {
    order.paymentStatus = "FAILED";
    order.statusHistory.push({ status: "Payment Failed", note: "Signature verification failed" });
    await order.save();
    emitOrderStatusUpdate(order);
    throw httpError(400, "Payment verification failed: invalid signature");
  }

  order.paymentStatus = "PAID";
  order.razorpayPaymentId = razorpayPaymentId;
  order.razorpaySignature = razorpaySignature;
  order.paidAt = new Date();
  order.orderStatus = "Order Received";
  order.statusHistory.push({
    status: "Order Received",
    note: order.paymentMode === "mock" ? "Payment confirmed (mock)" : "Payment confirmed via Razorpay",
  });
  await order.save();

  await onOrderPaid(order);
  emitOrderStatusUpdate(order); // customer + admins see the paid order live

  res.json({ success: true, order });
};

// GET /api/orders/my-orders
const getMyOrders = async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, count: orders.length, orders });
};

module.exports = { createOrder, verifyPayment, getMyOrders };
