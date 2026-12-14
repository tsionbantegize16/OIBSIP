// Mounted at /api/admin/orders behind protect + requireAdmin (see server.js).
const express = require("express");
const { body, param, query } = require("express-validator");
const validate = require("../middleware/validate");
const Order = require("../models/Order");
const adminOrders = require("../controllers/adminOrderController");

const router = express.Router();

const ORDER_STATUSES = Order.ORDER_STATUSES;
const PAYMENT_STATUSES = Order.PAYMENT_STATUSES;

/**
 * @openapi
 * tags:
 *   - name: Admin Orders
 *     description: >
 *       Order panel for admins. Every status change emits the Socket.io event
 *       `order:statusUpdated` with `{ orderId, orderStatus, paymentStatus, updatedAt,
 *       statusHistory, userId }` to rooms `user:<userId>`, `order:<orderId>` and `admins`.
 * components:
 *   schemas:
 *     AdminOrder:
 *       allOf:
 *         - $ref: '#/components/schemas/Order'
 *         - type: object
 *           properties:
 *             user:
 *               type: object
 *               properties:
 *                 _id: { type: string }
 *                 name: { type: string, example: Tsion }
 *                 email: { type: string, example: user@example.com }
 */

/**
 * @openapi
 * /api/admin/orders:
 *   get:
 *     summary: List customer orders (newest first)
 *     tags: [Admin Orders]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: orderStatus
 *         schema: { type: string, enum: [Order Received, In Kitchen, Sent to Delivery] }
 *       - in: query
 *         name: paymentStatus
 *         schema: { type: string, enum: [PENDING, PAID, FAILED] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 50 }
 *     responses:
 *       200:
 *         description: Orders with basic customer info
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 count: { type: integer, example: 10 }
 *                 total: { type: integer, example: 42 }
 *                 page: { type: integer, example: 1 }
 *                 pages: { type: integer, example: 1 }
 *                 orders: { type: array, items: { $ref: '#/components/schemas/AdminOrder' } }
 *       400: { description: Invalid filter, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       401: { description: Not logged in, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       403: { description: "Forbidden: Admin access required", content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.get(
  "/",
  [
    query("orderStatus").optional().isIn(ORDER_STATUSES)
      .withMessage(`orderStatus must be one of: ${ORDER_STATUSES.join(", ")}`),
    query("paymentStatus").optional().isIn(PAYMENT_STATUSES)
      .withMessage(`paymentStatus must be one of: ${PAYMENT_STATUSES.join(", ")}`),
    query("page").optional().isInt({ min: 1 }).withMessage("page must be >= 1").toInt(),
    query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("limit must be 1-100").toInt(),
  ],
  validate,
  adminOrders.getOrders
);

/**
 * @openapi
 * /api/admin/orders/{id}/status:
 *   patch:
 *     summary: Move an order to its next status
 *     description: |
 *       Rules:
 *       1. Only **PAID** orders can change status.
 *       2. Normal flow is exactly one step forward:
 *          `Order Received` → `In Kitchen` → `Sent to Delivery`.
 *          Skipping a step, going backwards or repeating the current status returns 400.
 *       3. To correct a mistake, send `force: true` **with a `note`** to set any other valid status.
 *
 *       On success the change is added to `statusHistory` and `order:statusUpdated` is emitted over Socket.io.
 *     tags: [Admin Orders]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderStatus]
 *             properties:
 *               orderStatus: { type: string, enum: [Order Received, In Kitchen, Sent to Delivery], example: In Kitchen }
 *               note: { type: string, maxLength: 200, example: Chef started preparing }
 *               force: { type: boolean, default: false, description: Allow a non-sequential correction (note required) }
 *     responses:
 *       200:
 *         description: Status updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 order: { $ref: '#/components/schemas/AdminOrder' }
 *       400: { description: Invalid status, transition not allowed, or order not PAID, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       401: { description: Not logged in, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       403: { description: "Forbidden: Admin access required", content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       404: { description: Order not found, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       409: { description: Status changed concurrently, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.patch(
  "/:id/status",
  [
    param("id").isMongoId().withMessage("Invalid order id"),
    body("orderStatus").isIn(ORDER_STATUSES)
      .withMessage(`orderStatus must be one of: ${ORDER_STATUSES.join(", ")}`),
    body("note").optional().isString().withMessage("note must be text")
      .trim().isLength({ max: 200 }).withMessage("note must be at most 200 characters"),
    body("force").optional().isBoolean({ strict: true }).withMessage("force must be true or false"),
  ],
  validate,
  adminOrders.updateOrderStatus
);

module.exports = router;
