// The only place that reads import.meta.env. Everything else imports from here.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const env = Object.freeze({
  apiUrl: API_URL,
  socketUrl: import.meta.env.VITE_SOCKET_URL || "http://localhost:5000",
  razorpayKeyId: import.meta.env.VITE_RAZORPAY_KEY_ID || "",
});

// Swagger UI lives next to the API: http://localhost:5000/api -> /api-docs
export const API_DOCS_URL = API_URL.replace(/\/api\/?$/, "") + "/api-docs";
