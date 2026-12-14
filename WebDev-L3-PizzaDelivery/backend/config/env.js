// Central place to read environment variables with safe defaults.
// dotenv is loaded at the top of server.js before this file is required.

const toBool = (value, fallback = false) => {
  if (value === undefined || value === "") return fallback;
  return ["true", "1", "yes"].includes(String(value).toLowerCase());
};

const toInt = (value, fallback) => {
  const n = parseInt(value, 10);
  return Number.isNaN(n) ? fallback : n;
};

const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: toInt(process.env.PORT, 5000),
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:5173",
  MONGODB_URI: process.env.MONGODB_URI || "",

  JWT_SECRET: process.env.JWT_SECRET || "",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",

  SMTP_HOST: process.env.SMTP_HOST || "",
  SMTP_PORT: toInt(process.env.SMTP_PORT, 587),
  SMTP_SECURE: toBool(process.env.SMTP_SECURE, false),
  SMTP_USER: process.env.SMTP_USER || "",
  SMTP_PASS: process.env.SMTP_PASS || "",
  SMTP_FROM: process.env.SMTP_FROM || "",
  ADMIN_ALERT_EMAIL: process.env.ADMIN_ALERT_EMAIL || "",

  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || "",
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || "",
  // Simulated payments when real test keys are absent (never in production).
  RAZORPAY_MOCK_MODE: toBool(process.env.RAZORPAY_MOCK_MODE, false),

  CRON_SCHEDULE: process.env.CRON_SCHEDULE || "0 */1 * * *",
  LOW_STOCK_DEFAULT_THRESHOLD: toInt(process.env.LOW_STOCK_DEFAULT_THRESHOLD, 20),
};

env.isProduction = env.NODE_ENV === "production";

module.exports = env;
