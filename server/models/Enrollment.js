const mongoose = require("mongoose");

// A student's place in one batch of one course. A student can hold
// several enrollments at once (different courses) and over time.
const STATUSES = ["Active", "Completed", "Dropped", "Suspended"];

const enrollmentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    studentId: { type: String, required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true, index: true },
    roll: { type: String, default: "" },
    enrollDate: { type: Date, default: Date.now },
    status: { type: String, enum: STATUSES, default: "Active" },
    completedAt: { type: Date, default: null },
    certificateIssued: { type: Boolean, default: false },
    remarks: { type: String, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
  },
  { timestamps: true }
);

enrollmentSchema.index({ student: 1, batch: 1 }, { unique: true });

const Enrollment = mongoose.model("Enrollment", enrollmentSchema);
Enrollment.STATUSES = STATUSES;
module.exports = Enrollment;
