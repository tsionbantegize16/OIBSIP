import { Link } from "react-router-dom";
import { Bike, ChefHat, CreditCard, LayoutDashboard, LogIn, Pizza, Radio, UserPlus } from "lucide-react";
import MenuCatalog from "@/features/menu/components/MenuCatalog";
import { useAuth } from "@/features/auth/hooks/useAuth";

const STEPS = [
  { icon: Pizza, title: "Pick or build", text: "Choose a menu pizza, or build your own: base, sauce, cheese and veggies." },
  { icon: CreditCard, title: "Pay securely", text: "Checkout with Razorpay. Prices are always calculated by the server." },
  { icon: ChefHat, title: "We cook it", text: "The kitchen sees your paid order instantly and starts preparing it." },
  { icon: Radio, title: "Track it live", text: "Order Received → In Kitchen → Sent to Delivery, updated in real time." },
];

/** Public landing page: what the app does + the live menu (public API). */
export default function HomePage() {
  const { isAuthenticated, role } = useAuth();
  const isAdmin = role === "admin";

  const orderAction = (p) => {
    if (!p.isAvailable || isAdmin) return null;
    return isAuthenticated ? (
      <Link to="/dashboard" className="btn btn-primary btn-sm btn-block">
        Order on dashboard
      </Link>
    ) : (
      <Link to="/login" state={{ from: { pathname: "/dashboard" } }} className="btn btn-primary btn-sm btn-block">
        Sign in to order
      </Link>
    );
  };

  return (
    <main className="dashboard home">
      <section className="home-hero">
        <div>
          <h1>
            Hot pizza, <span className="accent">your way.</span>
          </h1>
          <p className="muted">
            Browse today's menu and live ingredient stock below. Sign in to build a custom pizza, pay online and follow
            your order from oven to door.
          </p>
          <div className="hero-actions">
            {isAuthenticated ? (
              <Link to={isAdmin ? "/admin/dashboard" : "/dashboard"} className="btn btn-primary">
                <LayoutDashboard size={18} aria-hidden="true" /> Go to my dashboard
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary">
                  <UserPlus size={18} aria-hidden="true" /> Create account
                </Link>
                <Link to="/login" className="btn btn-secondary">
                  <LogIn size={18} aria-hidden="true" /> Sign in
                </Link>
              </>
            )}
          </div>
        </div>
        <Bike size={120} className="home-hero-art" aria-hidden="true" />
      </section>

      <ol className="how-steps">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li key={title}>
            <span className="how-icon">
              <Icon size={22} aria-hidden="true" />
            </span>
            <strong>
              {i + 1}. {title}
            </strong>
            <span className="muted small">{text}</span>
          </li>
        ))}
      </ol>

      <MenuCatalog renderAction={orderAction} />
    </main>
  );
}
