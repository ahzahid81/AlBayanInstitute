const mongoose = require("mongoose");

// What a student has already seen in the portal notification bell.
// Notifications themselves are built from the class log, videos, quizzes
// and enrollments, so only the read marks are stored here.
const notificationStateSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, unique: true },
    // Everything older than this counts as read ("Mark all read").
    seenAt: { type: Date, default: null },
    // Single notifications opened after seenAt.
    readKeys: { type: [String], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("NotificationState", notificationStateSchema);
