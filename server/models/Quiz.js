const mongoose = require("mongoose");

// One multiple-choice question. `correct` is the index of the right option;
// it is never sent to students.
const questionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    textBn: { type: String, default: "", trim: true },
    options: { type: [String], default: [] },
    correct: { type: Number, required: true, min: 0 },
    marks: { type: Number, default: 1, min: 0 },
  },
  { _id: true }
);

// An online quiz on the website. Only signed-in students with an approved
// account can take it. A student who scores at least `passMark` gets a certificate.
const quizSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null, index: true },
    // A lesson quiz: shown to enrolled students under this course video (no certificate).
    video: { type: mongoose.Schema.Types.ObjectId, ref: "CourseVideo", default: null, index: true },
    title: { type: String, required: true, trim: true },
    titleBn: { type: String, default: "", trim: true },
    description: { type: String, default: "", trim: true },
    passMark: { type: Number, default: 25, min: 0 },
    timeLimit: { type: Number, default: 0, min: 0 }, // minutes; 0 = no limit
    // How many questions each student gets, drawn at random from the bank. 0 = all.
    questionsPerAttempt: { type: Number, default: 0, min: 0 },
    allowRetake: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: false },
    // A published quiz can be taken only between these times. Empty = no fixed time.
    opensAt: { type: Date, default: null },
    closesAt: { type: Date, default: null },
    questions: { type: [questionSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
    // A ready-made quiz (data/quizBank.js) that updates itself when its bank changes.
    template: { type: String, default: null },
    templateHash: { type: String, default: "" },
  },
  { timestamps: true }
);

quizSchema.virtual("totalMarks").get(function totalMarks() {
  return (this.questions || []).reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
});

module.exports = mongoose.model("Quiz", quizSchema);
