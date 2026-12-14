const Order = require("../models/Order");
const httpError = require("../utils/httpError");
const { emitOrderStatusUpdate } = require("../sockets/orderSocket");

const FLOW = Order.ORDER_STATUSES; // ["Order Received", "In Kitchen", "Sent to Delivery"]

// GET /api/admin/orders?orderStatus=&paymentStatus=&page=&limit=
const getOrders = async (req, res) => {
  const { orderStatus, paymentStatus } = req.query;
  const page = req.query.page || 1;
  const limit = req.query.limit || 50;

  const filter = {
    ...(orderStatus && { orderStatus }),
    ...(paymentStatus && { paymentStatus }),
  };

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("user", "name email") // only safe fields
      .select("-razorpaySignature")
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    count: orders.length,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
    orders,
  });
};

/**
 * PATCH /api/admin/orders/:id/status
 *
 * Rules:
 *  1. Only PAID orders can change status.
 *  2. Normal flow moves exactly one step forward:
 *       Order Received -> In Kitchen -> Sent to Delivery
 *     Skipping a step, going backwards or "changing" to the current status is
 *     rejected with 400.
 *  3. Corrections: send `force: true` with a `note` to set any other valid
 *     status (e.g. move back to "In Kitchen"). Rule 1 still applies.
 */
const updateOrderStatus = async (req, res) => {
  const { orderStatus, force = false } = req.body;
  const note = (req.body.note || "").trim();

  const order = await Order.findById(req.params.id);
  if (!order) throw httpError(404, "Order not found");

  if (order.paymentStatus !== "PAID") {
    throw httpError(400, `Only PAID orders can change status (this order is ${order.paymentStatus})`);
  }

  const current = order.orderStatus;
  if (orderStatus === current) {
    throw httpError(400, `Order is already "${current}"`);
  }

  const next = FLOW[FLOW.indexOf(current) + 1];
  if (!force && orderStatus !== next) {
    throw httpError(
      400,
      next
        ? `Invalid transition "${current}" -> "${orderStatus}". Next allowed status is "${next}" (send force: true with a note to correct a status).`
        : `Order is already "${current}" (final status). Send force: true with a note to correct it.`
    );
  }
  if (force && !note) {
    throw httpError(400, "A note is required when force is true");
  }

  // Atomic: only applies if nobody changed the status in the meantime.
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, orderStatus: current },
    {
      $set: { orderStatus },
      $push: {
        statusHistory: {
          status: orderStatus,
          note: note || (force ? "" : `Moved from "${current}"`),
          updatedAt: new Date(),
        },
      },
    },
    { returnDocument: "after", runValidators: true }
  ).populate("user", "name email");

  if (!updated) {
    throw httpError(409, "Order status was changed by someone else - refresh and try again");
  }

  emitOrderStatusUpdate(updated);

  const result = updated.toObject();
  delete result.razorpaySignature;
  res.json({ success: true, order: result });
};

module.exports = { getOrders, updateOrderStatus };
