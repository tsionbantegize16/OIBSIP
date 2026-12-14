const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

/** 199 -> "₹199" */
export const formatPrice = (amount) => inr.format(Number(amount) || 0);

export const capitalize = (s = "") => s.charAt(0).toUpperCase() + s.slice(1);
