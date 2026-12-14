import { Bike, Boxes, ClipboardList } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

// Placeholder shell. Inventory and live order management are added in the
// next frontend modules (backed by /api/admin/inventory and /api/admin/orders).
const UPCOMING = [
  { icon: ClipboardList, title: "Incoming orders", text: "See new paid orders the moment they arrive." },
  { icon: Bike, title: "Order status", text: "Move orders to In Kitchen and Sent to Delivery." },
  { icon: Boxes, title: "Inventory", text: "Track stock levels and low-stock alerts." },
];

export default function AdminDashboardPage() {
  const { user } = useAuth();

  return (
    <main className="dashboard">
      <section className="dashboard-hero">
        <h1>Admin dashboard</h1>
        <p className="muted">Signed in as {user?.email}</p>
      </section>
      <div className="card-grid">
        {UPCOMING.map(({ icon: Icon, title, text }) => (
          <article key={title} className="card card-muted">
            <Icon size={28} className="card-icon" aria-hidden="true" />
            <h2>{title}</h2>
            <p className="muted">{text}</p>
            <span className="badge">Coming soon</span>
          </article>
        ))}
      </div>
    </main>
  );
}
