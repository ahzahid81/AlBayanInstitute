const mongoose = require("mongoose");

// Daily attendance of one student in one batch.
const attendanceSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    studentId: { type: String, required: true },
    enrollment: { type: mongoose.Schema.Types.ObjectId, ref: "Enrollment", required: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    date: { type: Date, required: true },
    status: { type: String, enum: ["Present", "Absent", "Late", "Leave"], default: "Present" },
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher" },
    remarks: { type: String, default: "" },
    // When the office last opened the WhatsApp message about this absence.
    messagedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

attendanceSchema.index({ student: 1, batch: 1, date: 1 }, { unique: true });
attendanceSchema.index({ batch: 1, date: 1 });
attendanceSchema.index({ course: 1, date: 1 });

module.exports = mongoose.model("Attendance", attendanceSchema);
