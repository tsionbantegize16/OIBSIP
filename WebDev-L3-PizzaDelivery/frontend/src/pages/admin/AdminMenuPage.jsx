import { Link } from "react-router-dom";
import { ArrowLeft, Boxes } from "lucide-react";
import MenuCatalog from "@/features/menu/components/MenuCatalog";
import Alert from "@/shared/ui/Alert";

/** Admin view of the live menu: which pizzas can still be made from current stock. */
export default function AdminMenuPage() {
  return (
    <main className="dashboard">
      <Link to="/admin/dashboard" className="back-link">
        <ArrowLeft size={16} aria-hidden="true" /> Admin dashboard
      </Link>
      <section className="dashboard-hero">
        <div>
          <h1>Menu &amp; recipes</h1>
          <p className="muted">
            Every menu pizza with the live stock of its recipe ingredients, and how many more the kitchen can make.
          </p>
        </div>
        <Link to="/admin/inventory" className="btn btn-secondary">
          <Boxes size={18} aria-hidden="true" /> Restock ingredients
        </Link>
      </section>
      <Alert type="info">
        Menu pizzas come from the seed script (<code>npm run seed</code> in the backend). Stock, thresholds, prices and
        availability of ingredients are edited on the Inventory page.
      </Alert>
      <MenuCatalog mode="admin" />
    </main>
  );
}
