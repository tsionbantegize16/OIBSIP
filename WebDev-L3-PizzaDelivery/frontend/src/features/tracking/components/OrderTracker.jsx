import { History } from "lucide-react";
import OrderProgress from "@/shared/ui/OrderProgress";
import { formatPrice, formatDateTime } from "@/shared/lib/format";
import { customSummary, shortId } from "@/domain/orderStatus";

const PAYMENT_CLASS = { PAID: "stock-in", PENDING: "stock-low", FAILED: "stock-out" };

const HEADLINES = {
  "Order Received": "We've got your order",
  "In Kitchen": "Your pizza is in the oven",
  "Sent to Delivery": "Out for delivery!",
};

/** One customer order with its live 3-stage progress. */
export default function OrderTracker({ order, highlighted = false }) {
  const paid = order.paymentStatus === "PAID";

  return (
    <article className={`tracker-card${highlighted ? " is-updated" : ""}`} aria-labelledby={`order-${order._id}`}>
      <header className="tracker-head">
        <div>
          <h3 id={`order-${order._id}`}>
            Order {shortId(order._id)}
            {highlighted && <span className="badge update-badge">Updated</span>}
          </h3>
          <span className="muted small">{formatDateTime(order.createdAt)}</span>
        </div>
        <div className="tracker-meta">
          <span className={`stock-badge ${PAYMENT_CLASS[order.paymentStatus] || ""}`}>{order.paymentStatus}</span>
          <strong>{formatPrice(order.totalAmount)}</strong>
        </div>
      </header>

      {paid ? (
        <>
          <p className="tracker-headline" aria-live="polite">
            {HEADLINES[order.orderStatus] || order.orderStatus}
          </p>
          <OrderProgress order={order} />
        </>
      ) : (
        <p className="muted small">
          {order.paymentStatus === "PENDING"
            ? "Payment not completed. This order won't be prepared until it's paid."
            : "Payment failed. This order won't be prepared."}
        </p>
      )}

      <ul className="tracker-items">
        {order.items.map((item) => (
          <li key={item._id}>
            <span>
              {item.quantity} × {item.itemType === "custom" ? "Custom Pizza" : item.name}
              {item.itemType === "custom" && (
                <span className="muted small"> - {customSummary(item.customConfig)}</span>
              )}
            </span>
            <span>{formatPrice(item.lineTotal)}</span>
          </li>
        ))}
      </ul>

      {paid && order.statusHistory?.length > 0 && (
        <details className="tracker-history">
          <summary>
            <History size={14} aria-hidden="true" /> Status history
          </summary>
          <ol>
            {order.statusHistory.map((h, i) => (
              <li key={i}>
                <span className="muted small">{formatDateTime(h.updatedAt)}</span> <strong>{h.status}</strong>
                {h.note && <span className="muted"> - {h.note}</span>}
              </li>
            ))}
          </ol>
        </details>
      )}
    </article>
  );
}
