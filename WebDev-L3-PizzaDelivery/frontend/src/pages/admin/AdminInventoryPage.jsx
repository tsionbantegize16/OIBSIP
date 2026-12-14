import { useCallback, useEffect, useMemo, useState } from "react";
import { BellRing, Boxes, LoaderCircle, RefreshCw, Search } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useOrderSocket } from "@/shared/realtime/useOrderSocket";
import { getInventory, runLowStockCheck } from "@/features/admin/api/adminApi";
import { getErrorMessage } from "@/shared/api/axiosClient";
import InventoryRow from "@/features/admin/components/InventoryRow";
import Alert from "@/shared/ui/Alert";
import { formatDateTime, formatTime } from "@/shared/lib/format";

const CATEGORIES = [
  { value: "base", label: "Pizza bases" },
  { value: "sauce", label: "Sauces" },
  { value: "cheese", label: "Cheese types" },
  { value: "vegetable", label: "Vegetables" },
];

const OFFLINE_POLL_MS = 30000;

export default function AdminInventoryPage() {
  const { token } = useAuth();
  const [data, setData] = useState({ items: [], loading: true, error: "", lastSynced: null });
  const [category, setCategory] = useState("all");
  const [lowOnly, setLowOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [alertState, setAlertState] = useState({ busy: false, result: null, error: "" });

  const load = useCallback(async () => {
    try {
      const res = await getInventory();
      setData({ items: res.items, loading: false, error: "", lastSynced: new Date() });
    } catch (err) {
      setData((d) => ({ ...d, loading: false, error: getErrorMessage(err, "Could not load inventory.") }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // A paid order deducts stock on the server -> refetch to show it.
  const onOrderEvent = useCallback(
    (payload) => {
      if (payload.paymentStatus === "PAID") load();
    },
    [load]
  );
  const connection = useOrderSocket(token, onOrderEvent);

  useEffect(() => {
    if (connection === "live") return undefined;
    const id = setInterval(load, OFFLINE_POLL_MS);
    return () => clearInterval(id);
  }, [connection, load]);

  const replaceItem = (updated) =>
    setData((d) => ({ ...d, items: d.items.map((i) => (i._id === updated._id ? { ...i, ...updated } : i)) }));

  const runCheck = async () => {
    setAlertState({ busy: true, result: null, error: "" });
    try {
      const result = await runLowStockCheck();
      setAlertState({ busy: false, result, error: "" });
    } catch (err) {
      setAlertState({ busy: false, result: null, error: getErrorMessage(err, "Alert check failed.") });
    }
  };

  const stats = useMemo(() => {
    const out = data.items.filter((i) => i.stockQty <= 0).length;
    const low = data.items.filter((i) => i.stockQty > 0 && i.stockQty <= i.lowStockThreshold).length;
    return { total: data.items.length, low, out };
  }, [data.items]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.items.filter(
      (i) =>
        (category === "all" || i.category === category) &&
        (!lowOnly || i.stockQty <= i.lowStockThreshold) &&
        (!q || i.name.toLowerCase().includes(q))
    );
  }, [data.items, category, lowOnly, search]);

  const groups = CATEGORIES.map((c) => ({ ...c, items: visible.filter((i) => i.category === c.value) })).filter(
    (g) => g.items.length > 0
  );

  const result = alertState.result;

  return (
    <main className="dashboard">
      <div className="page-head">
        <div>
          <h1 className="page-title">Inventory</h1>
          <p className="muted">
            Stock drops automatically when orders are paid. Restock here.
            {data.lastSynced && ` Updated ${formatTime(data.lastSynced)}.`}{" "}
            {connection === "live" ? "Live." : "Live updates paused, refreshing every 30s."}
          </p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-ghost" onClick={load} disabled={data.loading}>
            <RefreshCw size={16} className={data.loading ? "spin" : undefined} aria-hidden="true" /> Refresh
          </button>
          <button type="button" className="btn btn-dark" onClick={runCheck} disabled={alertState.busy}>
            {alertState.busy ? (
              <LoaderCircle size={16} className="spin" aria-hidden="true" />
            ) : (
              <BellRing size={16} aria-hidden="true" />
            )}
            Run Low-Stock Alert Check Now
          </button>
        </div>
      </div>

      {/* Alert check result */}
      {alertState.error && <Alert type="error">{alertState.error}</Alert>}
      {result && (
        <Alert
          type={result.lowStockCount === 0 ? "success" : result.alertSent ? "warning" : "error"}
          title={
            result.lowStockCount === 0
              ? "All ingredients are above their thresholds"
              : `${result.lowStockCount} ingredient(s) low on stock`
          }
        >
          {result.lowStockCount > 0 && (
            <>
              {result.alertSent
                ? `Alert email ${result.preview ? "logged (SMTP not configured, dev preview)" : "sent"} to ${result.recipient}.`
                : `Alert NOT sent: ${result.error || "unknown error"}.`}
              <ul className="alert-list">
                {result.items.map((i) => (
                  <li key={i.id}>
                    <strong>{i.name}</strong> ({i.category}): {i.stockQty} left, threshold {i.lowStockThreshold}
                  </li>
                ))}
              </ul>
            </>
          )}
          <span className="small">Checked {formatDateTime(result.checkedAt)}.</span>
        </Alert>
      )}

      <div className="stat-tiles">
        <div className="stat-tile">
          <Boxes size={20} aria-hidden="true" />
          <span className="stat-value">{stats.total}</span>
          <span className="muted small">Ingredients</span>
        </div>
        <div className={`stat-tile${stats.low ? " tile-warning" : ""}`}>
          <span className="stat-value">{stats.low}</span>
          <span className="small">Low stock</span>
        </div>
        <div className={`stat-tile${stats.out ? " tile-error" : ""}`}>
          <span className="stat-value">{stats.out}</span>
          <span className="small">Out of stock</span>
        </div>
      </div>

      <div className="menu-toolbar">
        <div className="chip-group" role="group" aria-label="Filter by category">
          {[{ value: "all", label: "All" }, ...CATEGORIES].map((c) => (
            <button
              key={c.value}
              type="button"
              className={`chip${category === c.value ? " chip-active" : ""}`}
              aria-pressed={category === c.value}
              onClick={() => setCategory(c.value)}
            >
              {c.label}
            </button>
          ))}
          <label className="chip chip-toggle">
            <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />
            Low stock only
          </label>
        </div>
        <label className="search-box">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search ingredients</span>
          <input type="search" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </div>

      {data.error && <Alert type="error">{data.error}</Alert>}

      {data.loading && data.items.length === 0 ? (
        <div className="skeleton" style={{ minHeight: 300, borderRadius: 12 }} aria-busy="true" />
      ) : groups.length === 0 ? (
        <div className="empty-state">
          <p>No ingredients match these filters.</p>
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.value} className="inv-group" aria-labelledby={`inv-${group.value}`}>
            <h2 id={`inv-${group.value}`} className="inv-group-title">
              {group.label} <span className="muted small">({group.items.length})</span>
            </h2>
            <div className="table-wrap">
              <table className="inv-table">
                <thead>
                  <tr>
                    <th scope="col">Ingredient</th>
                    <th scope="col">Status</th>
                    <th scope="col">Stock</th>
                    <th scope="col">Low-stock at ≤</th>
                    <th scope="col">Price (₹)</th>
                    <th scope="col">Available</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {group.items.map((item) => (
                    <InventoryRow key={item._id} item={item} onSaved={replaceItem} />
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))
      )}
    </main>
  );
}
