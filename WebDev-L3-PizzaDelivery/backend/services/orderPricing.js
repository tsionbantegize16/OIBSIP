// Builds order line items and the total from DATABASE prices only.
// Client-sent prices/totals are never read.

const PizzaMenu = require("../models/PizzaMenu");
const Ingredient = require("../models/Ingredient");
const httpError = require("../utils/httpError");

const money = (n) => Math.round(n * 100) / 100;
const idStr = (id) => String(id);

const snapshot = (ing) => ({ ingredientId: ing._id, name: ing.name, price: ing.price });

/**
 * @param {Array} rawItems validated request items:
 *   { type: "preset", pizzaId, quantity }
 *   { type: "custom", quantity, customConfig: { baseId, sauceId, cheeseId, vegetableIds } }
 * @returns {{ items, totalAmount, ingredientUsage: Map<ingredientId, units> }}
 */
const priceOrderItems = async (rawItems) => {
  const pizzaIds = new Set();
  const ingredientIds = new Set();

  for (const item of rawItems) {
    if (item.type === "preset") pizzaIds.add(idStr(item.pizzaId));
    else {
      const c = item.customConfig;
      [c.baseId, c.sauceId, c.cheeseId, ...(c.vegetableIds || [])].forEach((id) =>
        ingredientIds.add(idStr(id))
      );
    }
  }

  const pizzas = await PizzaMenu.find({ _id: { $in: [...pizzaIds] } }).lean();
  const pizzaById = new Map(pizzas.map((p) => [idStr(p._id), p]));

  // Preset recipes also use ingredients; include them for the stock check.
  for (const p of pizzas) {
    const d = p.defaultIngredients || {};
    [d.base, d.sauce, d.cheese, ...(d.vegetables || [])]
      .filter(Boolean)
      .forEach((id) => ingredientIds.add(idStr(id)));
  }

  const ingredients = await Ingredient.find({ _id: { $in: [...ingredientIds] } }).lean();
  const ingById = new Map(ingredients.map((i) => [idStr(i._id), i]));

  const usage = new Map(); // ingredientId -> units needed
  const use = (id, qty) => usage.set(idStr(id), (usage.get(idStr(id)) || 0) + qty);

  const pick = (id, category, label) => {
    const ing = ingById.get(idStr(id));
    if (!ing) throw httpError(400, `${label} not found`);
    if (ing.category !== category) {
      throw httpError(400, `"${ing.name}" is not a ${category}`);
    }
    if (!ing.isAvailable) throw httpError(400, `"${ing.name}" is currently unavailable`);
    return ing;
  };

  const items = rawItems.map((item, index) => {
    const quantity = item.quantity;

    if (item.type === "preset") {
      const pizza = pizzaById.get(idStr(item.pizzaId));
      if (!pizza) throw httpError(400, `Item ${index + 1}: pizza not found`);
      if (!pizza.isAvailable) throw httpError(400, `"${pizza.name}" is currently unavailable`);

      const d = pizza.defaultIngredients || {};
      [d.base, d.sauce, d.cheese, ...(d.vegetables || [])]
        .filter(Boolean)
        .forEach((id) => use(id, quantity));

      return {
        itemType: "preset",
        pizza: pizza._id,
        name: pizza.name,
        quantity,
        unitPrice: pizza.price,
        lineTotal: money(pizza.price * quantity),
      };
    }

    // Custom pizza: base -> sauce -> cheese -> vegetables
    const c = item.customConfig;
    const base = pick(c.baseId, "base", `Item ${index + 1}: base`);
    const sauce = pick(c.sauceId, "sauce", `Item ${index + 1}: sauce`);
    const cheese = pick(c.cheeseId, "cheese", `Item ${index + 1}: cheese`);
    const uniqueVegIds = [...new Set((c.vegetableIds || []).map(idStr))];
    const vegetables = uniqueVegIds.map((id) =>
      pick(id, "vegetable", `Item ${index + 1}: vegetable`)
    );

    const parts = [base, sauce, cheese, ...vegetables];
    parts.forEach((ing) => use(ing._id, quantity));
    const unitPrice = money(parts.reduce((sum, ing) => sum + ing.price, 0));

    return {
      itemType: "custom",
      name: `Custom Pizza (${base.name}, ${sauce.name}, ${cheese.name})`,
      quantity,
      unitPrice,
      lineTotal: money(unitPrice * quantity),
      customConfig: {
        base: snapshot(base),
        sauce: snapshot(sauce),
        cheese: snapshot(cheese),
        vegetables: vegetables.map(snapshot),
      },
    };
  });

  // Reject orders the kitchen can't fulfil. (Actual deduction: Module 5.)
  for (const [id, needed] of usage) {
    const ing = ingById.get(id);
    if (ing && ing.stockQty < needed) {
      throw httpError(409, `Not enough stock for "${ing.name}" - please choose another option`);
    }
  }

  const totalAmount = money(items.reduce((sum, i) => sum + i.lineTotal, 0));
  return { items, totalAmount, ingredientUsage: usage };
};

module.exports = { priceOrderItems };
