import { Link } from "react-router-dom";
import { ClipboardList, PartyPopper } from "lucide-react";
import { formatPrice } from "@/shared/lib/format";

/** Shown after POST /api/orders/verify-payment succeeds. */
export default function OrderConfirmation({ order }) {
  return (
    <section className="confirmation" aria-labelledby="confirm-title">
      <div className="confirmation-icon" aria-hidden="true">
        <PartyPopper size={34} />
      </div>
      <h1 id="confirm-title">Order confirmed!</h1>
      <p className="muted">Thanks! Your payment went through and the kitchen has your order.</p>

      <dl className="confirmation-details">
        <div>
          <dt>Order ID</dt>
          <dd>
            <code>{order._id}</code>
          </dd>
        </div>
        <div>
          <dt>Payment</dt>
          <dd>
            <span className="stock-badge stock-in">{order.paymentStatus}</span>
          </dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>
            <span className="badge">{order.orderStatus}</span>
          </dd>
        </div>
        <div>
          <dt>Total paid</dt>
          <dd className="confirmation-total">{formatPrice(order.totalAmount)}</dd>
        </div>
      </dl>

      <ul className="confirmation-items">
        {order.items.map((item) => (
          <li key={item._id}>
            <span>
              {item.quantity} × {item.name}
            </span>
            <span>{formatPrice(item.lineTotal)}</span>
          </li>
        ))}
      </ul>

      <div className="confirmation-actions">
        <Link to="/orders" className="btn btn-primary">
          <ClipboardList size={18} aria-hidden="true" /> View my orders
        </Link>
        <Link to="/dashboard" className="btn btn-ghost">
          Order something else
        </Link>
      </div>
    </section>
  );
}
