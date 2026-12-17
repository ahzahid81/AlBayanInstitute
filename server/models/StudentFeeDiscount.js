const mongoose = require("mongoose");

// A discount on one due fee instance of one enrollment
// (a given month of a monthly fee, or a one-time fee).
const studentFeeDiscountSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    studentId: { type: String, required: true, index: true },
    enrollment: { type: mongoose.Schema.Types.ObjectId, ref: "Enrollment", required: true, index: true },
    feeCategory: { type: mongoose.Schema.Types.ObjectId, ref: "FeeCategory", required: true },
    feeName: { type: String, required: true },
    applicableType: { type: String, enum: ["Month", "One Time"], required: true },
    month: { type: Number, default: null },
    year: { type: Number, default: null },
    discountAmount: { type: Number, required: true, min: 0 },
    reason: { type: String, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
    modifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
  },
  { timestamps: true }
);

studentFeeDiscountSchema.index(
  { enrollment: 1, feeCategory: 1, applicableType: 1, month: 1, year: 1 },
  { unique: true }
);

module.exports = mongoose.model("StudentFeeDiscount", studentFeeDiscountSchema);
