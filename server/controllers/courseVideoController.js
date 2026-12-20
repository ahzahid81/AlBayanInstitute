const mongoose = require("mongoose");
const Course = require("../models/Course");
const CourseVideo = require("../models/CourseVideo");
const { youtubeId } = require("../utils/youtube");
const { wrap, fail } = require("../utils/http");
const { lessonQuizzesFor } = require("./quizController");

const readBody = (body = {}, partial = false) => {
  const data = {};
  const has = (k) => body[k] !== undefined;
  if (!partial || has("title")) {
    const title = String(body.title ?? "").trim();
    if (!title) return { error: "Give the video a title" };
    data.title = title.slice(0, 200);
  }
  if (!partial || has("url")) {
    const id = youtubeId(body.url);
    if (!id) return { error: "Paste a YouTube video link (for example https://youtu.be/...)" };
    data.url = String(body.url).trim();
    data.youtubeId = id;
  }
  if (has("description")) data.description = String(body.description).trim().slice(0, 2000);
  if (has("isPublished")) data.isPublished = body.isPublished === true || body.isPublished === "true";
  if (has("order") && String(body.order).trim() !== "") {
    const n = Number(body.order);
    if (!Number.isFinite(n)) return { error: "Enter a valid order" };
    data.order = n;
  }
  return { data };
};

// ADMIN: all videos of one course, hidden ones too. ?course=<id>
const listCourseVideos = wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.query.course)) return fail(res, 400, "Choose a course");
  const videos = await CourseVideo.find({ course: req.query.course }).sort({ order: 1, createdAt: 1 }).lean();
  res.json(videos);
});

const createCourseVideo = wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.body.course)) return fail(res, 400, "Choose a course");
  const course = await Course.findById(req.body.course).select("_id").lean();
  if (!course) return fail(res, 404, "Course not found");
  const { data, error } = readBody(req.body);
  if (error) return fail(res, 400, error);
  if (data.order === undefined) {
    const last = await CourseVideo.findOne({ course: course._id }).sort({ order: -1 }).select("order").lean();
    data.order = last ? last.order + 1 : 1;
  }
  const video = await CourseVideo.create({ ...data, course: course._id, createdBy: req.user?._id || null });
  res.status(201).json({ success: true, video });
});

const updateCourseVideo = wrap(async (req, res) => {
  const video = await CourseVideo.findById(req.params.id);
  if (!video) return fail(res, 404, "Video not found");
  const { data, error } = readBody(req.body, true);
  if (error) return fail(res, 400, error);
  Object.assign(video, data);
  await video.save();
  res.json({ success: true, video });
});

const deleteCourseVideo = wrap(async (req, res) => {
  const video = await CourseVideo.findByIdAndDelete(req.params.id);
  if (!video) return fail(res, 404, "Video not found");
  res.json({ success: true, message: "Video deleted" });
});

// STUDENT PORTAL: published videos of active courses, grouped by course.
// Any signed-in student can watch; protectStudent already turns away
// accounts that are waiting for approval or were not approved. ?course=<id>
const getStudentVideos = wrap(async (req, res) => {
  const filter = { isPublished: true };
  if (req.query.course) {
    if (!mongoose.isValidObjectId(req.query.course)) return res.json({ success: true, courses: [] });
    filter.course = req.query.course;
  }
  const videos = await CourseVideo.find(filter).select("course title description youtubeId order createdAt").sort({ order: 1, createdAt: 1 }).lean();
  const courseIds = [...new Set(videos.map((v) => v.course.toString()))];
  const courses = await Course.find({ _id: { $in: courseIds }, status: { $ne: "Archived" } }).select("name nameBn thumbnail order").sort({ order: 1, createdAt: -1 }).lean();
  // A video may have a lesson quiz, shown under it.
  const quizzes = await lessonQuizzesFor(req.student, videos.map((v) => v._id));
  res.json({
    success: true,
    courses: courses.map((c) => ({
      ...c,
      videos: videos.filter((v) => v.course.toString() === c._id.toString()).map((v) => ({ ...v, quiz: quizzes[String(v._id)] || null })),
    })),
  });
});

module.exports = { listCourseVideos, createCourseVideo, updateCourseVideo, deleteCourseVideo, getStudentVideos };
