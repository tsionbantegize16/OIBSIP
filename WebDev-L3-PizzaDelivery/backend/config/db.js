const mongoose = require("mongoose");
const env = require("./env");

mongoose.connection.on("disconnected", () => {
  console.warn("[db] MongoDB disconnected");
});

mongoose.connection.on("reconnected", () => {
  console.log("[db] MongoDB reconnected");
});

mongoose.connection.on("error", (err) => {
  console.error("[db] MongoDB error:", err.message);
});

/**
 * Connect to MongoDB using MONGODB_URI.
 * Throws if the URI is missing or the connection fails, so the caller
 * can decide whether to exit.
 */
const connectDB = async () => {
  if (!env.MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is not set. Add it to backend/.env (see .env.example)."
    );
  }

  try {
    const conn = await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(
      `[db] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`
    );
    return conn;
  } catch (err) {
    throw new Error(`MongoDB connection failed: ${err.message}`);
  }
};

module.exports = connectDB;
