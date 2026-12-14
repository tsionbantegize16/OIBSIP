import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useLiveOrders } from "@/features/tracking/hooks/useLiveOrders";
import { getMyOrders } from "@/features/tracking/api/trackingApi";
import OrderTracker from "./OrderTracker";
import LiveSyncStatus from "./LiveSyncStatus";
import Alert from "@/shared/ui/Alert";

// Stable fetcher for useLiveOrders (GET /api/orders/my-orders).
const fetchMyOrders = () => getMyOrders().then((d) => ({ orders: d.orders }));

/**
 * Customer's orders with live status.
 * variant="dashboard": only PAID orders, newest 3, hidden when there are none.
 * variant="page": every order.
 */
export default function LiveOrdersSection({ variant = "page" }) {
  const { orders, loading, error, connection, lastSynced, flashIds, refresh } = useLiveOrders(fetchMyOrders);
  const isDashboard = variant === "dashboard";

  const visible = isDashboard ? orders.filter((o) => o.paymentStatus === "PAID").slice(0, 3) : orders;

  if (isDashboard && !loading && !error && visible.length === 0) return null;

  return (
    <section className="section" aria-labelledby="live-orders-title">
      <div className="section-head">
        <h2 id="live-orders-title" className="section-title">
          {isDashboard ? "Track your orders" : "Your orders"}
        </h2>
        <LiveSyncStatus connection={connection} lastSynced={lastSynced} onRefresh={refresh} loading={loading} />
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {loading && orders.length === 0 ? (
        <div className="tracker-card skeleton" style={{ minHeight: 180 }} aria-busy="true" />
      ) : visible.length === 0 ? (
        !error && (
          <div className="empty-state">
            <p>You haven't placed any orders yet.</p>
            <Link to="/dashboard" className="btn btn-primary">
              Order a pizza
            </Link>
          </div>
        )
      ) : (
        <div className="tracker-list">
          {visible.map((order) => (
            <OrderTracker key={order._id} order={order} highlighted={flashIds.includes(order._id)} />
          ))}
        </div>
      )}

      {isDashboard && orders.length > visible.length && (
        <Link to="/orders" className="see-all">
          View all orders <ArrowRight size={14} aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}
