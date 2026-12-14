// Mounted at /api/admin/inventory behind protect + requireAdmin (see server.js).
const express = require("express");
const { body, param, query } = require("express-validator");
const validate = require("../middleware/validate");
const inventory = require("../controllers/adminInventoryController");

const router = express.Router();

/**
 * @openapi
 * tags:
 *   - name: Admin Inventory
 *     description: Stock levels and low-stock alerts (admin only)
 * components:
 *   schemas:
 *     InventoryItem:
 *       type: object
 *       properties:
 *         _id: { type: string }
 *         name: { type: string, example: Thin Crust }
 *         category: { type: string, enum: [base, sauce, cheese, vegetable] }
 *         price: { type: number, example: 99 }
 *         stockQty: { type: integer, example: 18 }
 *         lowStockThreshold: { type: integer, example: 20 }
 *         isAvailable: { type: boolean, example: true }
 *         isLowStock: { type: boolean, example: true, description: "stockQty <= lowStockThreshold" }
 *         updatedAt: { type: string, format: date-time }
 *     LowStockAlertResult:
 *       type: object
 *       properties:
 *         success: { type: boolean, example: true }
 *         checkedAt: { type: string, format: date-time }
 *         lowStockCount: { type: integer, example: 1 }
 *         alertSent: { type: boolean, example: true }
 *         recipient: { type: string, example: admin@example.com }
 *         preview: { type: boolean, description: "true when SMTP is not configured and the email was only logged" }
 *         error: { type: string, description: Present when the alert could not be sent }
 *         items:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               id: { type: string }
 *               name: { type: string }
 *               category: { type: string }
 *               stockQty: { type: integer }
 *               lowStockThreshold: { type: integer }
 *               isAvailable: { type: boolean }
 */

/**
 * @openapi
 * /api/admin/inventory:
 *   get:
 *     summary: List all ingredients with stock levels
 *     tags: [Admin Inventory]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: category
 *         schema: { type: string, enum: [base, sauce, cheese, vegetable] }
 *       - in: query
 *         name: lowStockOnly
 *         schema: { type: boolean }
 *         description: Only items with stockQty <= lowStockThreshold
 *     responses:
 *       200:
 *         description: Inventory
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 count: { type: integer, example: 22 }
 *                 lowStockCount: { type: integer, example: 0 }
 *                 items: { type: array, items: { $ref: '#/components/schemas/InventoryItem' } }
 *       400: { description: Invalid query, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       401: { description: Not logged in, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       403: { description: "Forbidden: Admin access required", content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.get(
  "/",
  [
    query("category").optional().isIn(["base", "sauce", "cheese", "vegetable"])
      .withMessage("category must be base, sauce, cheese or vegetable"),
    query("lowStockOnly").optional().isIn(["true", "false"])
      .withMessage("lowStockOnly must be true or false"),
  ],
  validate,
  inventory.getInventory
);

/**
 * @openapi
 * /api/admin/inventory/check-alerts:
 *   post:
 *     summary: Run the low-stock check now and email the admin if needed
 *     description: Same check the node-cron job runs on CRON_SCHEDULE.
 *     tags: [Admin Inventory]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Check result
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/LowStockAlertResult' }
 *       401: { description: Not logged in, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       403: { description: "Forbidden: Admin access required", content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.post("/check-alerts", inventory.checkAlerts);

/**
 * @openapi
 * /api/admin/inventory/{id}:
 *   patch:
 *     summary: Update an ingredient's stock, threshold, price or availability
 *     tags: [Admin Inventory]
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
 *             minProperties: 1
 *             properties:
 *               stockQty: { type: integer, minimum: 0, example: 100 }
 *               lowStockThreshold: { type: integer, minimum: 0, example: 20 }
 *               price: { type: number, minimum: 0, example: 99 }
 *               isAvailable: { type: boolean, example: true }
 *     responses:
 *       200:
 *         description: Updated ingredient
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 item: { $ref: '#/components/schemas/InventoryItem' }
 *       400: { description: Validation error, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       401: { description: Not logged in, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       403: { description: "Forbidden: Admin access required", content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *       404: { description: Ingredient not found, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.patch(
  "/:id",
  [
    param("id").isMongoId().withMessage("Invalid ingredient id"),
    body("stockQty").optional().isInt({ min: 0 })
      .withMessage("stockQty must be a whole number >= 0").toInt(),
    body("lowStockThreshold").optional().isInt({ min: 0 })
      .withMessage("lowStockThreshold must be a whole number >= 0").toInt(),
    body("price").optional().isFloat({ min: 0 })
      .withMessage("price must be a number >= 0").toFloat(),
    body("isAvailable").optional().isBoolean({ strict: true })
      .withMessage("isAvailable must be true or false"),
  ],
  validate,
  inventory.updateInventoryItem
);

module.exports = router;
