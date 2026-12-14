const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

/** 199 -> "₹199" */
export const formatPrice = (amount) => inr.format(Number(amount) || 0);

export const capitalize = (s = "") => s.charAt(0).toUpperCase() + s.slice(1);

/** "14 Dec 2026, 3:05 pm" */
export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    : "";

export const formatTime = (value) =>
  value ? new Date(value).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) : "";
