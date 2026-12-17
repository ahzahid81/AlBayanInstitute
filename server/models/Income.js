const mongoose = require("mongoose");

// Institute income that is not a student fee (donations, book sales,
// events...). Lands in the same accounts as fee payments. Course/batch
// are optional tags for the course-wise breakdown.
const incomeSchema = new mongoose.Schema(
  {
    account: { type: String, required: true, index: true },
    category: { type: String, default: "Other" },
    description: { type: String, default: "" },
    amount: { type: Number, required: true, default: 0 },
    date: { type: Date, default: Date.now, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", default: null },
    receivedFrom: { type: String, default: "" },
    voucherNo: { type: String, default: "" },
    academicSession: { type: String, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Income", incomeSchema);
