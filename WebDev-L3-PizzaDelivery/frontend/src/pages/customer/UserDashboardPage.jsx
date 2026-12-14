import { useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChefHat, Pizza, RefreshCw } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useOrderDraft } from "@/features/checkout/hooks/useOrderDraft";
import { useMenuData } from "@/features/menu/hooks/useMenuData";
import Alert from "@/shared/ui/Alert";
import PresetMenu from "@/features/menu/components/PresetMenu";
import CustomPizzaBuilder from "@/features/menu/components/CustomPizzaBuilder";
import OrderDraftPanel from "@/features/checkout/components/OrderDraftPanel";
import LiveOrdersSection from "@/features/tracking/components/LiveOrdersSection";

export default function UserDashboardPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { usage, subtotal, addPreset, addCustom } = useOrderDraft();
  const { pizzas, ingredients, byCategory, loading, menuError, ingredientsError, reload } = useMenuData();

  const ingredientsById = useMemo(
    () => Object.fromEntries(ingredients.map((i) => [i._id, i])),
    [ingredients]
  );

  const firstName = user?.name?.split(" ")[0] || "there";

  const handleOrderNow = (pizza, quantity, ingredientIds) => {
    addPreset(pizza, quantity, ingredientIds);
    navigate("/order-summary");
  };

  const handleAddCustom = (selection, quantity, goToSummary) => {
    addCustom(selection, quantity);
    if (goToSummary) navigate("/order-summary");
  };

  return (
    <main className="dashboard">
      <section className="dashboard-hero">
        <div>
          <h1>Hi {firstName}, hungry?</h1>
          <p className="muted">Pick a favourite from the menu or build your own pizza in 4 steps.</p>
        </div>
        <nav className="hero-links" aria-label="Jump to section">
          <a href="#menu" className="btn btn-ghost">
            <Pizza size={18} aria-hidden="true" /> Menu
          </a>
          <a href="#builder" className="btn btn-ghost">
            <ChefHat size={18} aria-hidden="true" /> Build your own
          </a>
          <button type="button" className="btn btn-ghost" onClick={reload} disabled={loading}>
            <RefreshCw size={18} aria-hidden="true" className={loading ? "spin" : undefined} />
            Refresh stock
          </button>
        </nav>
      </section>

      {!user?.isEmailVerified && (
        <Alert type="warning" title="Please verify your email">
          {location.state?.notice || "We sent a verification link when you registered."} Have a
          token? <Link to="/verify-email">Verify here</Link>.
        </Alert>
      )}

      <div className="dashboard-layout">
        <div className="dashboard-content">
          {/* Live order tracking (hidden until the customer has a paid order) */}
          <LiveOrdersSection variant="dashboard" />

          <section id="menu" className="section" aria-labelledby="menu-title">
            <h2 id="menu-title" className="section-title">
              Our menu
            </h2>
            <PresetMenu
              pizzas={pizzas}
              loading={loading}
              error={menuError}
              onRetry={reload}
              ingredientsById={ingredientsById}
              usage={usage}
              onAdd={addPreset}
              onOrderNow={handleOrderNow}
            />
          </section>

          <section id="builder" className="section" aria-labelledby="builder-title">
            <h2 id="builder-title" className="section-title">
              Build your own pizza
            </h2>
            <CustomPizzaBuilder
              byCategory={byCategory}
              ingredientsById={ingredientsById}
              usage={usage}
              draftSubtotal={subtotal}
              loading={loading}
              error={ingredientsError}
              onRetry={reload}
              onAdd={handleAddCustom}
            />
          </section>
        </div>

        <aside className="dashboard-aside">
          <OrderDraftPanel ingredientsById={ingredientsById} />
        </aside>
      </div>
    </main>
  );
}
