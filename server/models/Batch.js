const mongoose = require("mongoose");

// A batch is one running group of a course: its own dates, schedule,
// teachers and seats. Attendance, exams and the class log belong to a batch.
const STATUSES = ["Upcoming", "Running", "Completed", "Cancelled"];
const MODES = ["Offline", "Online", "Hybrid"];
const DAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

const batchSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    days: [{ type: String, enum: DAYS }],
    startTime: { type: String, default: "" },
    endTime: { type: String, default: "" },
    mode: { type: String, enum: MODES, default: "Offline" },
    venue: { type: String, default: "" },
    capacity: { type: Number, default: 0, min: 0 },
    teachers: [{ type: mongoose.Schema.Types.ObjectId, ref: "Teacher" }],
    status: { type: String, enum: STATUSES, default: "Upcoming" },
    admissionOpen: { type: Boolean, default: true },
    remarks: { type: String, default: "" },
  },
  { timestamps: true }
);

const Batch = mongoose.model("Batch", batchSchema);
Batch.STATUSES = STATUSES;
Batch.MODES = MODES;
Batch.DAYS = DAYS;
module.exports = Batch;
