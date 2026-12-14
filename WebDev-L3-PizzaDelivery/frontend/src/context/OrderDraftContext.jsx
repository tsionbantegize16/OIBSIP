import { useCallback, useEffect, useMemo, useState } from "react";
import { OrderDraftContext } from "./orderDraftContextValue";
import { draftUsage, MAX_QTY_PER_ITEM } from "../utils/stock";

/*
 * The order draft ("cart") handed to the Order Summary / Checkout step.
 *
 * Item shapes (match the backend's POST /api/orders/create-order body):
 *   { key, type: "preset", pizzaId, name, category, unitPrice, quantity, imageUrl, ingredientIds }
 *   { key, type: "custom", name, unitPrice, quantity,
 *     customConfig: { baseId, sauceId, cheeseId, vegetableIds },
 *     details: { base, sauce, cheese, vegetables: [{ name, price }] } }
 *
 * Prices here are for display only; the server recalculates the total.
 * Render with key={userId} so each user gets their own saved draft.
 */

const storageKey = (userId) => `oasis_pizza_draft_${userId}`;

const loadDraft = (userId) => {
  if (!userId) return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey(userId)) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const clampQty = (q) => Math.min(MAX_QTY_PER_ITEM, Math.max(1, Math.floor(q) || 1));

const customKey = (c) =>
  `custom:${c.baseId}|${c.sauceId}|${c.cheeseId}|${[...(c.vegetableIds || [])].sort().join(",")}`;

export function OrderDraftProvider({ userId, children }) {
  const [items, setItems] = useState(() => loadDraft(userId));

  // Save on every change (writing storage only, no state updates).
  useEffect(() => {
    if (!userId) return;
    if (items.length) localStorage.setItem(storageKey(userId), JSON.stringify(items));
    else localStorage.removeItem(storageKey(userId));
  }, [userId, items]);

  // Same pizza/recipe twice -> one line with a bigger quantity.
  const upsert = useCallback((newItem) => {
    setItems((current) => {
      const existing = current.find((i) => i.key === newItem.key);
      if (!existing) return [...current, { ...newItem, quantity: clampQty(newItem.quantity) }];
      return current.map((i) =>
        i.key === newItem.key ? { ...i, quantity: clampQty(i.quantity + newItem.quantity) } : i
      );
    });
  }, []);

  const addPreset = useCallback(
    (pizza, quantity, ingredientIds) =>
      upsert({
        key: `preset:${pizza._id}`,
        type: "preset",
        pizzaId: pizza._id,
        name: pizza.name,
        category: pizza.category,
        unitPrice: pizza.price,
        quantity,
        imageUrl: pizza.imageUrl || "",
        ingredientIds,
      }),
    [upsert]
  );

  const addCustom = useCallback(
    ({ base, sauce, cheese, vegetables }, quantity) => {
      const customConfig = {
        baseId: base._id,
        sauceId: sauce._id,
        cheeseId: cheese._id,
        vegetableIds: vegetables.map((v) => v._id),
      };
      const pick = (i) => ({ name: i.name, price: i.price });
      const unitPrice = [base, sauce, cheese, ...vegetables].reduce((sum, i) => sum + i.price, 0);
      upsert({
        key: customKey(customConfig),
        type: "custom",
        name: `Custom Pizza (${base.name})`,
        unitPrice,
        quantity,
        customConfig,
        details: { base: pick(base), sauce: pick(sauce), cheese: pick(cheese), vegetables: vegetables.map(pick) },
      });
    },
    [upsert]
  );

  const setQuantity = useCallback((key, quantity) => {
    setItems((current) => current.map((i) => (i.key === key ? { ...i, quantity: clampQty(quantity) } : i)));
  }, []);

  const removeItem = useCallback((key) => {
    setItems((current) => current.filter((i) => i.key !== key));
  }, []);

  const clearDraft = useCallback(() => setItems([]), []);

  const value = useMemo(() => {
    const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    return {
      items,
      itemCount: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: Math.round(subtotal * 100) / 100,
      usage: draftUsage(items), // ingredient units already claimed by the draft
      addPreset,
      addCustom,
      setQuantity,
      removeItem,
      clearDraft,
    };
  }, [items, addPreset, addCustom, setQuantity, removeItem, clearDraft]);

  return <OrderDraftContext.Provider value={value}>{children}</OrderDraftContext.Provider>;
}
