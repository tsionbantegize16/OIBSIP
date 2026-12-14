import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChefHat, Pencil, ShoppingBag } from "lucide-react";
import Alert from "@/shared/ui/Alert";
import StockBadge from "@/shared/ui/StockBadge";
import QuantityStepper from "@/shared/ui/QuantityStepper";
import { formatPrice } from "@/shared/lib/format";
import { availableFor, maxMakeable, stockStatus } from "@/domain/stock";

const MAX_VEGETABLES = 8; // backend limit per custom pizza

const STEPS = [
  { key: "base", field: "baseId", title: "Pizza Base", help: "Choose one of our 5 bases." },
  { key: "sauce", field: "sauceId", title: "Sauce", help: "Choose one of our 5 sauces." },
  { key: "cheese", field: "cheeseId", title: "Cheese", help: "Choose your cheese." },
  {
    key: "vegetable",
    field: "vegetableIds",
    title: "Vegetables",
    help: `Pick as many as you like (up to ${MAX_VEGETABLES}), or none.`,
    multi: true,
  },
];

const EMPTY_SELECTION = { baseId: null, sauceId: null, cheeseId: null, vegetableIds: [] };

/**
 * 4-step custom pizza wizard: Base -> Sauce -> Cheese -> Vegetables.
 *
 * Live stock: every option shows the units still available
 * (stockQty minus units already in the order draft). An option is disabled
 * when it can't cover the chosen quantity, and "Add" is blocked if any
 * selected ingredient has fewer units left than the quantity.
 */
