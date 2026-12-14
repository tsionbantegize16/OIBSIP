import axiosClient from "@/shared/api/axiosClient";

// GET /api/orders/my-orders -> { count, orders } (newest first)
export const getMyOrders = () => axiosClient.get("/orders/my-orders").then((r) => r.data);
