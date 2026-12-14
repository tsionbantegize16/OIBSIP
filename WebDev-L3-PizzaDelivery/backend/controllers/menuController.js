const PizzaMenu = require("../models/PizzaMenu");
const Ingredient = require("../models/Ingredient");
const httpError = require("../utils/httpError");

const checkCategory = (category, allowed) => {
  if (category !== undefined && !allowed.includes(category)) {
    throw httpError(400, `Invalid category. Use one of: ${allowed.join(", ")}`);
  }
};

// GET /api/menu?category=classic|specialty|vegetarian
const getMenu = async (req, res) => {
  const category = req.query.category?.toLowerCase();
  checkCategory(category, PizzaMenu.CATEGORIES);

  const filter = { isAvailable: true, ...(category && { category }) };
  const pizzas = await PizzaMenu.find(filter)
    .select("-__v")
    .populate(
      "defaultIngredients.base defaultIngredients.sauce defaultIngredients.cheese defaultIngredients.vegetables",
      "name category price"
    )
    .sort({ category: 1, price: 1 })
    .lean();

  res.json({ success: true, count: pizzas.length, pizzas });
};

// GET /api/ingredients?category=base|sauce|cheese|vegetable
// Includes stock levels so the pizza builder can show live stock status
// (In Stock / Low Stock / Out of Stock) and cap quantities.
const getIngredients = async (req, res) => {
  const category = req.query.category?.toLowerCase();
  checkCategory(category, Ingredient.CATEGORIES);

  const filter = { isAvailable: true, ...(category && { category }) };
  const docs = await Ingredient.find(filter)
    .select("name category price stockQty lowStockThreshold")
    .sort({ category: 1, price: 1, name: 1 })
    .lean();

  const ingredients = docs.map((i) => ({
    ...i,
    inStock: i.stockQty > 0,
    isLowStock: i.stockQty > 0 && i.stockQty <= i.lowStockThreshold,
  }));

  // Grouped in builder step order: base -> sauce -> cheese -> vegetable.
  const byCategory = {};
  for (const cat of Ingredient.CATEGORIES) {
    if (!category || category === cat) {
      byCategory[cat] = ingredients.filter((i) => i.category === cat);
    }
  }

  res.json({ success: true, count: ingredients.length, ingredients, byCategory });
};

module.exports = { getMenu, getIngredients };
