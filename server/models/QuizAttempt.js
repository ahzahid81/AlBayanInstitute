const mongoose = require("mongoose");

// One student's go at a quiz. Started when they press Start, graded on submit.
// A passed attempt carries a certificate number (verifiable on the website).
const quizAttemptSchema = new mongoose.Schema(
  {
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz", required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    // Cancelled: the admin gave the student another try, so this one no longer counts.
    status: { type: String, enum: ["InProgress", "Submitted", "Cancelled"], default: "InProgress" },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
    cancelledAt: { type: Date, default: null },
    // Another try given after the quiz closed: this student's own time for it.
    retryOpensAt: { type: Date, default: null },
    retryClosesAt: { type: Date, default: null },
    // The student left the quiz (another tab or app), so it was cancelled: no points.
    leftAt: { type: Date, default: null },
    closesAt: { type: Date, default: null }, // the quiz's closing time when this attempt started
    questionIds: { type: [mongoose.Schema.Types.ObjectId], default: [] }, // the questions this student got, in order
    answers: { type: [Number], default: [] }, // chosen option per question, -1 = skipped
    score: { type: Number, default: 0 },
    totalMarks: { type: Number, default: 0 },
    passMark: { type: Number, default: 0 },
    passed: { type: Boolean, default: false },
    // Names and title as they were on the day, so the certificate never changes.
    quizTitle: { type: String, default: "" },
    quizTitleBn: { type: String, default: "" },
    courseName: { type: String, default: "" },
    courseNameBn: { type: String, default: "" },
    studentName: { type: String, default: "" },
    studentNameBn: { type: String, default: "" },
    studentCode: { type: String, default: "" },
    certificateNo: { type: String, default: undefined },
    startedAt: { type: Date, default: Date.now },
    submittedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

quizAttemptSchema.index({ quiz: 1, student: 1, status: 1 });
quizAttemptSchema.index({ certificateNo: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("QuizAttempt", quizAttemptSchema);
