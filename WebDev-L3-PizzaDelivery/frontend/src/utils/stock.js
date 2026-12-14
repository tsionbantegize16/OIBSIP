// Live stock helpers shared by the preset cards, the builder and the order
// draft. The backend re-checks stock when the order is created; these checks
// stop the user from building something the kitchen can't make.

export const MAX_QTY_PER_ITEM = 20; // same limit as the backend

/** "out" | "low" | "in" for an ingredient, given how many units are left. */
export const stockStatus = (ingredient, available = ingredient?.stockQty ?? 0) => {
  if (!ingredient || available <= 0) return "out";
  if (available <= ingredient.lowStockThreshold) return "low";
  return "in";
};

export const STOCK_LABELS = { in: "In Stock", low: "Low Stock", out: "Out of Stock" };

const add = (usage, id, qty) => {
  if (!id) return;
  usage[id] = (usage[id] || 0) + qty;
};

/** Ingredient ids used by one unit of a preset pizza (its default recipe). */
export const presetIngredientIds = (pizza) => {
  const d = pizza?.defaultIngredients || {};
  return [d.base, d.sauce, d.cheese, ...(d.vegetables || [])]
    .filter(Boolean)
    .map((i) => (typeof i === "string" ? i : i._id));
};

/** Ingredient ids used by one unit of a custom pizza. */
export const customIngredientIds = (config) =>
  [config.baseId, config.sauceId, config.cheeseId, ...(config.vegetableIds || [])].filter(Boolean);

/**
 * Units of each ingredient already claimed by the order draft.
 * @returns {Record<ingredientId, units>}
 */
export const draftUsage = (items) => {
  const usage = {};
  for (const item of items) {
    const ids = item.type === "custom" ? customIngredientIds(item.customConfig) : item.ingredientIds || [];
    ids.forEach((id) => add(usage, id, item.quantity));
  }
  return usage;
};

/** Units left for this ingredient after what's already in the draft. */
export const availableFor = (ingredient, usage) =>
  Math.max(0, (ingredient?.stockQty ?? 0) - (usage[ingredient?._id] || 0));

/**
 * Highest quantity that can still be made from a list of ingredient ids,
 * given stock and the draft (capped at MAX_QTY_PER_ITEM).
 */
export const maxMakeable = (ingredientIds, ingredientsById, usage) => {
  let max = MAX_QTY_PER_ITEM;
  for (const id of ingredientIds) {
    const ing = ingredientsById[id];
    if (!ing) continue; // unknown here; the backend will check it
    max = Math.min(max, availableFor(ing, usage));
  }
  return Math.max(0, max);
};

/**
 * Max quantity for a line already in the draft: its current quantity plus
 * whatever stock is still free for its ingredients (capped at MAX_QTY_PER_ITEM).
 */
export const maxForDraftItem = (item, ingredientsById, usage) => {
  if (Object.keys(ingredientsById).length === 0) return MAX_QTY_PER_ITEM; // no stock data yet
  const ids = item.type === "custom" ? customIngredientIds(item.customConfig) : item.ingredientIds || [];
  return Math.min(MAX_QTY_PER_ITEM, item.quantity + maxMakeable(ids, ingredientsById, usage));
};
