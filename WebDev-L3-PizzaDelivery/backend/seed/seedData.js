// Repeatable seed: safe to run any number of times.
//   npm run seed
//
// - Ingredients and menu pizzas are upserted by name (no duplicates).
// - Ingredient stockQty is only set when the ingredient is first created, so
//   re-seeding never overwrites stock levels changed later by an admin.
// - The admin user is created if missing; an existing admin keeps its password.

require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const env = require("../config/env");
const Ingredient = require("../models/Ingredient");
const PizzaMenu = require("../models/PizzaMenu");
const User = require("../models/User");

// Prices in INR. lowStockThreshold 20 makes threshold logic easy to test.
const INGREDIENTS = [
  // Bases
  { name: "Thin Crust", category: "base", price: 99, stockQty: 100, lowStockThreshold: 20 },
  { name: "Hand Tossed", category: "base", price: 99, stockQty: 100, lowStockThreshold: 20 },
  { name: "Cheese Burst", category: "base", price: 149, stockQty: 80, lowStockThreshold: 20 },
  { name: "Whole Wheat", category: "base", price: 119, stockQty: 60, lowStockThreshold: 20 },
  { name: "Gluten Free", category: "base", price: 159, stockQty: 40, lowStockThreshold: 20 },

  // Sauces
  { name: "Classic Tomato", category: "sauce", price: 29, stockQty: 100, lowStockThreshold: 20 },
  { name: "Spicy Marinara", category: "sauce", price: 39, stockQty: 80, lowStockThreshold: 20 },
  { name: "Creamy Garlic", category: "sauce", price: 49, stockQty: 80, lowStockThreshold: 20 },
  { name: "Smoky BBQ", category: "sauce", price: 49, stockQty: 80, lowStockThreshold: 20 },
  { name: "Basil Pesto", category: "sauce", price: 59, stockQty: 50, lowStockThreshold: 20 },

  // Cheeses
  { name: "Mozzarella", category: "cheese", price: 59, stockQty: 120, lowStockThreshold: 20 },
  { name: "Cheddar", category: "cheese", price: 69, stockQty: 80, lowStockThreshold: 20 },
  { name: "Parmesan", category: "cheese", price: 79, stockQty: 60, lowStockThreshold: 20 },
  { name: "Vegan Cheese", category: "cheese", price: 89, stockQty: 40, lowStockThreshold: 20 },

  // Vegetables
  { name: "Bell Peppers", category: "vegetable", price: 25, stockQty: 100, lowStockThreshold: 20 },
  { name: "Onions", category: "vegetable", price: 20, stockQty: 100, lowStockThreshold: 20 },
  { name: "Black Olives", category: "vegetable", price: 35, stockQty: 80, lowStockThreshold: 20 },
  { name: "Mushrooms", category: "vegetable", price: 35, stockQty: 80, lowStockThreshold: 20 },
  { name: "Sweet Corn", category: "vegetable", price: 25, stockQty: 80, lowStockThreshold: 20 },
  { name: "Jalapenos", category: "vegetable", price: 30, stockQty: 60, lowStockThreshold: 20 },
  { name: "Tomatoes", category: "vegetable", price: 20, stockQty: 100, lowStockThreshold: 20 },
  { name: "Spinach", category: "vegetable", price: 25, stockQty: 60, lowStockThreshold: 20 },
];

