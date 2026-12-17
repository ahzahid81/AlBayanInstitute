const mongoose = require("mongoose");

// A per-student fee for one enrollment: either a Specific fee switched on
// for this student, or a custom amount for a One Time / Monthly fee.
const studentFeeAssignmentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    studentId: { type: String, required: true, index: true },
    enrollment: { type: mongoose.Schema.Types.ObjectId, ref: "Enrollment", required: true, index: true },
    feeCategory: { type: mongoose.Schema.Types.ObjectId, ref: "FeeCategory", required: true },
    amount: { type: Number, default: 0, min: 0 },
    // Only used by Specific fees: is it charged once or every month?
    frequency: { type: String, enum: ["One Time", "Monthly"], default: "One Time" },
    isActive: { type: Boolean, default: true },
    reason: { type: String, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
    modifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
  },
  { timestamps: true }
);

studentFeeAssignmentSchema.index({ enrollment: 1, feeCategory: 1 }, { unique: true });

module.exports = mongoose.model("StudentFeeAssignment", studentFeeAssignmentSchema);
