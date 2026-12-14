const mongoose = require("mongoose");
const env = require("../config/env");
const Ingredient = require("../models/Ingredient");
const PizzaMenu = require("../models/PizzaMenu");
const Order = require("../models/Order");
const { sendEmail } = require("../utils/mailer");

const idStr = (id) => String(id);

/**
 * Units of each ingredient an order uses:
 *  - custom items: base, sauce, cheese and each vegetable x quantity
 *  - preset items: the pizza's defaultIngredients x quantity
 * @returns {Promise<Map<string, number>>} ingredientId -> units
 */
const getIngredientUsage = async (order) => {
  const usage = new Map();
  const add = (id, qty) => {
    if (!id) return;
    usage.set(idStr(id), (usage.get(idStr(id)) || 0) + qty);
  };

  const presetIds = order.items
    .filter((i) => i.itemType === "preset" && i.pizza)
    .map((i) => i.pizza);
  const pizzas = presetIds.length
    ? await PizzaMenu.find({ _id: { $in: presetIds } }, "defaultIngredients").lean()
    : [];
  const pizzaById = new Map(pizzas.map((p) => [idStr(p._id), p]));

  for (const item of order.items) {
    const qty = item.quantity;
    if (item.itemType === "custom" && item.customConfig) {
      const c = item.customConfig;
      [c.base, c.sauce, c.cheese, ...(c.vegetables || [])].forEach((part) =>
        add(part && part.ingredientId, qty)
      );
    } else if (item.itemType === "preset") {
      const d = pizzaById.get(idStr(item.pizza))?.defaultIngredients || {};
      [d.base, d.sauce, d.cheese, ...(d.vegetables || [])].forEach((id) => add(id, qty));
    }
  }
  return usage;
};

/**
 * Deducts stock for a PAID order exactly once.
 *
 * The order is "claimed" atomically (inventoryDeducted false -> true) before
 * any stock changes, so retries or two concurrent verify calls cannot deduct
 * twice. Each ingredient is decremented with an atomic $inc; if stock is too
 * low it is floored at 0 and reported as a shortfall rather than going
 * negative. The customer has already paid at this point, so problems are
 * returned (and logged by the caller) instead of thrown.
 *
 * @returns {Promise<{ skipped?: boolean, reason?: string, deducted: Array, shortfalls: Array, missing: Array }>}
 */
const deductStockForOrder = async (order) => {
  const empty = { deducted: [], shortfalls: [], missing: [] };

  if (order.paymentStatus !== "PAID") {
    return { ...empty, skipped: true, reason: "Order is not PAID" };
  }

  const claim = await Order.updateOne(
    { _id: order._id, inventoryDeducted: { $ne: true } },
    { $set: { inventoryDeducted: true, inventoryDeductedAt: new Date() } }
  );
  if (claim.modifiedCount === 0) {
    return { ...empty, skipped: true, reason: "Stock already deducted for this order" };
  }
  order.inventoryDeducted = true;

  const usage = await getIngredientUsage(order);
  const result = { ...empty };

  for (const [id, qty] of usage) {
    if (!mongoose.isValidObjectId(id)) {
      result.missing.push({ ingredientId: id, needed: qty });
      continue;
    }

    // Normal case: enough stock, plain atomic decrement.
    const updated = await Ingredient.findOneAndUpdate(
      { _id: id, stockQty: { $gte: qty } },
      { $inc: { stockQty: -qty } },
      { returnDocument: "after", projection: "name stockQty lowStockThreshold" }
    ).lean();

    if (updated) {
      result.deducted.push({ ingredientId: id, name: updated.name, quantity: qty, stockQty: updated.stockQty });
      continue;
    }

    // Not enough stock (or missing): floor at 0 atomically.
    const before = await Ingredient.findOneAndUpdate(
      { _id: id },
      [{ $set: { stockQty: { $max: [0, { $subtract: ["$stockQty", qty] }] } } }],
      { returnDocument: "before", projection: "name stockQty", updatePipeline: true }
    ).lean();

    if (!before) {
      result.missing.push({ ingredientId: id, needed: qty });
    } else {
      result.shortfalls.push({
        ingredientId: id,
        name: before.name,
        needed: qty,
        available: before.stockQty,
        stockQty: 0,
      });
    }
  }

  return result;
};

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const CATEGORY_ORDER = { base: 0, sauce: 1, cheese: 2, vegetable: 3 };

/**
 * Finds ingredients at/below their lowStockThreshold and emails the admin.
 * Never throws for email problems; the result says what happened.
 * @returns {Promise<{ checkedAt, lowStockCount, alertSent, recipient, items, preview?, error? }>}
 */
const checkAndSendLowStockAlerts = async () => {
  const checkedAt = new Date();

  const docs = await Ingredient.find({ $expr: { $lte: ["$stockQty", "$lowStockThreshold"] } })
    .select("name category stockQty lowStockThreshold isAvailable")
    .lean();

  const items = docs
    .map((d) => ({
      id: d._id,
      name: d.name,
      category: d.category,
      stockQty: d.stockQty,
      lowStockThreshold: d.lowStockThreshold,
      isAvailable: d.isAvailable,
    }))
    .sort(
      (a, b) =>
        CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category] || a.stockQty - b.stockQty
    );

  const recipient = env.ADMIN_ALERT_EMAIL || env.SMTP_USER || "";
  const summary = { checkedAt, lowStockCount: items.length, alertSent: false, recipient, items };

  if (items.length === 0) return summary;

  if (!recipient) {
    return { ...summary, error: "No ADMIN_ALERT_EMAIL or SMTP_USER configured" };
  }

  const lines = items.map(
    (i) =>
      `- ${i.name} (${i.category}): ${i.stockQty} left, threshold ${i.lowStockThreshold}` +
      (i.stockQty === 0 ? "  <-- OUT OF STOCK" : "")
  );
  const text = [
    `Low stock alert - ${items.length} ingredient(s) at or below threshold`,
    `Checked at: ${checkedAt.toISOString()}`,
    "",
    ...lines,
    "",
    "Restock via the admin inventory page (PATCH /api/admin/inventory/:id).",
  ].join("\n");

  const rows = items
    .map(
      (i) =>
        `<tr${i.stockQty === 0 ? ' style="color:#b00020;font-weight:bold"' : ""}>` +
        `<td>${escapeHtml(i.name)}</td><td>${i.category}</td>` +
        `<td align="right">${i.stockQty}</td><td align="right">${i.lowStockThreshold}</td></tr>`
    )
    .join("");
  const html =
    `<h2>Low stock alert</h2>` +
    `<p>${items.length} ingredient(s) at or below threshold. Checked at ${checkedAt.toISOString()}.</p>` +
    `<table border="1" cellpadding="6" cellspacing="0">` +
    `<thead><tr><th>Ingredient</th><th>Category</th><th>Stock</th><th>Threshold</th></tr></thead>` +
    `<tbody>${rows}</tbody></table>`;

  const mail = await sendEmail({
    to: recipient,
    subject: `[Oasis Pizza] Low stock: ${items.length} ingredient(s) need restocking`,
    text,
    html,
  });

  return {
    ...summary,
    alertSent: mail.success,
    ...(mail.preview && { preview: true }),
    ...(!mail.success && { error: mail.error }),
  };
};

module.exports = { deductStockForOrder, checkAndSendLowStockAlerts, getIngredientUsage };
