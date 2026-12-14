const mongoose = require("mongoose");

const MENU_CATEGORIES = ["classic", "specialty", "vegetarian"];

const ingredientRef = { type: mongoose.Schema.Types.ObjectId, ref: "Ingredient" };

const pizzaMenuSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Pizza name is required"],
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Pizza description is required"],
      trim: true,
    },
    category: {
      type: String,
      enum: {
        values: MENU_CATEGORIES,
        message: "Category must be one of: " + MENU_CATEGORIES.join(", "),
      },
      default: "classic",
    },
    price: {
      type: Number,
      required: [true, "Pizza price is required"],
      min: [0, "Price cannot be negative"],
    },
    imageUrl: { type: String, default: "" },
    // Default recipe; lets the custom builder start from a preset pizza.
    defaultIngredients: {
      base: ingredientRef,
      sauce: ingredientRef,
      cheese: ingredientRef,
      vegetables: [ingredientRef],
    },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

pizzaMenuSchema.statics.CATEGORIES = MENU_CATEGORIES;

module.exports =
  mongoose.models.PizzaMenu || mongoose.model("PizzaMenu", pizzaMenuSchema);