// defaultIngredients use ingredient names; they are resolved to ids below.
const MENU = [
  {
    name: "Margherita",
    description: "Classic tomato sauce, fresh mozzarella and a hint of basil.",
    category: "classic",
    price: 199,
    imageUrl: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=800",
    defaultIngredients: { base: "Hand Tossed", sauce: "Classic Tomato", cheese: "Mozzarella", vegetables: ["Tomatoes"] },
  },
  {
    name: "Pepperoni Classic",
    description: "Loaded with spicy pepperoni slices over mozzarella and tomato sauce.",
    category: "classic",
    price: 299,
    imageUrl: "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=800",
    defaultIngredients: { base: "Hand Tossed", sauce: "Classic Tomato", cheese: "Mozzarella", vegetables: [] },
  },
  {
    name: "Veggie Garden",
    description: "Bell peppers, onions, mushrooms, olives and sweet corn on a thin crust.",
    category: "vegetarian",
    price: 279,
    imageUrl: "https://images.unsplash.com/photo-1511689660979-10d2b1aada49?w=800",
    defaultIngredients: {
      base: "Thin Crust",
      sauce: "Classic Tomato",
      cheese: "Mozzarella",
      vegetables: ["Bell Peppers", "Onions", "Mushrooms", "Black Olives", "Sweet Corn"],
    },
  },
  {
    name: "Pesto Spinach Delight",
    description: "Basil pesto, spinach, tomatoes and parmesan on a whole wheat base.",
    category: "vegetarian",
    price: 319,
    imageUrl: "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=800",
    defaultIngredients: { base: "Whole Wheat", sauce: "Basil Pesto", cheese: "Parmesan", vegetables: ["Spinach", "Tomatoes"] },
  },
  {
    name: "BBQ Chicken",
    description: "Smoky BBQ sauce, grilled chicken, onions and cheddar.",
    category: "specialty",
    price: 379,
    imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800",
    defaultIngredients: { base: "Hand Tossed", sauce: "Smoky BBQ", cheese: "Cheddar", vegetables: ["Onions"] },
  },
  {
    name: "Fiery Jalapeno Burst",
    description: "Cheese burst crust with spicy marinara, jalapenos and bell peppers.",
    category: "specialty",
    price: 399,
    imageUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800",
    defaultIngredients: { base: "Cheese Burst", sauce: "Spicy Marinara", cheese: "Mozzarella", vegetables: ["Jalapenos", "Bell Peppers"] },
  },
];

const seedIngredients = async () => {
  let created = 0;
  for (const { stockQty, ...fields } of INGREDIENTS) {
    const res = await Ingredient.updateOne(
      { name: fields.name },
      { $set: { ...fields, isAvailable: true }, $setOnInsert: { stockQty } },
      { upsert: true, runValidators: true }
    );
    created += res.upsertedCount;
  }
  console.log(`[seed] Ingredients: ${INGREDIENTS.length} total, ${created} newly created`);
};

const seedMenu = async () => {
  const ingredients = await Ingredient.find({}, "name").lean();
  const idByName = new Map(ingredients.map((i) => [i.name, i._id]));
  const idOf = (name) => {
    const id = idByName.get(name);
    if (!id) throw new Error(`Seed menu references unknown ingredient "${name}"`);
    return id;
  };

  let created = 0;
  for (const pizza of MENU) {
    const d = pizza.defaultIngredients;
    const res = await PizzaMenu.updateOne(
      { name: pizza.name },
      {
        $set: {
          ...pizza,
          isAvailable: true,
          defaultIngredients: {
            base: idOf(d.base),
            sauce: idOf(d.sauce),
            cheese: idOf(d.cheese),
            vegetables: d.vegetables.map(idOf),
          },
        },
      },
      { upsert: true, runValidators: true }
    );
    created += res.upsertedCount;
  }
  console.log(`[seed] Menu pizzas: ${MENU.length} total, ${created} newly created`);
};

const seedAdmin = async () => {
  let email = process.env.SEED_ADMIN_EMAIL;
  let password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME || "Pizza Admin";

  if (!email || !password) {
    if (env.isProduction) {
      throw new Error("SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set in production");
    }
    // Local-development fallback only. Not a real credential.
    email = email || "admin@oasispizza.test";
    password = password || "Admin12345";
    console.warn(`[seed] SEED_ADMIN_* not set - using local dev admin ${email}`);
  }

  email = email.toLowerCase().trim();
  const existing = await User.findOne({ email });

  if (!existing) {
    // Created with save() so the password goes through the bcrypt hook.
    await User.create({ name, email, password, role: "admin", isEmailVerified: true });
    console.log(`[seed] Admin: created ${email}`);
    return;
  }

  // Keep the existing password; just make sure the account is an admin.
  if (existing.role !== "admin" || !existing.isEmailVerified) {
    existing.role = "admin";
    existing.isEmailVerified = true;
    await existing.save();
    console.log(`[seed] Admin: promoted existing account ${email}`);
  } else {
    console.log(`[seed] Admin: ${email} already exists (password unchanged)`);
  }
};

const seedAll = async () => {
  await seedIngredients();
  await seedMenu();
  await seedAdmin();
};

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedAll();
      console.log("[seed] Done.");
    } catch (err) {
      console.error("[seed] Failed:", err.message);
      process.exitCode = 1;
    } finally {
      await mongoose.disconnect();
    }
  })();
}

module.exports = { seedAll, INGREDIENTS, MENU };
