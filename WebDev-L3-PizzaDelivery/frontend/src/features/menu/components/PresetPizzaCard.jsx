import { useState } from "react";
import { ArrowRight, Check, Pizza, ShoppingBag } from "lucide-react";
import QuantityStepper from "@/shared/ui/QuantityStepper";
import { formatPrice, capitalize } from "@/shared/lib/format";
import { maxMakeable, presetIngredientIds, MAX_QTY_PER_ITEM } from "@/domain/stock";

/**
 * One preset pizza. Max quantity = how many the kitchen can still make from
 * the pizza's default ingredients, after what's already in the order draft.
 */
export default function PresetPizzaCard({ pizza, ingredientsById, usage, onAdd, onOrderNow }) {
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const ingredientIds = presetIngredientIds(pizza);
  const haveStockData = Object.keys(ingredientsById).length > 0;
  const maxQty = haveStockData ? maxMakeable(ingredientIds, ingredientsById, usage) : MAX_QTY_PER_ITEM;
  const soldOut = !pizza.isAvailable || maxQty === 0;
  const quantity = Math.min(qty, Math.max(1, maxQty)); // stays valid if stock drops

  const d = pizza.defaultIngredients || {};
  const recipe = [d.base, d.sauce, d.cheese, ...(d.vegetables || [])]
    .filter((i) => i && typeof i === "object")
    .map((i) => i.name)
    .join(" · ");

  const handleAdd = () => {
    onAdd(pizza, quantity, ingredientIds);
    setQty(1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  let availability;
  if (soldOut) availability = <span className="stock-badge stock-out">Sold out</span>;
  else if (maxQty <= 5) availability = <span className="stock-badge stock-low">Only {maxQty} left</span>;
  else availability = <span className="stock-badge stock-in">Available</span>;

  return (
    <article className={`pizza-card${soldOut ? " is-disabled" : ""}`}>
      <div className="pizza-card-media">
        {pizza.imageUrl && !imageFailed ? (
          <img src={pizza.imageUrl} alt={pizza.name} loading="lazy" onError={() => setImageFailed(true)} />
        ) : (
          <div className="pizza-card-fallback" aria-hidden="true">
            <Pizza size={48} />
          </div>
        )}
        <span className={`category-tag category-${pizza.category}`}>{capitalize(pizza.category)}</span>
      </div>

      <div className="pizza-card-body">
        <div className="pizza-card-title">
          <h3>{pizza.name}</h3>
          <span className="price">{formatPrice(pizza.price)}</span>
        </div>
        <p className="muted small">{pizza.description}</p>
        {recipe && <p className="recipe small">{recipe}</p>}
        <div className="pizza-card-meta">{availability}</div>

        <div className="pizza-card-actions">
          <QuantityStepper
            value={quantity}
            onChange={setQty}
            max={Math.max(1, maxQty)}
            label={`Quantity of ${pizza.name}`}
            size="sm"
          />
          <button type="button" className="btn btn-primary" onClick={handleAdd} disabled={soldOut}>
            {added ? <Check size={18} aria-hidden="true" /> : <ShoppingBag size={18} aria-hidden="true" />}
            {added ? "Added" : "Add"}
          </button>
        </div>
        <button
          type="button"
          className="link-button order-now"
          onClick={() => onOrderNow(pizza, quantity, ingredientIds)}
          disabled={soldOut}
        >
          Order now <ArrowRight size={14} aria-hidden="true" />
        </button>
        <span className="sr-only" aria-live="polite">
          {added ? `${pizza.name} added to your order` : ""}
        </span>
      </div>
    </article>
  );
}
