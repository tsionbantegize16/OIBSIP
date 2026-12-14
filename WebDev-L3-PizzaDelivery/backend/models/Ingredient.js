const mongoose = require("mongoose");
const env = require("../config/env");

const INGREDIENT_CATEGORIES = ["base", "sauce", "cheese", "vegetable"];

const ingredientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Ingredient name is required"],
      unique: true,
      trim: true,
    },
    category: {
      type: String,
      enum: {
        values: INGREDIENT_CATEGORIES,
        message: "Category must be one of: " + INGREDIENT_CATEGORIES.join(", "),
      },
      required: [true, "Ingredient category is required"],
    },
    price: {
      type: Number,
      required: [true, "Ingredient price is required"],
      min: [0, "Price cannot be negative"],
    },
    stockQty: {
      type: Number,
      required: true,
      min: [0, "Stock cannot be negative"],
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      required: true,
      min: [0, "Low stock threshold cannot be negative"],
      default: () => env.LOW_STOCK_DEFAULT_THRESHOLD,
    },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ingredientSchema.index({ category: 1, name: 1 });

ingredientSchema.virtual("isLowStock").get(function () {
  return this.stockQty <= this.lowStockThreshold;
});

ingredientSchema.statics.CATEGORIES = INGREDIENT_CATEGORIES;

module.exports =
  mongoose.models.Ingredient || mongoose.model("Ingredient", ingredientSchema);
