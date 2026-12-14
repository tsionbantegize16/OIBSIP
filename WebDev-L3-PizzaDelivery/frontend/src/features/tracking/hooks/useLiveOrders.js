import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useOrderSocket } from "@/shared/realtime/useOrderSocket";
import { getErrorMessage } from "@/shared/api/axiosClient";

const POLL_OFFLINE_MS = 12000; // socket down -> poll every 12s
const POLL_BACKUP_MS = 60000; // socket up -> backup sync every 60s
const FLASH_MS = 4000;

/**
 * Orders that stay in sync on their own.
 *
 *  - Socket.io "order:statusUpdated" patches the matching order instantly.
 *  - An event for an order we don't have yet (new order, or outside the
 *    current filter) triggers a refetch instead.
 *  - Polling fallback: every 12s while the socket is down, every 60s as a
 *    backup while it's up, plus a refetch whenever the socket reconnects.
 *
 * @param fetchOrders stable function (useCallback) -> Promise<{ orders, meta? }>
 * @param options.refetchOnEvent always refetch on events (e.g. filtered admin lists)
 */
export function useLiveOrders(fetchOrders, { refetchOnEvent = false } = {}) {
  const { token } = useAuth();
  const [state, setState] = useState({ orders: [], meta: null, loading: true, error: "", lastSynced: null });
  const [flashIds, setFlashIds] = useState([]);
  const ordersRef = useRef([]);

  useEffect(() => {
    ordersRef.current = state.orders;
  }, [state.orders]);

  const load = useCallback(async () => {
    try {
      const { orders, meta = null } = await fetchOrders();
      setState({ orders, meta, loading: false, error: "", lastSynced: new Date() });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: getErrorMessage(err, "Could not load orders.") }));
    }
  }, [fetchOrders]);

  // Initial load, and again whenever the fetcher (e.g. filters) changes.
  useEffect(() => {
    load();
  }, [load]);

  const flash = useCallback((id) => {
    setFlashIds((ids) => [...ids.filter((x) => x !== id), id]);
    setTimeout(() => setFlashIds((ids) => ids.filter((x) => x !== id)), FLASH_MS);
  }, []);

  const handleUpdate = useCallback(
    (payload) => {
      const known = ordersRef.current.some((o) => o._id === payload.orderId);
      if (known) {
        setState((s) => ({
          ...s,
          lastSynced: new Date(),
          orders: s.orders.map((o) =>
            o._id === payload.orderId
              ? {
                  ...o,
                  orderStatus: payload.orderStatus,
                  paymentStatus: payload.paymentStatus,
                  statusHistory: payload.statusHistory,
                  updatedAt: payload.updatedAt,
                }
              : o
          ),
        }));
        flash(payload.orderId);
      }
      if (!known || refetchOnEvent) load();
    },
    [flash, load, refetchOnEvent]
  );

  const connection = useOrderSocket(token, handleUpdate);

  // Polling fallback / backup sync.
  useEffect(() => {
    const id = setInterval(load, connection === "live" ? POLL_BACKUP_MS : POLL_OFFLINE_MS);
    return () => clearInterval(id);
  }, [connection, load]);

  // Catch up on anything missed while disconnected.
  const prevConnection = useRef(connection);
  useEffect(() => {
    if (prevConnection.current === "offline" && connection === "live") load();
    prevConnection.current = connection;
  }, [connection, load]);

  // Apply a server response right away (e.g. after an admin PATCH).
  const replaceOrder = useCallback((order) => {
    setState((s) => ({ ...s, orders: s.orders.map((o) => (o._id === order._id ? { ...o, ...order } : o)) }));
  }, []);

  return { ...state, connection, flashIds, refresh: load, replaceOrder };
}
