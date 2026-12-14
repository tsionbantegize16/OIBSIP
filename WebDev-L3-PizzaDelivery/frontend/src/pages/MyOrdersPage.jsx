import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, RefreshCw } from "lucide-react";
import { getMyOrders } from "../services/orderService";
import { getErrorMessage } from "../api/axiosClient";
import Alert from "../components/ui/Alert";
import { formatPrice } from "../utils/format";

const PAYMENT_CLASS = { PAID: "stock-in", PENDING: "stock-low", FAILED: "stock-out" };

// Simple order history (GET /api/orders/my-orders). Live Socket.io status
// tracking is added to this page in the next module.
export default function MyOrdersPage() {
  const [state, setState] = useState({ loading: true, error: "", orders: [] });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    getMyOrders()
      .then((data) => active && setState({ loading: false, error: "", orders: data.orders }))
      .catch(
        (err) =>
          active && setState({ loading: false, error: getErrorMessage(err, "Could not load your orders."), orders: [] })
      );
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const refresh = () => {
    setState((s) => ({ ...s, loading: true }));
    setReloadKey((k) => k + 1);
  };

  return (
    <main className="dashboard narrow">
      <div className="page-head">
        <h1 className="page-title">My orders</h1>
        <button type="button" className="btn btn-ghost" onClick={refresh} disabled={state.loading}>
          <RefreshCw size={16} className={state.loading ? "spin" : undefined} aria-hidden="true" /> Refresh
        </button>
      </div>

      {state.error && <Alert type="error">{state.error}</Alert>}

      {!state.loading && !state.error && state.orders.length === 0 && (
        <div className="empty-state">
          <ClipboardList size={36} className="card-icon" aria-hidden="true" />
          <p>You haven't placed any orders yet.</p>
          <Link to="/dashboard" className="btn btn-primary">
            Order a pizza
          </Link>
        </div>
      )}

      <ul className="order-list">
        {state.orders.map((order) => (
          <li key={order._id} className="order-card">
            <div className="order-card-head">
              <div>
                <strong>Order #{order._id.slice(-8)}</strong>
                <div className="muted small">{new Date(order.createdAt).toLocaleString()}</div>
              </div>
              <div className="order-badges">
                <span className={`stock-badge ${PAYMENT_CLASS[order.paymentStatus] || ""}`}>
                  {order.paymentStatus}
                </span>
                {order.paymentStatus === "PAID" && <span className="badge">{order.orderStatus}</span>}
              </div>
            </div>
            <p className="small">
              {order.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}
            </p>
            <div className="order-card-foot">
              <span className="muted small">
                {order.paymentStatus === "PENDING" && "Payment not completed"}
                {order.paymentStatus === "FAILED" && "Payment failed"}
              </span>
              <strong>{formatPrice(order.totalAmount)}</strong>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
