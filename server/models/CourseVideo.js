const mongoose = require("mongoose");

// A lesson video of a course (a YouTube link). Only signed-in students
// whose account is approved can see these (student portal).
const courseVideoSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    url: { type: String, required: true, trim: true },
    youtubeId: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
  },
  { timestamps: true }
);

courseVideoSchema.index({ course: 1, order: 1 });

module.exports = mongoose.model("CourseVideo", courseVideoSchema);
