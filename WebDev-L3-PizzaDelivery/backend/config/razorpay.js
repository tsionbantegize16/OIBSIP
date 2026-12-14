const Razorpay = require("razorpay");
const env = require("./env");

// Values copied from .env.example count as "not configured".
const PLACEHOLDERS = ["rzp_test_your_key_id", "your_test_key_secret"];

const isRazorpayConfigured = () =>
  Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET) &&
  env.RAZORPAY_KEY_ID.startsWith("rzp_") &&
  !PLACEHOLDERS.includes(env.RAZORPAY_KEY_ID) &&
  !PLACEHOLDERS.includes(env.RAZORPAY_KEY_SECRET);

/**
 * Mock mode: only when real keys are absent, RAZORPAY_MOCK_MODE=true is set
 * explicitly, and NODE_ENV is not production. Real keys always win.
 */
const isMockMode = () =>
  !isRazorpayConfigured() && env.RAZORPAY_MOCK_MODE && !env.isProduction;

let client = null;
const getRazorpay = () => {
  if (!isRazorpayConfigured()) return null;
  if (!client) {
    client = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
  }
  return client;
};

const describePaymentMode = () => {
  if (isRazorpayConfigured()) {
    return `Razorpay ${env.RAZORPAY_KEY_ID.startsWith("rzp_test_") ? "TEST" : "LIVE"} keys configured`;
  }
  if (isMockMode()) return "Razorpay keys not set - MOCK payment mode (local dev only)";
  return "Razorpay keys not set - checkout disabled (set test keys or RAZORPAY_MOCK_MODE=true)";
};

module.exports = { getRazorpay, isRazorpayConfigured, isMockMode, describePaymentMode };
