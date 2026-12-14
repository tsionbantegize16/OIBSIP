// Must run first so every module below sees the environment variables.
require("dotenv").config();

const http = require("http");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const mongoose = require("mongoose");
const { Server } = require("socket.io");

// Config & infrastructure
const env = require("./config/env");
const connectDB = require("./config/db");
const { setupSwagger } = require("./config/swagger");
const { describePaymentMode } = require("./config/razorpay");
const { verifyMailer } = require("./utils/mailer");
const { initOrderSocket } = require("./sockets/orderSocket");
const { startLowStockCron, stopLowStockCron } = require("./jobs/lowStockCron");

// Middleware
const { notFound, errorHandler } = require("./middleware/errorHandler");
const { protect, requireAdmin } = require("./middleware/authMiddleware");

// Routes
const authRoutes = require("./routes/authRoutes");
const menuRoutes = require("./routes/menuRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminInventoryRoutes = require("./routes/adminInventoryRoutes");
const adminOrderRoutes = require("./routes/adminOrderRoutes");

// ---- HTTP server + Socket.io -------------------------------------------------
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: env.CLIENT_URL, methods: ["GET", "POST", "PATCH"] },
});

// Rooms + "order:statusUpdated" (see sockets/orderSocket.js). Controllers emit
// through emitOrderStatusUpdate(); io is also available as req.app.get("io").
initOrderSocket(io);
app.set("io", io);

// ---- Middleware -----------------------------------------------------------------
// Swagger UI is mounted before helmet: helmet's CSP (upgrade-insecure-requests)
// can break the docs page on plain http://localhost.
setupSwagger(app); // /api-docs and /api-docs.json

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL }));
app.use(morgan(env.isProduction ? "combined" : "dev"));
app.use(express.json({ limit: "100kb" }));

// ---- Routes ---------------------------------------------------------------------
/**
 * @openapi
 * /api/health:
 *   get:
 *     summary: Health check
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Server is up
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 status: { type: string, example: ok }
 *                 service: { type: string, example: pizza-delivery-backend }
 */
app.get("/api/health", (req, res) => {
  res.json({ success: true, status: "ok", service: "pizza-delivery-backend" });
});

app.use("/api/auth", authRoutes);
app.use("/api", menuRoutes); // GET /api/menu, GET /api/ingredients
app.use("/api/orders", orderRoutes);
app.use("/api/admin/inventory", protect, requireAdmin, adminInventoryRoutes);
app.use("/api/admin/orders", protect, requireAdmin, adminOrderRoutes);

// Must stay after all routes.
app.use(notFound);
app.use(errorHandler);

// ---- Startup --------------------------------------------------------------------
const start = async () => {
  try {
    await connectDB();
    await verifyMailer();
    console.log("[payments]", describePaymentMode());
    startLowStockCron();

    server.listen(env.PORT, () => {
      console.log(`Server running on http://localhost:${env.PORT}`);
      console.log(`Swagger docs at http://localhost:${env.PORT}/api-docs`);
    });
  } catch (err) {
    console.error("[startup]", err.message);
    process.exit(1);
  }
};

// ---- Graceful shutdown ----------------------------------------------------------
let shuttingDown = false;

const shutdown = async (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[shutdown] ${signal} received - closing gracefully`);

  // Hard stop if something hangs.
  const force = setTimeout(() => {
    console.error("[shutdown] Timed out - forcing exit");
    process.exit(1);
  }, 10000);
  force.unref();

  try {
    stopLowStockCron();
    await new Promise((resolve) => io.close(() => resolve())); // also closes the HTTP server
    await mongoose.disconnect();
    console.log("[shutdown] Closed cleanly");
    process.exit(0);
  } catch (err) {
    console.error("[shutdown] Error:", err.message);
    process.exit(1);
  }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  console.error("[unhandledRejection]", reason);
});

start();

module.exports = { app, server, io };
