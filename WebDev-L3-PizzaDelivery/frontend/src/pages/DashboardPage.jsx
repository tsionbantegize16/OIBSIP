import { Link, useLocation } from "react-router-dom";
import { ChefHat, ClipboardList, MailCheck, Pizza } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import Alert from "../components/ui/Alert";

// Placeholder shell. The menu, pizza builder, checkout and live order
// tracking are added in the next frontend modules.
const UPCOMING = [
  { icon: Pizza, title: "Browse the menu", text: "Classic, specialty and vegetarian pizzas." },
  { icon: ChefHat, title: "Build your own pizza", text: "Pick a base, sauce, cheese and veggies in 4 steps." },
  { icon: ClipboardList, title: "Track your orders", text: "Watch your order move from kitchen to delivery live." },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const location = useLocation();
  const firstName = user?.name?.split(" ")[0] || "there";

  return (
    <main className="dashboard">
      <section className="dashboard-hero">
        <h1>Hi {firstName}, hungry?</h1>
        <p className="muted">Your Oasis Pizza dashboard.</p>
      </section>

      {!user?.isEmailVerified && (
        <Alert type="warning" title="Please verify your email">
          {location.state?.notice || "We sent a verification link when you registered."} Open it to
          unlock ordering. Have a token? <Link to="/verify-email">Verify here</Link>.
        </Alert>
      )}
      {user?.isEmailVerified && (
        <Alert type="success">
          <MailCheck size={16} aria-hidden="true" /> Your email ({user.email}) is verified.
        </Alert>
      )}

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
