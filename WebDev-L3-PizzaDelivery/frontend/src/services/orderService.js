import axiosClient from "../api/axiosClient";

/** Draft items -> body for POST /api/orders/create-order (no prices: the server prices it). */
export const toOrderPayload = (items) => ({
  items: items.map((item) =>
    item.type === "custom"
      ? { type: "custom", quantity: item.quantity, customConfig: item.customConfig }
      : { type: "preset", quantity: item.quantity, pizzaId: item.pizzaId }
  ),
});

// -> { order, razorpayOrder, keyId, mock }
export const createOrder = (items) =>
  axiosClient.post("/orders/create-order", toOrderPayload(items)).then((r) => r.data);

// -> { order }
export const verifyPayment = ({ orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature }) =>
  axiosClient
    .post("/orders/verify-payment", { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature })
    .then((r) => r.data);

// -> { count, orders }
export const getMyOrders = () => axiosClient.get("/orders/my-orders").then((r) => r.data);
