const Course = require("../models/Course");
const Batch = require("../models/Batch");
const Enrollment = require("../models/Enrollment");
const CourseVideo = require("../models/CourseVideo");
const { wrap, fail } = require("../utils/http");
const { removeStoredUrls } = require("../utils/imageStore");

const imagePath = (filename) => `/uploads/courses/${filename}`;

// Validate + normalise the body. With partial=true only the fields sent are checked.
const readCourseBody = (body = {}, partial = false) => {
  const data = {};
  const has = (key) => body[key] !== undefined;

  if (!partial || has("name")) {
    const name = String(body.name ?? "").trim();
    if (!name) return { error: "Course name is required" };
    data.name = name;
  }
  ["nameBn", "code", "description", "instructor", "duration"].forEach((k) => {
    if (has(k)) data[k] = String(body[k]).trim();
  });
  const enums = { category: Course.CATEGORIES, status: Course.STATUSES, courseType: Course.COURSE_TYPES, feeType: Course.FEE_TYPES };
  for (const [k, list] of Object.entries(enums)) {
    if (has(k) && body[k] !== "") {
      if (!list.includes(body[k])) return { error: `Choose a valid ${k}` };
      data[k] = body[k];
    }
  }
  for (const k of ["feeAmount", "durationMonths", "order"]) {
    if (has(k) && String(body[k]).trim() !== "") {
      const n = Number(body[k]);
      if (!Number.isFinite(n) || n < 0) return { error: `Enter a valid ${k}` };
      data[k] = n;
    }
  }
  if (has("isPublic")) data.isPublic = body.isPublic === true || body.isPublic === "true";
  if (has("subjects")) {
    const list = Array.isArray(body.subjects) ? body.subjects : String(body.subjects).split(/[,\n]/);
    data.subjects = list.map((x) => String(x).trim()).filter(Boolean);
  }
  return { data };
};

const createCourse = wrap(async (req, res) => {
  const { data, error } = readCourseBody(req.body);
  if (error) return fail(res, 400, error);
  if (req.file) data.thumbnail = imagePath(req.file.filename);
  const course = await Course.create(data);
  res.status(201).json({ success: true, course });
});

// Public list hides hidden / archived courses unless ?all=1 (admin screens).
// ?withBatches=1 adds the open batches (website) or all batches (admin).
const getCourses = wrap(async (req, res) => {
  const all = req.query.all === "1";
  const filter = all ? {} : { isPublic: { $ne: false }, status: { $ne: "Archived" } };
  const limit = parseInt(req.query.limit, 10);
  let query = Course.find(filter).sort({ order: 1, createdAt: -1 });
  if (!Number.isNaN(limit) && limit > 0) query = query.limit(limit);
  let courses = await query.lean();

  if (req.query.withBatches === "1" || all) {
    const ids = courses.map((c) => c._id);
    const bFilter = { course: { $in: ids } };
    if (!all) Object.assign(bFilter, { admissionOpen: true, status: { $in: ["Upcoming", "Running"] } });
    const batches = await Batch.find(bFilter).select("course name code startDate days startTime endTime mode capacity status admissionOpen").sort({ startDate: 1 }).lean();
    const counts = all
      ? await Enrollment.aggregate([{ $match: { course: { $in: ids }, status: "Active" } }, { $group: { _id: "$course", n: { $sum: 1 } } }])
      : [];
    const countMap = Object.fromEntries(counts.map((c) => [c._id.toString(), c.n]));
    courses = courses.map((c) => ({
      ...c,
      batches: batches.filter((b) => b.course.toString() === c._id.toString()),
      ...(all ? { activeStudents: countMap[c._id.toString()] || 0 } : {}),
    }));
  }
  // How many student videos each course has (the card links to them).
  const videoCounts = await CourseVideo.aggregate([
    { $match: { course: { $in: courses.map((c) => c._id) }, isPublished: true } },
    { $group: { _id: "$course", n: { $sum: 1 } } },
  ]);
  const videoMap = Object.fromEntries(videoCounts.map((v) => [v._id.toString(), v.n]));
  courses = courses.map((c) => ({ ...c, videoCount: videoMap[c._id.toString()] || 0 }));
  res.status(200).json(courses);
});

const getCourse = wrap(async (req, res) => {
  const course = await Course.findById(req.params.id).lean();
  if (!course) return fail(res, 404, "Course not found");
  const batches = await Batch.find({ course: course._id }).sort({ startDate: -1 }).lean();
  res.status(200).json({ ...course, batches });
});

const updateCourse = wrap(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return fail(res, 404, "Course not found");
  const { data, error } = readCourseBody(req.body, true);
  if (error) return fail(res, 400, error);
  Object.assign(course, data);
  const oldThumbnail = course.thumbnail;
  if (req.file) course.thumbnail = imagePath(req.file.filename);
  else if (req.body.removeThumbnail === "true") course.thumbnail = "";
  await course.save();
  if (course.thumbnail !== oldThumbnail) await removeStoredUrls(oldThumbnail);
  res.status(200).json({ success: true, course });
});

const deleteCourse = wrap(async (req, res) => {
  const batches = await Batch.countDocuments({ course: req.params.id });
  if (batches > 0) return fail(res, 400, "This course has batches. Archive it instead of deleting.");
  const course = await Course.findByIdAndDelete(req.params.id);
  if (!course) return fail(res, 404, "Course not found");
  await CourseVideo.deleteMany({ course: course._id });
  await removeStoredUrls(course.thumbnail);
  res.status(200).json({ success: true, message: "Course deleted" });
});

module.exports = { createCourse, getCourses, getCourse, updateCourse, deleteCourse };
