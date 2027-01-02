const mongoose = require("mongoose");

// A book order placed on the public /order page. Prepaid by bKash or bank;
// when admin verifies the payment, an Income entry ("Book Sales") is
// created in the institute ledger (see orderController).
const STATUSES = ["New", "Confirmed", "Packed", "Shipped", "Delivered", "Cancelled", "Returned"];
const PAYMENT_STATUSES = ["Unverified", "Verified", "Refunded"];

const orderItemSchema = new mongoose.Schema(
  {
    code: { type: String, required: true },
    title: { type: String, required: true },
    qty: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    fullPrice: { type: Number, default: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNo: { type: String, required: true, unique: true, trim: true },
    lang: { type: String, default: "bn" },
    customerType: { type: String, default: "" },
    institution: { type: String, default: "" },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true },
    deliveryMethod: { type: String, default: "" },
    items: [orderItemSchema],
    copies: { type: Number, default: 0 },
    discountPercent: { type: Number, default: 0 },
    fullTotal: { type: Number, default: 0 },
    booksTotal: { type: Number, default: 0 },
    // Given by an admin on top of the 20% / 30% price: what was typed
    // (percent or taka), and what it comes to in taka. booksTotal is before it.
    extraDiscountType: { type: String, enum: ["", "percent", "amount"], default: "" },
    extraDiscountValue: { type: Number, default: 0, min: 0 },
    extraDiscount: { type: Number, default: 0, min: 0 },
    extraDiscountNote: { type: String, default: "" },
    deliveryFee: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    paymentMethod: { type: String, default: "" },
    payer: { type: String, default: "" },
    transactionId: { type: String, default: "" },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: "Unverified" },
    paidAccount: { type: String, default: "" },
    income: { type: mongoose.Schema.Types.ObjectId, ref: "Income", default: null },
    note: { type: String, default: "" },
    status: { type: String, enum: STATUSES, default: "New", index: true },
    courier: { type: String, default: "" },
    trackingNo: { type: String, default: "" },
    codAmount: { type: Number, default: 0 },
    weightKg: { type: Number, default: 0 },
    shippedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    adminNote: { type: String, default: "" },
    source: { type: String, default: "website" },
    history: [
      {
        status: String,
        note: String,
        at: { type: Date, default: Date.now },
        by: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
        _id: false,
      },
    ],
  },
  { timestamps: true }
);

const Order = mongoose.model("Order", orderSchema);
Order.STATUSES = STATUSES;
Order.PAYMENT_STATUSES = PAYMENT_STATUSES;
module.exports = Order;
