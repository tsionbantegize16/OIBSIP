import { useState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import OrderProgress from "@/shared/ui/OrderProgress";
import Alert from "@/shared/ui/Alert";
import { updateOrderStatus } from "@/features/admin/api/adminApi";
import { getErrorMessage } from "@/shared/api/axiosClient";
import { formatPrice, formatDateTime } from "@/shared/lib/format";
import { ORDER_FLOW, customSummary, nextStatus, shortId } from "@/domain/orderStatus";

const PAYMENT_CLASS = { PAID: "stock-in", PENDING: "stock-low", FAILED: "stock-out" };

/**
 * One order in the admin panel.
 * Normal flow: one step forward (Order Received -> In Kitchen -> Sent to Delivery).
 * "Correct status" sends force: true with a required note (backend rule).
 */
export default function AdminOrderRow({ order, highlighted, onUpdated }) {
  const [note, setNote] = useState("");
  const [correction, setCorrection] = useState({ status: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { type, text }

  const paid = order.paymentStatus === "PAID";
  const next = nextStatus(order.orderStatus);

  const submit = async (payload) => {
    setBusy(true);
    setMessage(null);
    try {
      const updated = await updateOrderStatus(order._id, payload);
      onUpdated(updated);
      setNote("");
      setCorrection({ status: "", note: "" });
      setMessage({ type: "success", text: `Moved to "${updated.orderStatus}". The customer sees it live.` });
    } catch (err) {
      setMessage({ type: "error", text: getErrorMessage(err, "Could not update the status.") });
    } finally {
      setBusy(false);
    }
  };

  const advance = () => submit({ orderStatus: next, note: note.trim() });

  const applyCorrection = (e) => {
    e.preventDefault();
    if (!correction.status || !correction.note.trim()) {
      setMessage({ type: "error", text: "Choose a status and write a note for the correction." });
      return;
    }
    submit({ orderStatus: correction.status, note: correction.note.trim(), force: true });
  };

  return (
    <article className={`admin-order${highlighted ? " is-updated" : ""}`} aria-labelledby={`admin-order-${order._id}`}>
      <div className="admin-order-grid">
        <div className="admin-order-info">
          <h3 id={`admin-order-${order._id}`}>
            {shortId(order._id)}
            {highlighted && <span className="badge update-badge">Updated</span>}
          </h3>
          <span className="muted small">{formatDateTime(order.createdAt)}</span>
          <div className="customer">
            <strong>{order.user?.name || "Unknown customer"}</strong>
            <span className="muted small">{order.user?.email}</span>
          </div>
        </div>

        <ul className="admin-order-items">
          {order.items.map((item) => (
            <li key={item._id}>
              <strong>{item.quantity} ×</strong> {item.itemType === "custom" ? "Custom Pizza" : item.name}
              {item.itemType === "custom" && (
                <div className="muted small">{customSummary(item.customConfig)}</div>
              )}
            </li>
          ))}
        </ul>

        <div className="admin-order-money">
          <strong>{formatPrice(order.totalAmount)}</strong>
          <span className={`stock-badge ${PAYMENT_CLASS[order.paymentStatus] || ""}`}>{order.paymentStatus}</span>
        </div>
      </div>

      {paid ? (
        <div className="admin-order-status">
          <OrderProgress order={order} compact />

          {next ? (
            <div className="advance-row">
              <label className="sr-only" htmlFor={`note-${order._id}`}>
                Note for this status change (optional)
              </label>
              <input
                id={`note-${order._id}`}
                className="text-input"
                placeholder="Note (optional), e.g. Chef started"
                value={note}
                maxLength={200}
                onChange={(e) => setNote(e.target.value)}
                disabled={busy}
              />
              <button type="button" className="btn btn-primary" onClick={advance} disabled={busy}>
                {busy ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : null}
                Move to {next} <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <p className="muted small">Final stage reached.</p>
          )}

          <details className="correction">
            <summary>Correct status</summary>
            <form onSubmit={applyCorrection} className="correction-form">
              <label>
                <span className="sr-only">Correct to status</span>
                <select
                  className="text-input"
                  value={correction.status}
                  onChange={(e) => setCorrection((c) => ({ ...c, status: e.target.value }))}
                  disabled={busy}
                >
                  <option value="">Choose status…</option>
                  {ORDER_FLOW.filter((s) => s !== order.orderStatus).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grow">
                <span className="sr-only">Reason (required)</span>
                <input
                  className="text-input"
                  placeholder="Reason (required)"
                  value={correction.note}
                  maxLength={200}
                  onChange={(e) => setCorrection((c) => ({ ...c, note: e.target.value }))}
                  disabled={busy}
                />
              </label>
              <button type="submit" className="btn btn-ghost" disabled={busy}>
                Apply
              </button>
            </form>
          </details>
        </div>
      ) : (
        <p className="muted small admin-order-status">
          {order.paymentStatus === "PENDING" ? "Awaiting payment. Status can't change yet." : "Payment failed."}
        </p>
      )}

      {message && <Alert type={message.type}>{message.text}</Alert>}
    </article>
  );
}
