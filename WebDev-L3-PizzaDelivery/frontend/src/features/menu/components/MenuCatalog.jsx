import { useMemo, useState } from "react";
import { Pizza, RefreshCw } from "lucide-react";
import Alert from "@/shared/ui/Alert";
import StockBadge from "@/shared/ui/StockBadge";
import { useMenuData } from "@/features/menu/hooks/useMenuData";
import { formatPrice, capitalize } from "@/shared/lib/format";
import { maxMakeable, presetIngredientIds, stockStatus, MAX_QTY_PER_ITEM } from "@/domain/stock";

const INGREDIENT_GROUPS = [
  { key: "base", label: "Pizza bases" },
  { key: "sauce", label: "Sauces" },
  { key: "cheese", label: "Cheeses" },
  { key: "vegetable", label: "Veggies & toppings" },
];

/** One read-only menu card. Admin mode shows stock of each recipe ingredient. */
function CatalogCard({ pizza, ingredientsById, admin, action }) {
  const [imageFailed, setImageFailed] = useState(false);
  const ids = presetIngredientIds(pizza);
  const haveStock = Object.keys(ingredientsById).length > 0;
  const canMake = haveStock ? maxMakeable(ids, ingredientsById, {}) : null;
  const soldOut = !pizza.isAvailable || canMake === 0;

  const d = pizza.defaultIngredients || {};
  const recipe = [d.base, d.sauce, d.cheese, ...(d.vegetables || [])].filter((i) => i && typeof i === "object");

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

        {admin ? (
          <ul className="recipe-stock">
            {recipe.map((ing) => {
              const live = ingredientsById[ing._id] || ing;
              return (
                <li key={ing._id}>
                  <span>{ing.name}</span>
                  <StockBadge status={stockStatus(live)} count={live.stockQty} />
                </li>
              );
            })}
          </ul>
        ) : (
          recipe.length > 0 && <p className="recipe small">{recipe.map((i) => i.name).join(" · ")}</p>
        )}

        <div className="pizza-card-meta">
          {!pizza.isAvailable ? (
            <span className="stock-badge stock-out">Hidden from menu</span>
          ) : soldOut ? (
            <span className="stock-badge stock-out">Sold out</span>
          ) : admin && canMake !== null ? (
            <span className={`stock-badge ${canMake <= 5 ? "stock-low" : "stock-in"}`}>
              Can make {canMake >= MAX_QTY_PER_ITEM ? `${MAX_QTY_PER_ITEM}+` : canMake}
            </span>
          ) : (
            <span className="stock-badge stock-in">Available</span>
          )}
        </div>
        {action}
      </div>
    </article>
  );
}

/**
 * The live menu (GET /api/menu) and ingredient stock (GET /api/ingredients).
 * Both endpoints are public, so guests can browse before signing in.
 *  - mode "public": availability only, plus an optional per-card action
 *  - mode "admin":  exact stock per recipe ingredient and how many can be made
 */
export default function MenuCatalog({ mode = "public", renderAction }) {
  const admin = mode === "admin";
  const { pizzas, ingredients, byCategory, loading, menuError, ingredientsError, reload } = useMenuData();
  const [category, setCategory] = useState("all");

  const ingredientsById = useMemo(
    () => Object.fromEntries(ingredients.map((i) => [i._id, i])),
    [ingredients]
  );
  const categories = useMemo(() => [...new Set(pizzas.map((p) => p.category).filter(Boolean))], [pizzas]);
  const shown = category === "all" ? pizzas : pizzas.filter((p) => p.category === category);

  if (loading) return <p className="muted">Loading the menu…</p>;

  return (
    <div className="catalog">
      {menuError && (
        <Alert type="error">
          {menuError}{" "}
          <button type="button" className="link-button" onClick={reload}>
            Try again
          </button>
        </Alert>
      )}

      <div className="section-head">
        <h2 className="section-title">
          Pizza menu <span className="muted small">({pizzas.length})</span>
        </h2>
        <div className="head-actions">
          <div className="chip-group" role="group" aria-label="Filter by category">
            {["all", ...categories].map((c) => (
              <button
                key={c}
                type="button"
                className={`chip chip-sm${category === c ? " chip-active" : ""}`}
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
              >
                {c === "all" ? "All" : capitalize(c)}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>
            <RefreshCw size={16} aria-hidden="true" /> Refresh
          </button>
        </div>
      </div>

      {shown.length === 0 && !menuError ? (
        <p className="empty-state">No pizzas in this category yet.</p>
      ) : (
        <div className="pizza-grid">
          {shown.map((p) => (
            <CatalogCard
              key={p._id}
              pizza={p}
              ingredientsById={ingredientsById}
              admin={admin}
              action={renderAction?.(p)}
            />
          ))}
        </div>
      )}

      <h2 className="section-title catalog-ingredients-title">Build-your-own ingredients</h2>
      {ingredientsError && <Alert type="error">{ingredientsError}</Alert>}
      <div className="ingredient-board">
        {INGREDIENT_GROUPS.map((g) => (
          <section key={g.key} className="ingredient-column">
            <h3>{g.label}</h3>
            <ul>
              {(byCategory[g.key] || []).map((ing) => (
                <li key={ing._id}>
                  <span>
                    {ing.name}
                    {ing.price > 0 && <span className="muted small"> +{formatPrice(ing.price)}</span>}
                  </span>
                  <StockBadge status={stockStatus(ing)} count={ing.stockQty} showCount={admin} />
                </li>
              ))}
              {(byCategory[g.key] || []).length === 0 && <li className="muted small">None listed</li>}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
