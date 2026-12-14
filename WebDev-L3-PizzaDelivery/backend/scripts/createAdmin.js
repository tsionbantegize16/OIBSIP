// Creates (or promotes) an admin account. There is no public admin sign-up.
//
// Usage:
//   npm run seed:admin -- <email> <password> [name]
// or set SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD / SEED_ADMIN_NAME in .env.

require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");

const [argEmail, argPassword, ...argName] = process.argv.slice(2);
const email = (argEmail || process.env.SEED_ADMIN_EMAIL || "").toLowerCase().trim();
const password = argPassword || process.env.SEED_ADMIN_PASSWORD || "";
const name = argName.join(" ") || process.env.SEED_ADMIN_NAME || "Admin";

const run = async () => {
  if (!email || !password) {
    console.error("Usage: npm run seed:admin -- <email> <password> [name]");
    process.exit(1);
  }
  if (password.length < 8 || !/\d/.test(password)) {
    console.error("Password must be at least 8 characters and contain a number.");
    process.exit(1);
  }

  await connectDB();

  let user = await User.findOne({ email });
  if (user) {
    user.role = "admin";
    user.password = password;
    user.isEmailVerified = true;
    await user.save();
    console.log(`Updated existing account ${email} to admin (password reset).`);
  } else {
    user = await User.create({ name, email, password, role: "admin", isEmailVerified: true });
    console.log(`Created admin account ${email}.`);
  }

  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error("[seed:admin]", err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
