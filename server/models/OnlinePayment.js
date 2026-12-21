const mongoose = require("mongoose");

// A fee payment a student made by bKash or Nagad (Send Money / Payment) and
// reported from the portal with the TrxID. It is not money in the books until
// an admin checks the TrxID and approves it; approving records a normal
// Payment (receipt, ledger) through the same code as Collect Payment.
const itemSchema = new mongoose.Schema(
  {
    enrollment: { type: mongoose.Schema.Types.ObjectId, ref: "Enrollment", required: true },
    feeCategory: { type: mongoose.Schema.Types.ObjectId, ref: "FeeCategory", required: true },
    feeName: String,
    courseName: String,
    batchName: String,
    applicableType: { type: String, enum: ["Month", "One Time"], default: "One Time" },
    month: Number,
    year: Number,
    label: String,
    dueAmount: { type: Number, default: 0 },
  },
  { _id: false }
);

const onlinePaymentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    studentId: String,
    studentName: String,
    method: { type: String, enum: ["bKash", "Nagad"], required: true },
    senderNumber: { type: String, required: true, trim: true },
    transactionId: { type: String, required: true, trim: true, uppercase: true },
    amount: { type: Number, required: true, min: 1 },
    items: [itemSchema],
    note: { type: String, default: "", trim: true },
    status: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending", index: true },
    rejectReason: { type: String, default: "" },
    payment: { type: mongoose.Schema.Types.ObjectId, ref: "Payment" },
    receiptNo: String,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher" },
    reviewedAt: Date,
  },
  { timestamps: true }
);

// One report per TrxID per method, so the same transfer can't be used twice.
onlinePaymentSchema.index({ method: 1, transactionId: 1 }, { unique: true });

module.exports = mongoose.model("OnlinePayment", onlinePaymentSchema);
