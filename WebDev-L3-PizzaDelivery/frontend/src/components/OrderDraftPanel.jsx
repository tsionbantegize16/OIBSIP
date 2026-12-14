import { Link } from "react-router-dom";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { useOrderDraft } from "../hooks/useOrderDraft";
import QuantityStepper from "./ui/QuantityStepper";
import { formatPrice } from "../utils/format";
import { customIngredientIds, maxMakeable, MAX_QTY_PER_ITEM } from "../utils/stock";

const describeCustom = (d) =>
  [d.sauce?.name, d.cheese?.name, ...(d.vegetables || []).map((v) => v.name)].filter(Boolean).join(" · ");

/**
 * The order draft ("cart"). Each line's max quantity = its current quantity
 * plus whatever stock is still free for its ingredients.
 */
export default function OrderDraftPanel({ ingredientsById = {}, showProceed = true, title = "Your order" }) {
  const { items, itemCount, subtotal, usage, setQuantity, removeItem, clearDraft } = useOrderDraft();
  const haveStockData = Object.keys(ingredientsById).length > 0;

  const maxFor = (item) => {
    if (!haveStockData) return MAX_QTY_PER_ITEM;
    const ids = item.type === "custom" ? customIngredientIds(item.customConfig) : item.ingredientIds || [];
    return Math.min(MAX_QTY_PER_ITEM, item.quantity + maxMakeable(ids, ingredientsById, usage));
  };

  return (
    <section className="draft-panel" aria-labelledby="draft-title">
      <h2 id="draft-title">
        <ShoppingBag size={20} aria-hidden="true" /> {title}
        {itemCount > 0 && <span className="badge">{itemCount}</span>}
      </h2>

      {items.length === 0 ? (
        <p className="muted small">Your order is empty. Add a pizza from the menu or build your own.</p>
      ) : (
        <>
          <ul className="draft-items">
            {items.map((item) => (
              <li key={item.key} className="draft-item">
                <div className="draft-item-head">
                  <span className="draft-item-name">{item.name}</span>
                  <span>{formatPrice(item.unitPrice * item.quantity)}</span>
                </div>
                {item.type === "custom" && item.details && (
                  <p className="muted small">{describeCustom(item.details)}</p>
                )}
                <div className="draft-item-controls">
                  <QuantityStepper
                    value={item.quantity}
                    onChange={(q) => setQuantity(item.key, q)}
                    max={maxFor(item)}
                    label={`Quantity of ${item.name}`}
                    size="sm"
                  />
                  <span className="muted small">{formatPrice(item.unitPrice)} each</span>
                  <button
                    type="button"
                    className="icon-button danger"
                    onClick={() => removeItem(item.key)}
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="draft-total">
            <span>Subtotal</span>
            <span aria-live="polite">{formatPrice(subtotal)}</span>
          </div>
          <p className="muted small">Final total is confirmed by the server at checkout.</p>

          {showProceed && (
            <Link to="/order-summary" className="btn btn-primary btn-block">
              Proceed to Order Summary <ArrowRight size={18} aria-hidden="true" />
            </Link>
          )}
          <button type="button" className="link-button small clear-draft" onClick={clearDraft}>
            Clear order
          </button>
        </>
      )}
    </section>
  );
}
