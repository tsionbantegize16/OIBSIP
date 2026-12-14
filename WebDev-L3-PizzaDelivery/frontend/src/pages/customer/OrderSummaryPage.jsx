import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CreditCard, LoaderCircle, Lock, Pizza, ShoppingBag, Trash2 } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useOrderDraft } from "@/features/checkout/hooks/useOrderDraft";
import { useMenuData } from "@/features/menu/hooks/useMenuData";
import { useRazorpayCheckout } from "@/features/checkout/hooks/useRazorpayCheckout";
import QuantityStepper from "@/shared/ui/QuantityStepper";
import Alert from "@/shared/ui/Alert";
import MockPaymentDialog from "@/features/checkout/components/MockPaymentDialog";
import OrderConfirmation from "@/features/checkout/components/OrderConfirmation";
import { formatPrice, capitalize } from "@/shared/lib/format";
import { maxForDraftItem } from "@/domain/stock";

const PAY_LABELS = {
  creating: "Creating your order…",
  paying: "Waiting for payment…",
  verifying: "Confirming payment…",
};

export default function OrderSummaryPage() {
  const { user } = useAuth();
  const { items, itemCount, subtotal, usage, setQuantity, removeItem, clearDraft } = useOrderDraft();
  const { ingredients } = useMenuData(); // live stock for quantity limits
  const ingredientsById = useMemo(
    () => Object.fromEntries(ingredients.map((i) => [i._id, i])),
    [ingredients]
  );

  const checkout = useRazorpayCheckout({ items, user, onPaid: clearDraft });

  if (checkout.phase === "success" && checkout.confirmedOrder) {
    return (
      <main className="dashboard narrow">
        <OrderConfirmation order={checkout.confirmedOrder} />
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="dashboard narrow">
        <h1 className="page-title">Order summary</h1>
        <div className="empty-state">
          <ShoppingBag size={36} className="card-icon" aria-hidden="true" />
          <p>Your order is empty.</p>
          <Link to="/dashboard" className="btn btn-primary">
            Browse the menu
          </Link>
        </div>
      </main>
    );
  }

  const deliveryFee = 0; // free delivery; the server total is what gets charged
  const total = subtotal + deliveryFee;

  return (
    <main className="dashboard summary-page">
      <Link to="/dashboard" className="back-link">
        <ArrowLeft size={16} aria-hidden="true" /> Back to menu
      </Link>
      <h1 className="page-title">Order summary</h1>

      <div className="summary-layout">
        {/* ---- Line items ---- */}
        <section aria-labelledby="items-title" className="summary-items">
          <h2 id="items-title" className="sr-only">
            Items
          </h2>
          <ul className="line-items">
            {items.map((item) => (
              <li key={item.key} className="line-item">
                <div className="line-thumb" aria-hidden="true">
                  {item.imageUrl ? <img src={item.imageUrl} alt="" loading="lazy" /> : <Pizza size={28} />}
                </div>

                <div className="line-main">
                  <div className="line-head">
                    <h3>{item.type === "custom" ? "Custom Pizza" : item.name}</h3>
                    <span className={`category-pill category-${item.category || "custom"}`}>
                      {item.type === "custom" ? "Custom" : capitalize(item.category || "Preset")}
                    </span>
                  </div>

                  {item.type === "custom" && item.details && (
                    <dl className="custom-config">
                      <div>
                        <dt>Base</dt>
                        <dd>{item.details.base.name}</dd>
                      </div>
                      <div>
                        <dt>Sauce</dt>
                        <dd>{item.details.sauce.name}</dd>
                      </div>
                      <div>
                        <dt>Cheese</dt>
                        <dd>{item.details.cheese.name}</dd>
                      </div>
                      <div>
                        <dt>Vegetables</dt>
                        <dd>{item.details.vegetables.map((v) => v.name).join(", ") || "None"}</dd>
                      </div>
                    </dl>
                  )}

                  <div className="line-controls">
                    <QuantityStepper
                      value={item.quantity}
                      onChange={(q) => setQuantity(item.key, q)}
                      max={maxForDraftItem(item, ingredientsById, usage)}
                      label={`Quantity of ${item.name}`}
                      size="sm"
                    />
                    <span className="muted small">× {formatPrice(item.unitPrice)}</span>
                    <button
                      type="button"
                      className="icon-button danger"
                      onClick={() => removeItem(item.key)}
                      disabled={checkout.busy}
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="line-total">{formatPrice(item.unitPrice * item.quantity)}</div>
              </li>
            ))}
          </ul>
        </section>

        {/* ---- Cost breakdown + pay ---- */}
        <aside className="summary-card" aria-labelledby="cost-title">
          <h2 id="cost-title">Payment details</h2>
          <dl className="cost-rows">
            <div>
              <dt>Items ({itemCount})</dt>
              <dd>{formatPrice(subtotal)}</dd>
            </div>
            <div>
              <dt>Delivery</dt>
              <dd className="free">Free</dd>
            </div>
            <div>
              <dt>Taxes</dt>
              <dd className="muted">Included</dd>
            </div>
            <div className="cost-total">
              <dt>Total</dt>
              <dd>{formatPrice(checkout.serverTotal ?? total)}</dd>
            </div>
          </dl>
          <p className="muted small">
            {checkout.serverTotal != null
              ? "Total confirmed by the server."
              : "Prices are re-checked by the server when you pay."}
          </p>
          {checkout.serverTotal != null && checkout.serverTotal !== total && (
            <Alert type="warning">
              Prices changed since you added these items. You'll be charged {formatPrice(checkout.serverTotal)}.
            </Alert>
          )}

          {checkout.error && <Alert type="error">{checkout.error}</Alert>}
          {checkout.notice && !checkout.error && <Alert type="info">{checkout.notice}</Alert>}

          <button
            type="button"
            className="btn btn-primary btn-block btn-lg"
            onClick={checkout.startCheckout}
            disabled={checkout.busy}
          >
            {checkout.busy ? (
              <>
                <LoaderCircle size={18} className="spin" aria-hidden="true" />
                {PAY_LABELS[checkout.phase]}
              </>
            ) : (
              <>
                <CreditCard size={18} aria-hidden="true" />
                Pay {formatPrice(checkout.serverTotal ?? total)} with Razorpay
              </>
            )}
          </button>
          <p className="secure-note small">
            <Lock size={14} aria-hidden="true" /> Test mode. Use Razorpay test cards; no real money is
            charged.
          </p>
        </aside>
      </div>

      <MockPaymentDialog
        checkout={checkout.mockCheckout}
        onSuccess={checkout.simulateSuccess}
        onFailure={checkout.simulateFailure}
        onCancel={checkout.cancelMock}
      />
    </main>
  );
}
