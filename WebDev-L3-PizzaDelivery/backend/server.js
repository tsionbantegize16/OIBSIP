require("dotenv").config();

const http = require("http");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const { Server } = require("socket.io");

const env = require("./config/env");
const connectDB = require("./config/db");
const { setupSwagger } = require("./config/swagger");
const { verifyMailer } = require("./utils/mailer");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const { protect, requireAdmin } = require("./middleware/authMiddleware");
const authRoutes = require("./routes/authRoutes");
const menuRoutes = require("./routes/menuRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminInventoryRoutes = require("./routes/adminInventoryRoutes");
const { startLowStockCron } = require("./jobs/lowStockCron");
const adminOrderRoutes = require("./routes/adminOrderRoutes");
const { initOrderSocket } = require("./sockets/orderSocket");
const { describePaymentMode } = require("./config/razorpay");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: env.CLIENT_URL,
    methods: ["GET", "POST", "PATCH"],
  },
});

// Swagger UI is mounted before helmet: helmet's CSP (upgrade-insecure-requests)
// can break the docs page on plain http://localhost.
setupSwagger(app);

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL }));
app.use(morgan(env.isProduction ? "combined" : "dev"));
app.use(express.json());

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

// Rooms + "order:statusUpdated" (see sockets/orderSocket.js).
initOrderSocket(io);
app.set("io", io);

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

start();

module.exports = { app, server, io };
