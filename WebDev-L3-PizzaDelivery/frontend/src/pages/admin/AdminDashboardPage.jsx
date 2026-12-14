import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bike, BookOpen, Boxes, ExternalLink, UserCog, ChefHat, ClipboardList, TriangleAlert } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useOrderSocket } from "@/shared/realtime/useOrderSocket";
import { getAdminOrders, getInventory } from "@/features/admin/api/adminApi";
import { API_DOCS_URL } from "@/shared/config/env";

// Counts for the overview cards (each a cheap limit=1 query for its total).
const loadStats = async () => {
  const count = (params) => getAdminOrders({ ...params, paymentStatus: "PAID", limit: 1 }).then((d) => d.total);
  const [received, kitchen, delivery, inventory] = await Promise.all([
    count({ orderStatus: "Order Received" }),
    count({ orderStatus: "In Kitchen" }),
    count({ orderStatus: "Sent to Delivery" }),
    getInventory(),
  ]);
  const out = inventory.items.filter((i) => i.stockQty <= 0).length;
  return { received, kitchen, delivery, low: inventory.lowStockCount - out, out };
};

export default function AdminDashboardPage() {
  const { user, token } = useAuth();
  const [stats, setStats] = useState(null);

  const refresh = useCallback(() => {
    loadStats()
      .then(setStats)
      .catch(() => setStats(null));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Any order event (new paid order, status change) -> recount.
  const connection = useOrderSocket(token, refresh);

  const value = (n) => (stats ? n : "–");

  return (
    <main className="dashboard">
      <section className="dashboard-hero">
        <div>
          <h1>Admin dashboard</h1>
          <p className="muted">
            Signed in as {user?.email}. {connection === "live" ? "Live updates on." : "Connecting to live updates…"}
          </p>
        </div>
      </section>

      <div className="stat-tiles">
        <div className="stat-tile">
          <ClipboardList size={20} aria-hidden="true" />
          <span className="stat-value">{value(stats?.received)}</span>
          <span className="small">New (Order Received)</span>
        </div>
        <div className="stat-tile">
          <ChefHat size={20} aria-hidden="true" />
          <span className="stat-value">{value(stats?.kitchen)}</span>
          <span className="small">In Kitchen</span>
        </div>
        <div className="stat-tile">
          <Bike size={20} aria-hidden="true" />
          <span className="stat-value">{value(stats?.delivery)}</span>
          <span className="small">Sent to Delivery</span>
        </div>
        <div className={`stat-tile${stats?.low || stats?.out ? " tile-warning" : ""}`}>
          <TriangleAlert size={20} aria-hidden="true" />
          <span className="stat-value">{stats ? stats.low + stats.out : "–"}</span>
          <span className="small">Ingredients low / out</span>
        </div>
      </div>

      <div className="card-grid">
        <Link to="/admin/orders" className="card card-link">
          <ClipboardList size={28} className="card-icon" aria-hidden="true" />
          <h2>Manage orders</h2>
          <p className="muted">See paid orders live and move them to In Kitchen and Sent to Delivery.</p>
          <span className="card-cta">
            Open orders <ArrowRight size={16} aria-hidden="true" />
          </span>
        </Link>
        <Link to="/admin/inventory" className="card card-link">
          <Boxes size={28} className="card-icon" aria-hidden="true" />
          <h2>Inventory</h2>
          <p className="muted">Check stock levels, restock ingredients and run low-stock alerts.</p>
          <span className="card-cta">
            Open inventory <ArrowRight size={16} aria-hidden="true" />
          </span>
        </Link>
        <Link to="/admin/menu" className="card card-link">
          <BookOpen size={28} className="card-icon" aria-hidden="true" />
          <h2>Menu &amp; recipes</h2>
          <p className="muted">See every pizza, its recipe stock and how many more the kitchen can make.</p>
          <span className="card-cta">
            Open menu <ArrowRight size={16} aria-hidden="true" />
          </span>
        </Link>
        <Link to="/profile" className="card card-link">
          <UserCog size={28} className="card-icon" aria-hidden="true" />
          <h2>My account</h2>
          <p className="muted">Your admin profile, password reset and developer tools.</p>
          <span className="card-cta">
            Open profile <ArrowRight size={16} aria-hidden="true" />
          </span>
        </Link>
        <a href={API_DOCS_URL} target="_blank" rel="noreferrer" className="card card-link">
          <ExternalLink size={28} className="card-icon" aria-hidden="true" />
          <h2>API docs (Swagger)</h2>
          <p className="muted">All backend endpoints, documented and testable in the browser.</p>
          <span className="card-cta">
            Open docs <ArrowRight size={16} aria-hidden="true" />
          </span>
        </a>
      </div>
    </main>
  );
}
