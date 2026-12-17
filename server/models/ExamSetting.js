const mongoose = require("mongoose");

// An exam of one course, for all its batches or only some of them.
const requiredFeeSchema = new mongoose.Schema(
  {
    feeCategory: { type: mongoose.Schema.Types.ObjectId, ref: "FeeCategory", required: true },
    // For monthly fees: every month up to and including this one must be paid.
    // null = every month up to the exam's start date.
    monthUpTo: { type: Number, min: 1, max: 12, default: null },
    year: { type: Number, default: null },
  },
  { _id: false }
);

const examSettingSchema = new mongoose.Schema(
  {
    examName: { type: String, required: true, trim: true },
    examCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    // Empty = every batch of the course.
    batches: [{ type: mongoose.Schema.Types.ObjectId, ref: "Batch" }],
    academicSession: { type: String, default: "" },
    startDate: Date,
    endDate: Date,
    attendanceDays: { type: Number, default: 1, min: 1, max: 30 },
    admitCardFee: { type: Number, default: 0 },
    resultPublishDate: Date,
    requiredFees: [requiredFeeSchema],
    isActive: { type: Boolean, default: true },
    remarks: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ExamSetting", examSettingSchema);
