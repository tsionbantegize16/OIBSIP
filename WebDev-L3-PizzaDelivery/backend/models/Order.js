const mongoose = require("mongoose");

const PAYMENT_STATUSES = ["PENDING", "PAID", "FAILED"];
const ORDER_STATUSES = ["Order Received", "In Kitchen", "Sent to Delivery"];

// Snapshot of an ingredient at order time (name/price won't change later).
const ingredientSnapshotSchema = new mongoose.Schema(
  {
    ingredientId: { type: mongoose.Schema.Types.ObjectId, ref: "Ingredient", required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

// The 4-step builder selections for a custom pizza.
const customConfigSchema = new mongoose.Schema(
  {
    base: { type: ingredientSnapshotSchema, required: true },
    sauce: { type: ingredientSnapshotSchema, required: true },
    cheese: { type: ingredientSnapshotSchema, required: true },
    vegetables: { type: [ingredientSnapshotSchema], default: [] },
  },
  { _id: false }
);

const orderItemSchema = new mongoose.Schema(
  {
    itemType: { type: String, enum: ["preset", "custom"], required: true },
    pizza: { type: mongoose.Schema.Types.ObjectId, ref: "PizzaMenu" }, // preset only
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
    customConfig: { type: customConfigSchema, default: undefined }, // custom only
  },
  { _id: true }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: "" },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    items: {
      type: [orderItemSchema],
      validate: [(v) => v.length > 0, "An order needs at least one item"],
    },
    totalAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },

    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: "PENDING" },
    paymentMode: { type: String, enum: ["razorpay", "mock"], default: "razorpay" },
    razorpayOrderId: { type: String, default: "", index: true },
    razorpayPaymentId: { type: String, default: "" },
    razorpaySignature: { type: String, default: "" },
    paidAt: { type: Date },

    // Set once when stock is deducted, so it can never happen twice.
    inventoryDeducted: { type: Boolean, default: false },
    inventoryDeductedAt: { type: Date },

    orderStatus: { type: String, enum: ORDER_STATUSES, default: "Order Received" },
    statusHistory: { type: [statusHistorySchema], default: [] },
  },
  { timestamps: true }
);

orderSchema.statics.PAYMENT_STATUSES = PAYMENT_STATUSES;
orderSchema.statics.ORDER_STATUSES = ORDER_STATUSES;

module.exports = mongoose.models.Order || mongoose.model("Order", orderSchema);