export default function CustomPizzaBuilder({
  byCategory,
  ingredientsById,
  usage,
  draftSubtotal,
  loading,
  error,
  onRetry,
  onAdd,
}) {
  const [step, setStep] = useState(0);
  const [selection, setSelection] = useState(EMPTY_SELECTION);
  const [qty, setQty] = useState(1);
  const [addedName, setAddedName] = useState("");

  // ---- Derived state (recomputed every render: always live) ----------------
  const selected = {
    base: ingredientsById[selection.baseId],
    sauce: ingredientsById[selection.sauceId],
    cheese: ingredientsById[selection.cheeseId],
    vegetables: selection.vegetableIds.map((id) => ingredientsById[id]).filter(Boolean),
  };
  const chosen = [selected.base, selected.sauce, selected.cheese, ...selected.vegetables].filter(Boolean);

  const maxQty = Math.max(1, maxMakeable(chosen.map((i) => i._id), ingredientsById, usage));
  const quantity = Math.min(qty, maxQty);

  const unitPrice = chosen.reduce((sum, i) => sum + i.price, 0);
  const subtotal = unitPrice * quantity;

  const shortages = chosen.filter((i) => availableFor(i, usage) < quantity);
  const lowStock = chosen.filter(
    (i) => !shortages.includes(i) && stockStatus(i, availableFor(i, usage)) === "low"
  );
  const isComplete = Boolean(selected.base && selected.sauce && selected.cheese);
  const canAdd = isComplete && shortages.length === 0;

  const isStepDone = (i) => STEPS[i].multi || Boolean(selection[STEPS[i].field]);
  const canOpenStep = (i) => STEPS.slice(0, i).every((_, j) => isStepDone(j));

  // ---- Actions -----------------------------------------------------------------
  const choose = (field, id) => {
    setAddedName("");
    setSelection((s) => ({ ...s, [field]: id }));
  };

  const toggleVegetable = (id) => {
    setAddedName("");
    setSelection((s) => ({
      ...s,
      vegetableIds: s.vegetableIds.includes(id)
        ? s.vegetableIds.filter((v) => v !== id)
        : [...s.vegetableIds, id],
    }));
  };

  const handleAdd = (goToSummary) => {
    if (!canAdd) return;
    onAdd(selected, quantity, goToSummary);
    setAddedName(`${selected.base.name} pizza`);
    setSelection(EMPTY_SELECTION);
    setQty(1);
    setStep(0);
  };

  // ---- Render ------------------------------------------------------------------
  if (loading) {
    return <div className="builder skeleton builder-skeleton" aria-busy="true" aria-label="Loading ingredients" />;
  }
  if (error) {
    return (
      <Alert type="error" title="Pizza builder unavailable">
        {error}{" "}
        <button type="button" className="link-button" onClick={onRetry}>
          Try again
        </button>
      </Alert>
    );
  }

  const current = STEPS[step];
  const options = byCategory[current.key] || [];

  return (
    <div className="builder">
      <div className="builder-main">
        {/* Step indicator: click any step you've unlocked */}
        <ol className="stepper-nav" aria-label="Pizza builder steps">
          {STEPS.map((s, i) => (
            <li key={s.key}>
              <button
                type="button"
                className={`step-pill${i === step ? " is-current" : ""}${isStepDone(i) && !s.multi ? " is-done" : ""}`}
                aria-current={i === step ? "step" : undefined}
                disabled={!canOpenStep(i)}
                onClick={() => setStep(i)}
              >
                <span className="step-num" aria-hidden="true">
                  {isStepDone(i) && !s.multi && i !== step ? <Check size={14} /> : i + 1}
                </span>
                <span className="step-label">
                  <span className="sr-only">Step {i + 1}: </span>
                  {s.title}
                </span>
              </button>
            </li>
          ))}
        </ol>

        <fieldset className="step-panel">
          <legend>
            <span className="step-kicker">Step {step + 1} of 4</span>
            {current.title}
          </legend>
          <p className="muted small">{current.help}</p>

          {options.length === 0 ? (
            <Alert type="warning">No {current.title.toLowerCase()} options are available right now.</Alert>
          ) : (
            <div className="option-grid">
              {options.map((ing) => {
                const available = availableFor(ing, usage);
                const status = stockStatus(ing, available);
                const reserved = usage[ing._id] || 0;
                const checked = current.multi
                  ? selection.vegetableIds.includes(ing._id)
                  : selection[current.field] === ing._id;
                const notEnough = available < quantity;
                const vegCapReached =
                  current.multi && !checked && selection.vegetableIds.length >= MAX_VEGETABLES;
                // Keep a checked option enabled so it can be unchecked/changed.
                const disabled = !checked && (status === "out" || notEnough || vegCapReached);

                return (
                  <label
                    key={ing._id}
                    className={`option-card${checked ? " is-selected" : ""}${disabled ? " is-disabled" : ""}`}
                  >
                    <input
                      type={current.multi ? "checkbox" : "radio"}
                      name={`builder-${current.key}`}
                      className="sr-only"
                      checked={checked}
                      disabled={disabled}
                      onChange={() =>
                        current.multi ? toggleVegetable(ing._id) : choose(current.field, ing._id)
                      }
                    />
                    <span className="option-check" aria-hidden="true">
                      {checked && <Check size={14} />}
                    </span>
                    <span className="option-name">{ing.name}</span>
                    <span className="option-price">+{formatPrice(ing.price)}</span>
                    <StockBadge status={status} count={available} />
                    {reserved > 0 && <span className="option-note">{reserved} already in your order</span>}
                    {status !== "out" && notEnough && (
                      <span className="option-note option-warn">
                        Only {available} left for {quantity} pizzas
                      </span>
                    )}
                    {status === "low" && !notEnough && (
                      <span className="option-note option-warn">Hurry, only {available} left</span>
                    )}
                  </label>
                );
              })}
            </div>
          )}
        </fieldset>

        <div className="step-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setStep((s) => s - 1)}
            disabled={step === 0}
          >
            <ArrowLeft size={18} aria-hidden="true" /> Previous
          </button>
          {step < STEPS.length - 1 ? (
            <div className="next-wrap">
              {!isStepDone(step) && (
                <span className="muted small">Select a {current.title.toLowerCase()} to continue</span>
              )}
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep((s) => s + 1)}
                disabled={!isStepDone(step)}
              >
                Next: {STEPS[step + 1].title} <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <span className="muted small">Review your pizza and add it to your order.</span>
          )}
        </div>
      </div>

      {/* Live summary */}
      <aside className="builder-summary" aria-label="Your custom pizza">
        <h3>
          <ChefHat size={20} aria-hidden="true" /> Your custom pizza
        </h3>
        <dl className="summary-list">
          {STEPS.map((s, i) => {
            const value =
              s.key === "vegetable"
                ? selected.vegetables.length
                  ? selected.vegetables.map((v) => v.name).join(", ")
                  : "None"
                : selected[s.key]?.name;
            const price =
              s.key === "vegetable"
                ? selected.vegetables.reduce((sum, v) => sum + v.price, 0)
                : selected[s.key]?.price;
            return (
              <div key={s.key} className="summary-row">
                <dt>
                  {i + 1}. {s.title}
                </dt>
                <dd>
                  <span className={value ? "" : "muted"}>{value || "Not selected"}</span>
                  {value && price > 0 && <span className="muted small"> {formatPrice(price)}</span>}
                  {canOpenStep(i) && i !== step && (
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => setStep(i)}
                      aria-label={`Change ${s.title.toLowerCase()}`}
                    >
                      <Pencil size={14} />
                    </button>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>

        <div className="summary-qty">
          <span>Quantity</span>
          <QuantityStepper value={quantity} onChange={setQty} max={maxQty} label="Custom pizza quantity" />
        </div>

        <div className="summary-totals">
          <div>
            <span className="muted">Price per pizza</span>
            <span>{formatPrice(unitPrice)}</span>
          </div>
          <div className="summary-subtotal">
            <span>Subtotal</span>
            <span aria-live="polite">{formatPrice(subtotal)}</span>
          </div>
          {draftSubtotal > 0 && (
            <div className="muted small">
              <span>Order total with this pizza</span>
              <span>{formatPrice(draftSubtotal + subtotal)}</span>
            </div>
          )}
        </div>

        {shortages.map((i) => (
          <Alert key={i._id} type="error">
            Not enough {i.name}: only {availableFor(i, usage)} left
            {usage[i._id] ? ` (${usage[i._id]} already in your order)` : ""}. Lower the quantity or
            choose another option.
          </Alert>
        ))}
        {lowStock.length > 0 && (
          <Alert type="warning">
            Low stock: {lowStock.map((i) => `${i.name} (${availableFor(i, usage)} left)`).join(", ")}.
          </Alert>
        )}
        {addedName && <Alert type="success">Added your {addedName} to the order.</Alert>}

        <button type="button" className="btn btn-primary btn-block" disabled={!canAdd} onClick={() => handleAdd(false)}>
          <ShoppingBag size={18} aria-hidden="true" /> Add to order
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-block"
          disabled={!canAdd}
          onClick={() => handleAdd(true)}
        >
          Add &amp; go to Order Summary <ArrowRight size={18} aria-hidden="true" />
        </button>
        {!isComplete && (
          <p className="muted small center">Choose a base, sauce and cheese to add this pizza.</p>
        )}
      </aside>
    </div>
  );
}
