const Ingredient = require("../models/Ingredient");
const httpError = require("../utils/httpError");
const { checkAndSendLowStockAlerts } = require("../services/inventoryService");

const CATEGORY_ORDER = { base: 0, sauce: 1, cheese: 2, vegetable: 3 };

const toAdminView = (doc) => ({
  _id: doc._id,
  name: doc.name,
  category: doc.category,
  price: doc.price,
  stockQty: doc.stockQty,
  lowStockThreshold: doc.lowStockThreshold,
  isAvailable: doc.isAvailable,
  isLowStock: doc.stockQty <= doc.lowStockThreshold,
  updatedAt: doc.updatedAt,
});

// GET /api/admin/inventory?category=&lowStockOnly=true
const getInventory = async (req, res) => {
  const category = req.query.category?.toLowerCase();
  if (category && !Ingredient.CATEGORIES.includes(category)) {
    throw httpError(400, `Invalid category. Use one of: ${Ingredient.CATEGORIES.join(", ")}`);
  }
  const lowStockOnly = String(req.query.lowStockOnly).toLowerCase() === "true";

  const filter = {
    ...(category && { category }),
    ...(lowStockOnly && { $expr: { $lte: ["$stockQty", "$lowStockThreshold"] } }),
  };

  const docs = await Ingredient.find(filter).lean();
  const items = docs
    .map(toAdminView)
    .sort((a, b) => CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category] || a.name.localeCompare(b.name));

  res.json({
    success: true,
    count: items.length,
    lowStockCount: items.filter((i) => i.isLowStock).length,
    items,
  });
};

// PATCH /api/admin/inventory/:id
const UPDATABLE = ["stockQty", "lowStockThreshold", "price", "isAvailable"];

const updateInventoryItem = async (req, res) => {
  const updates = {};
  for (const key of UPDATABLE) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }
  if (Object.keys(updates).length === 0) {
    throw httpError(400, `Provide at least one of: ${UPDATABLE.join(", ")}`);
  }

  const doc = await Ingredient.findByIdAndUpdate(
    req.params.id,
    { $set: updates },
    { returnDocument: "after", runValidators: true }
  ).lean();
  if (!doc) throw httpError(404, "Ingredient not found");

  res.json({ success: true, item: toAdminView(doc) });
};

// POST /api/admin/inventory/check-alerts
const checkAlerts = async (req, res) => {
  const result = await checkAndSendLowStockAlerts();
  res.json({ success: true, ...result });
};

module.exports = { getInventory, updateInventoryItem, checkAlerts };
