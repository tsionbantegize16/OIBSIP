import axiosClient from "@/shared/api/axiosClient";

// ---- Inventory (/api/admin/inventory) ----
export const getInventory = (params) =>
  axiosClient.get("/admin/inventory", { params }).then((r) => r.data); // { count, lowStockCount, items }

export const updateInventoryItem = (id, changes) =>
  axiosClient.patch(`/admin/inventory/${id}`, changes).then((r) => r.data.item);

export const runLowStockCheck = () =>
  axiosClient.post("/admin/inventory/check-alerts").then((r) => r.data);

// ---- Orders (/api/admin/orders) ----
export const getAdminOrders = (params) =>
  axiosClient.get("/admin/orders", { params }).then((r) => r.data); // { orders, total, page, pages }

export const updateOrderStatus = (id, { orderStatus, note, force }) =>
  axiosClient
    .patch(`/admin/orders/${id}/status`, {
      orderStatus,
      ...(note ? { note } : {}),
      ...(force ? { force: true } : {}),
    })
    .then((r) => r.data.order);
