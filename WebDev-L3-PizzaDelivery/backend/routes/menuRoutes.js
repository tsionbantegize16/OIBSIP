// Mounted at /api in server.js -> GET /api/menu and GET /api/ingredients
const express = require("express");
const { getMenu, getIngredients } = require("../controllers/menuController");

const router = express.Router();

/**
 * @openapi
 * tags:
 *   - name: Menu
 *     description: Preset pizzas and ingredients for the custom pizza builder
 * components:
 *   schemas:
 *     IngredientSummary:
 *       type: object
 *       properties:
 *         _id: { type: string, example: 6650f1c2a1b2c3d4e5f60718 }
 *         name: { type: string, example: Mozzarella }
 *         category: { type: string, enum: [base, sauce, cheese, vegetable], example: cheese }
 *         price: { type: number, example: 59 }
 *     Ingredient:
 *       allOf:
 *         - $ref: '#/components/schemas/IngredientSummary'
 *         - type: object
 *           properties:
 *             stockQty: { type: integer, example: 80 }
 *             lowStockThreshold: { type: integer, example: 20 }
 *             inStock: { type: boolean, example: true, description: "stockQty > 0" }
 *             isLowStock: { type: boolean, example: false, description: "0 < stockQty <= lowStockThreshold" }
 *     Pizza:
 *       type: object
 *       properties:
 *         _id: { type: string, example: 6650f1c2a1b2c3d4e5f60719 }
 *         name: { type: string, example: Margherita }
 *         description: { type: string, example: Classic tomato sauce, fresh mozzarella and a hint of basil. }
 *         category: { type: string, enum: [classic, specialty, vegetarian], example: classic }
 *         price: { type: number, example: 199 }
 *         imageUrl: { type: string }
 *         isAvailable: { type: boolean, example: true }
 *         defaultIngredients:
 *           type: object
 *           properties:
 *             base: { $ref: '#/components/schemas/IngredientSummary' }
 *             sauce: { $ref: '#/components/schemas/IngredientSummary' }
 *             cheese: { $ref: '#/components/schemas/IngredientSummary' }
 *             vegetables:
 *               type: array
 *               items: { $ref: '#/components/schemas/IngredientSummary' }
 */

/**
 * @openapi
 * /api/menu:
 *   get:
 *     summary: List available preset pizzas
 *     tags: [Menu]
 *     parameters:
 *       - in: query
 *         name: category
 *         required: false
 *         schema: { type: string, enum: [classic, specialty, vegetarian] }
 *     responses:
 *       200:
 *         description: Available pizzas
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 count: { type: integer, example: 6 }
 *                 pizzas:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Pizza' }
 *       400: { description: Invalid category, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.get("/menu", getMenu);

/**
 * @openapi
 * /api/ingredients:
 *   get:
 *     summary: List available ingredients for the custom pizza builder
 *     description: >
 *       Returns a flat `ingredients` list plus `byCategory`, grouped in builder
 *       step order (base, sauce, cheese, vegetable). Each ingredient includes
 *       `stockQty`, `lowStockThreshold`, `inStock` and `isLowStock` for live stock status.
 *     tags: [Menu]
 *     parameters:
 *       - in: query
 *         name: category
 *         required: false
 *         schema: { type: string, enum: [base, sauce, cheese, vegetable] }
 *     responses:
 *       200:
 *         description: Available ingredients
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 count: { type: integer, example: 22 }
 *                 ingredients:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Ingredient' }
 *                 byCategory:
 *                   type: object
 *                   properties:
 *                     base: { type: array, items: { $ref: '#/components/schemas/Ingredient' } }
 *                     sauce: { type: array, items: { $ref: '#/components/schemas/Ingredient' } }
 *                     cheese: { type: array, items: { $ref: '#/components/schemas/Ingredient' } }
 *                     vegetable: { type: array, items: { $ref: '#/components/schemas/Ingredient' } }
 *       400: { description: Invalid category, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
router.get("/ingredients", getIngredients);

module.exports = router;
