import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CreditCard } from "lucide-react";
import { useOrderDraft } from "../hooks/useOrderDraft";
import { useMenuData } from "../hooks/useMenuData";
import OrderDraftPanel from "../components/OrderDraftPanel";
import Alert from "../components/ui/Alert";

// Hand-off point for the next module: review the draft here; Razorpay
// checkout (POST /api/orders/create-order + verify-payment) is added next.
export default function OrderSummaryPage() {
  const { items } = useOrderDraft();
  const { ingredients } = useMenuData(); // live stock for the quantity limits
  const ingredientsById = useMemo(
    () => Object.fromEntries(ingredients.map((i) => [i._id, i])),
    [ingredients]
  );

  return (
    <main className="dashboard narrow">
      <Link to="/dashboard" className="back-link">
        <ArrowLeft size={16} aria-hidden="true" /> Back to menu
      </Link>
      <h1 className="page-title">Order summary</h1>

      <OrderDraftPanel ingredientsById={ingredientsById} showProceed={false} title="Items" />

      {items.length > 0 && (
        <>
          <Alert type="info" title="Checkout coming next">
            Secure payment with Razorpay is added in the next step of the build.
          </Alert>
          <button type="button" className="btn btn-primary btn-block" disabled>
            <CreditCard size={18} aria-hidden="true" /> Pay now
          </button>
        </>
      )}
      {items.length === 0 && (
        <Link to="/dashboard" className="btn btn-primary">
          Browse the menu
        </Link>
      )}
    </main>
  );
}
