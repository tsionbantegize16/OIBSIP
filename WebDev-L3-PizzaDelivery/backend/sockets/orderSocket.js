// Socket.io rooms and the live order status event.
//
// Connect with a JWT (same token as the REST API):
//   io(URL, { auth: { token: "<JWT>" } })
//
// Rooms:
//   user:<userId>   joined automatically for every authenticated socket
//   admins          joined automatically by admin sockets (sees all orders)
//   order:<orderId> joined on request via "order:join" (owner or admin only)
//
// Event emitted by the server:
//   "order:statusUpdated" -> { orderId, orderStatus, paymentStatus, updatedAt, statusHistory, userId }
//
// Sockets without a token may connect (e.g. before login) but join no rooms.
// A token that is present but invalid/expired is rejected (connect_error).

const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const env = require("../config/env");
const Order = require("../models/Order");

const ORDER_STATUS_EVENT = "order:statusUpdated";
const ADMIN_ROOM = "admins";
const userRoom = (userId) => `user:${userId}`;
const orderRoom = (orderId) => `order:${orderId}`;

let ioInstance = null;

const getTokenFromHandshake = (socket) => {
  const { auth = {}, query = {}, headers = {} } = socket.handshake;
  if (auth.token) return String(auth.token).replace(/^Bearer\s+/i, "");
  if (query.token) return String(query.token);
  const header = headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
};

const authenticateSocket = (socket, next) => {
  const token = getTokenFromHandshake(socket);
  if (!token) {
    socket.data.user = null; // anonymous: allowed to connect, no rooms
    return next();
  }
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    socket.data.user = { id: String(decoded.id), role: decoded.role };
    return next();
  } catch (err) {
    const message = err.name === "TokenExpiredError" ? "Token expired" : "Invalid token";
    return next(new Error(message));
  }
};

const initOrderSocket = (io) => {
  ioInstance = io;
  io.use(authenticateSocket);

  io.on("connection", (socket) => {
    const user = socket.data.user;

    if (user) {
      socket.join(userRoom(user.id));
      if (user.role === "admin") socket.join(ADMIN_ROOM);
    }
    console.log(
      `[socket] connected ${socket.id} ${user ? `user=${user.id} role=${user.role}` : "(anonymous)"}`
    );

    // Subscribe to one order's updates. ack -> { ok, room?, error? }
    socket.on("order:join", async (payload, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      try {
        if (!user) return reply({ ok: false, error: "Authentication required" });
        const orderId = payload && payload.orderId;
        if (!mongoose.isValidObjectId(orderId)) return reply({ ok: false, error: "Invalid orderId" });

        const order = await Order.findById(orderId, "user").lean();
        const allowed = order && (user.role === "admin" || String(order.user) === user.id);
        if (!allowed) return reply({ ok: false, error: "Order not found" });

        socket.join(orderRoom(orderId));
        return reply({ ok: true, room: orderRoom(orderId) });
      } catch (err) {
        console.error("[socket] order:join failed:", err.message);
        return reply({ ok: false, error: "Could not join order room" });
      }
    });

    socket.on("order:leave", (payload, ack) => {
      const orderId = payload && payload.orderId;
      if (orderId) socket.leave(orderRoom(orderId));
      if (typeof ack === "function") ack({ ok: true });
    });

    socket.on("disconnect", (reason) => {
      console.log(`[socket] disconnected ${socket.id} (${reason})`);
    });
  });

  return io;
};

const getIO = () => ioInstance;

const buildStatusPayload = (order) => ({
  orderId: String(order._id),
  orderStatus: order.orderStatus,
  paymentStatus: order.paymentStatus,
  updatedAt: order.updatedAt || new Date(),
  statusHistory: order.statusHistory,
  userId: String(order.user?._id || order.user),
});

/**
 * Emits "order:statusUpdated" to the customer's room, the order's room and
 * the admins room. Socket.io sends it once per socket even if a socket is in
 * several of these rooms. Never throws (a socket problem must not fail a REST call).
 */
const emitOrderStatusUpdate = (order) => {
  if (!ioInstance) return null;
  try {
    const payload = buildStatusPayload(order);
    ioInstance
      .to([userRoom(payload.userId), orderRoom(payload.orderId), ADMIN_ROOM])
      .emit(ORDER_STATUS_EVENT, payload);
    return payload;
  } catch (err) {
    console.error("[socket] emit failed:", err.message);
    return null;
  }
};

module.exports = {
  initOrderSocket,
  getIO,
  emitOrderStatusUpdate,
  buildStatusPayload,
  ORDER_STATUS_EVENT,
  ADMIN_ROOM,
  userRoom,
  orderRoom,
};
