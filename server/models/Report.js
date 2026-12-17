const mongoose = require("mongoose");

// Daily class log of a batch: what each teacher covered and the homework.
const entrySchema = new mongoose.Schema({
  subject: String,
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher" },
  takenBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
  classWork: String,
  homeWork: String,
});

const reportSchema = new mongoose.Schema(
  {
    batch: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null },
    date: String,
    entries: [entrySchema],
  },
  { timestamps: true }
);

reportSchema.index({ batch: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("Report", reportSchema);
