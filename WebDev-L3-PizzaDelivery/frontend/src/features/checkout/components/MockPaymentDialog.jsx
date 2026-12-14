import { useEffect, useRef } from "react";
import { CircleCheck, CircleX, FlaskConical } from "lucide-react";
import { formatPrice } from "@/shared/lib/format";

/**
 * Local-dev stand-in for the Razorpay modal, shown only when the backend runs
 * with RAZORPAY_MOCK_MODE=true and no real keys. Uses the native <dialog>
 * (focus trap + Escape to close).
 */
export default function MockPaymentDialog({ checkout, onSuccess, onFailure, onCancel }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (checkout && dialog && !dialog.open) dialog.showModal();
    if (!checkout && dialog?.open) dialog.close();
  }, [checkout]);

  return (
    <dialog
      ref={ref}
      className="mock-dialog"
      aria-labelledby="mock-title"
      onCancel={(e) => {
        e.preventDefault(); // Escape -> our cancel handler
        onCancel();
      }}
    >
      {checkout && (
        <div className="mock-dialog-body">
          <div className="auth-icon" aria-hidden="true">
            <FlaskConical size={26} />
          </div>
          <h2 id="mock-title">Test payment (simulated)</h2>
          <p className="muted small">
            The backend has no Razorpay keys and runs in mock mode, so no real checkout opens. Choose
            an outcome to test the flow. No money is involved.
          </p>
          <dl className="mock-details">
            <div>
              <dt>Amount</dt>
              <dd>{formatPrice(checkout.order.totalAmount)}</dd>
            </div>
            <div>
              <dt>Razorpay order</dt>
              <dd>
                <code>{checkout.razorpayOrder.id}</code>
              </dd>
            </div>
          </dl>
          <div className="mock-actions">
            <button type="button" className="btn btn-primary" onClick={onSuccess} autoFocus>
              <CircleCheck size={18} aria-hidden="true" /> Simulate success
            </button>
            <button type="button" className="btn btn-ghost" onClick={onFailure}>
              <CircleX size={18} aria-hidden="true" /> Simulate failure
            </button>
          </div>
          <button type="button" className="link-button small" onClick={onCancel}>
            Cancel
          </button>
        </div>
      )}
    </dialog>
  );
}
