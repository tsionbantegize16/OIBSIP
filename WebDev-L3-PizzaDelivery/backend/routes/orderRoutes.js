const express = require("express");
const { body } = require("express-validator");
const validate = require("../middleware/validate");
const { protect } = require("../middleware/authMiddleware");
const orders = require("../controllers/orderController");

const router = express.Router();

const MAX_ITEMS = 20;
const MAX_QTY = 20;
const MAX_VEGETABLES = 8;

const itemTypeIs = (type) => (value, { req, path }) => {
  const index = path.match(/items\[(\d+)\]/)[1];
  return req.body.items?.[index]?.type === type;
};

const createOrderRules = [
  body("items")
    .isArray({ min: 1, max: MAX_ITEMS })
    .withMessage(`items must be an array of 1-${MAX_ITEMS} pizzas`),
  body("items.*.type")
    .isIn(["preset", "custom"])
    .withMessage('Each item type must be "preset" or "custom"'),
  body("items.*.quantity")
    .isInt({ min: 1, max: MAX_QTY })
    .withMessage(`Quantity must be a whole number from 1 to ${MAX_QTY}`)
    .toInt(),
  body("items.*.pizzaId")
    .if(itemTypeIs("preset"))
    .isMongoId()
    .withMessage("Preset items need a valid pizzaId"),
  body("items.*.customConfig.baseId")
    .if(itemTypeIs("custom"))
    .isMongoId()
    .withMessage("Custom pizzas need a valid baseId"),
  body("items.*.customConfig.sauceId")
    .if(itemTypeIs("custom"))
    .isMongoId()
    .withMessage("Custom pizzas need a valid sauceId"),
  body("items.*.customConfig.cheeseId")
    .if(itemTypeIs("custom"))
    .isMongoId()
    .withMessage("Custom pizzas need a valid cheeseId"),
  body("items.*.customConfig.vegetableIds")
    .if(itemTypeIs("custom"))
    .optional()
    .isArray({ max: MAX_VEGETABLES })
    .withMessage(`vegetableIds must be an array of up to ${MAX_VEGETABLES} ids`),
  body("items.*.customConfig.vegetableIds.*")
    .isMongoId()
    .withMessage("Each vegetableId must be a valid id"),
];

const verifyPaymentRules = [
  body("orderId").isMongoId().withMessage("orderId must be a valid order id"),
  body("razorpayOrderId").isString().trim().notEmpty().withMessage("razorpayOrderId is required"),
  body("razorpayPaymentId").isString().trim().notEmpty().withMessage("razorpayPaymentId is required"),
  body("razorpaySignature").isString().trim().notEmpty().withMessage("razorpaySignature is required"),
];

/**
 * @openapi
 * tags:
 *   - name: Orders
 *     description: Checkout with Razorpay (test mode) and order history
 * components:
 *   schemas:
 *     IngredientSnapshot:
 *       type: object
 *       properties:
 *         ingredientId: { type: string }
 *         name: { type: string, example: Thin Crust }
 *         price: { type: number, example: 99 }
 *     OrderItem:
 *       type: object
 *       properties:
 *         _id: { type: string }
 *         itemType: { type: string, enum: [preset, custom] }
 *         pizza: { type: string, description: PizzaMenu id (preset items only) }
 *         name: { type: string, example: Margherita }
 *         quantity: { type: integer, example: 2 }
 *         unitPrice: { type: number, example: 199 }
 *         lineTotal: { type: number, example: 398 }
 *         customConfig:
 *           type: object
 *           description: Custom items only
 *           properties:
 *             base: { $ref: '#/components/schemas/IngredientSnapshot' }
 *             sauce: { $ref: '#/components/schemas/IngredientSnapshot' }
 *             cheese: { $ref: '#/components/schemas/IngredientSnapshot' }
 *             vegetables: { type: array, items: { $ref: '#/components/schemas/IngredientSnapshot' } }
 *     Order:
 *       type: object
 *       properties:
 *         _id: { type: string }
 *         user: { type: string }
 *         items: { type: array, items: { $ref: '#/components/schemas/OrderItem' } }
 *         totalAmount: { type: number, example: 655 }
 *         currency: { type: string, example: INR }
 *         paymentStatus: { type: string, enum: [PENDING, PAID, FAILED] }
 *         paymentMode: { type: string, enum: [razorpay, mock] }
 *         razorpayOrderId: { type: string, example: order_PxYz123 }
 *         razorpayPaymentId: { type: string }
 *         razorpaySignature: { type: string }
 *         paidAt: { type: string, format: date-time }
 *         orderStatus: { type: string, enum: [Order Received, In Kitchen, Sent to Delivery] }
 *         statusHistory:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               status: { type: string }
 *               note: { type: string }
 *               updatedAt: { type: string, format: date-time }
 *         createdAt: { type: string, format: date-time }
 *         updatedAt: { type: string, format: date-time }
 */

