const mongoose = require("mongoose");

// The amount of a fee for one course (optionally one batch of it).
// Lookup order when charging a student: student assignment ->
// batch setting -> course setting -> fee's default amount.
const courseFeeSettingSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", default: null },
    feeCategory: { type: mongoose.Schema.Types.ObjectId, ref: "FeeCategory", required: true },
    amount: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true },
    remarks: { type: String, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
  },
  { timestamps: true }
);

courseFeeSettingSchema.index({ course: 1, batch: 1, feeCategory: 1 }, { unique: true });

module.exports = mongoose.model("CourseFeeSetting", courseFeeSettingSchema);
