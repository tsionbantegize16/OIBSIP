// The 3-stage order flow, shared by the customer tracker and the admin panel.
export const ORDER_FLOW = ["Order Received", "In Kitchen", "Sent to Delivery"];
export const PAYMENT_STATUSES = ["PAID", "PENDING", "FAILED"];

export const nextStatus = (status) => ORDER_FLOW[ORDER_FLOW.indexOf(status) + 1] || null;

/**
 * When each stage was reached, from statusHistory (latest entry wins, so
 * admin corrections show correctly). "Order Received" uses the payment time.
 */
export const stageTimes = (order) => {
  const times = {};
  for (const entry of order.statusHistory || []) {
    if (ORDER_FLOW.includes(entry.status)) times[entry.status] = entry.updatedAt;
  }
  if (order.paidAt) times["Order Received"] = order.paidAt;
  return times;
};

export const shortId = (id) => `#${String(id).slice(-8).toUpperCase()}`;

export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    : "";

export const formatTime = (value) =>
  value ? new Date(value).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) : "";

/** "2 × Margherita, 1 × Custom Pizza (...)" */
export const itemsSummary = (items = []) => items.map((i) => `${i.quantity} × ${i.name}`).join(", ");

/** "Thin Crust · Basil Pesto · Parmesan · Mushrooms, Onions" */
export const customSummary = (c) =>
  c
    ? [c.base?.name, c.sauce?.name, c.cheese?.name, c.vegetables?.length ? c.vegetables.map((v) => v.name).join(", ") : null]
        .filter(Boolean)
        .join(" · ")
    : "";