/**
 * @openapi
 * /api/orders/create-order:
 *   post:
 *     summary: Create an order and a Razorpay (test) order
 *     description: >
 *       Prices and the total are calculated on the server from the menu and
 *       ingredient prices in the database; any price sent by the client is ignored.
 *       When Razorpay keys are not set and `RAZORPAY_MOCK_MODE=true` (non-production),
 *       a simulated `order_mock_...` id is returned and `mock` is true.
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [items]
 *             properties:
 *               items:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 20
 *                 items:
 *                   type: object
 *                   required: [type, quantity]
 *                   properties:
 *                     type: { type: string, enum: [preset, custom] }
 *                     quantity: { type: integer, minimum: 1, maximum: 20 }
 *                     pizzaId: { type: string, description: Required when type is preset (GET /api/menu) }
 *                     customConfig:
 *                       type: object
 *                       description: Required when type is custom (ids from GET /api/ingredients)
 *                       properties:
 *                         baseId: { type: string }
 *                         sauceId: { type: string }
 *                         cheeseId: { type: string }
 *                         vegetableIds: { type: array, items: { type: string }, maxItems: 8 }
 *           example:
 *             items:
 *               - type: preset
 *                 pizzaId: PASTE_PIZZA_ID
 *                 quantity: 2
 *               - type: custom
 *                 quantity: 1
 *                 customConfig:
 *                   baseId: PASTE_BASE_ID
 *                   sauceId: PASTE_SAUCE_ID
 *                   cheeseId: PASTE_CHEESE_ID
 *                   vegetableIds: [PASTE_VEG_ID]
 *     responses:
 *       201:
 *         description: Order created with paymentStatus PENDING
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 order: { $ref: '#/components/schemas/Order' }
 *                 razorpayOrder:
 *                   type: object
 *                   properties:
 *                     id: { type: string, example: order_PxYz123 }
 *                     amount: { type: integer, description: Amount in paise, example: 65500 }
 *                     currency: { type: string, example: INR }
 *                     receipt: { type: string }
 *                     status: { type: string, example: created }
 *                 keyId: { type: string, description: Razorpay key id for the checkout widget }
 *                 mock: { type: boolean }
 *       400: { description: Validation error or unavailable item/ingredient, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       401: { description: Not logged in, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       409: { description: Not enough stock, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       502: { description: Razorpay API error, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       503: { description: Payments not configured, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.post("/create-order", protect, createOrderRules, validate, orders.createOrder);

/**
 * @openapi
 * /api/orders/verify-payment:
 *   post:
 *     summary: Verify the Razorpay payment signature and mark the order PAID
 *     description: >
 *       With real keys the signature must equal
 *       HMAC-SHA256(`razorpayOrderId|razorpayPaymentId`, RAZORPAY_KEY_SECRET).
 *       For mock orders (local dev only) any non-empty payment id and signature are accepted.
 *       Calling it again for a PAID order returns the order unchanged.
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature]
 *             properties:
 *               orderId: { type: string, description: Our Order _id }
 *               razorpayOrderId: { type: string, example: order_mock_1a2b3c4d5e6f7a8b }
 *               razorpayPaymentId: { type: string, example: pay_mock_123 }
 *               razorpaySignature: { type: string, example: mock_signature }
 *     responses:
 *       200:
 *         description: Payment verified
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 order: { $ref: '#/components/schemas/Order' }
 *       400: { description: Validation error, mismatched order id or invalid signature, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       401: { description: Not logged in, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       404: { description: Order not found (or belongs to another user), content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.post("/verify-payment", protect, verifyPaymentRules, validate, orders.verifyPayment);

/**
 * @openapi
 * /api/orders/my-orders:
 *   get:
 *     summary: List the logged-in user's orders (newest first)
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: The user's orders
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 count: { type: integer, example: 1 }
 *                 orders: { type: array, items: { $ref: '#/components/schemas/Order' } }
 *       401: { description: Not logged in, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.get("/my-orders", protect, orders.getMyOrders);

module.exports = router;
