import { useCallback, useState } from "react";
import { ChevronLeft, ChevronRight, ClipboardList } from "lucide-react";
import { useLiveOrders } from "@/features/tracking/hooks/useLiveOrders";
import { getAdminOrders } from "@/features/admin/api/adminApi";
import AdminOrderRow from "@/features/admin/components/AdminOrderRow";
import LiveSyncStatus from "@/features/tracking/components/LiveSyncStatus";
import Alert from "@/shared/ui/Alert";
import { ORDER_FLOW, PAYMENT_STATUSES } from "@/domain/orderStatus";

const PAGE_SIZE = 20;

export default function AdminOrdersPage() {
  const [filters, setFilters] = useState({ orderStatus: "", paymentStatus: "PAID", page: 1 });

  // New function only when filters change -> useLiveOrders refetches.
  const fetchOrders = useCallback(
    () =>
      getAdminOrders({
        limit: PAGE_SIZE,
        page: filters.page,
        ...(filters.orderStatus && { orderStatus: filters.orderStatus }),
        ...(filters.paymentStatus && { paymentStatus: filters.paymentStatus }),
      }).then((d) => ({ orders: d.orders, meta: { total: d.total, page: d.page, pages: d.pages } })),
    [filters]
  );

  // Filtered list: refetch on every live event so orders enter/leave the filter.
  const { orders, meta, loading, error, connection, lastSynced, flashIds, refresh, replaceOrder } = useLiveOrders(
    fetchOrders,
    { refetchOnEvent: true }
  );

  const setFilter = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }));
  const goToPage = (page) => setFilters((f) => ({ ...f, page }));

  return (
    <main className="dashboard">
      <div className="page-head">
        <div>
          <h1 className="page-title">Orders</h1>
          <p className="muted">Move paid orders through Order Received → In Kitchen → Sent to Delivery.</p>
        </div>
        <LiveSyncStatus connection={connection} lastSynced={lastSynced} onRefresh={refresh} loading={loading} />
      </div>

      <div className="filter-bar" role="group" aria-label="Filter orders">
        <label>
          <span>Order status</span>
          <select className="text-input" value={filters.orderStatus} onChange={setFilter("orderStatus")}>
            <option value="">All statuses</option>
            {ORDER_FLOW.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Payment</span>
          <select className="text-input" value={filters.paymentStatus} onChange={setFilter("paymentStatus")}>
            <option value="">All payments</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        {meta && <span className="muted small filter-count">{meta.total} order(s)</span>}
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {loading && orders.length === 0 ? (
        <div className="admin-order skeleton" style={{ minHeight: 160 }} aria-busy="true" />
      ) : orders.length === 0 ? (
        !error && (
          <div className="empty-state">
            <ClipboardList size={32} className="card-icon" aria-hidden="true" />
            <p>No orders match these filters.</p>
          </div>
        )
      ) : (
        <div className="admin-order-list">
          {orders.map((order) => (
            <AdminOrderRow
              key={order._id}
              order={order}
              highlighted={flashIds.includes(order._id)}
              onUpdated={replaceOrder}
            />
          ))}
        </div>
      )}

      {meta && meta.pages > 1 && (
        <nav className="pagination" aria-label="Pages">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => goToPage(filters.page - 1)}
            disabled={filters.page <= 1}
          >
            <ChevronLeft size={16} aria-hidden="true" /> Previous
          </button>
          <span className="muted small">
            Page {meta.page} of {meta.pages}
          </span>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => goToPage(filters.page + 1)}
            disabled={filters.page >= meta.pages}
          >
            Next <ChevronRight size={16} aria-hidden="true" />
          </button>
        </nav>
      )}
    </main>
  );
}
