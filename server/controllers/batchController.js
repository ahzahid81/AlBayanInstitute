const Batch = require("../models/Batch");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const { fail, wrap, pick } = require("../utils/http");

const FIELDS = ["course", "name", "code", "startDate", "endDate", "days", "startTime", "endTime", "mode", "venue", "capacity", "teachers", "status", "admissionOpen", "remarks"];

const clean = (body) => {
  const data = pick(body, FIELDS);
  ["startDate", "endDate"].forEach((k) => { if (data[k] === "") data[k] = null; });
  if (typeof data.days === "string") data.days = data.days.split(",").map((d) => d.trim()).filter(Boolean);
  if (typeof data.teachers === "string") data.teachers = data.teachers.split(",").filter(Boolean);
  if (data.capacity !== undefined) data.capacity = Number(data.capacity) || 0;
  if (typeof data.admissionOpen === "string") data.admissionOpen = data.admissionOpen === "true";
  return data;
};

// Batches with their course and live enrollment counts.
const withCounts = async (batches) => {
  const ids = batches.map((b) => b._id);
  const counts = await Enrollment.aggregate([
    { $match: { batch: { $in: ids } } },
    { $group: { _id: { batch: "$batch", status: "$status" }, n: { $sum: 1 } } },
  ]);
  const map = {};
  counts.forEach((c) => {
    const k = c._id.batch.toString();
    map[k] = map[k] || { active: 0, total: 0 };
    map[k].total += c.n;
    if (c._id.status === "Active") map[k].active += c.n;
  });
  return batches.map((b) => ({ ...b, enrolled: map[b._id.toString()]?.active || 0, enrolledTotal: map[b._id.toString()]?.total || 0 }));
};

const getBatches = wrap(async (req, res) => {
  const filter = {};
  if (req.query.course) filter.course = req.query.course;
  if (req.query.status) filter.status = { $in: String(req.query.status).split(",") };
  if (req.query.teacher) filter.teachers = req.query.teacher;
  // A teacher only sees their own batches.
  if (req.user && req.user.role === "teacher" && req.query.all !== "1") filter.teachers = req.user._id;
  const batches = await Batch.find(filter)
    .populate("course", "name nameBn code category")
    .populate("teachers", "name")
    .sort({ startDate: -1, createdAt: -1 })
    .lean();
  res.json(await withCounts(batches));
});

const getBatch = wrap(async (req, res) => {
  const batch = await Batch.findById(req.params.id).populate("course").populate("teachers", "name email").lean();
  if (!batch) return fail(res, 404, "Batch not found.");
  const [withCount] = await withCounts([batch]);
  const roster = await Enrollment.find({ batch: batch._id })
    .populate("student", "studentId name nameBn mobile photo gender status")
    .sort({ status: 1, roll: 1 })
    .lean();
  roster.sort((a, b) => (Number(a.roll) || 0) - (Number(b.roll) || 0));
  res.json({ ...withCount, roster });
});

const createBatch = wrap(async (req, res) => {
  const data = clean(req.body);
  if (!data.course) return fail(res, 400, "Please choose a course.");
  if (!data.name) return fail(res, 400, "Batch name is required.");
  const course = await Course.findById(data.course);
  if (!course) return fail(res, 404, "Course not found.");
  if (!data.code) {
    const n = (await Batch.countDocuments({ course: course._id })) + 1;
    const prefix = course.code || course.name.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "BAT";
    data.code = `${prefix}-${String(new Date(data.startDate || Date.now()).getFullYear()).slice(-2)}-${String(n).padStart(2, "0")}`;
  }
  const batch = await Batch.create(data);
  res.status(201).json({ success: true, message: "Batch created.", batch });
});

const updateBatch = wrap(async (req, res) => {
  const data = clean(req.body);
  const batch = await Batch.findByIdAndUpdate(req.params.id, data, { returnDocument: "after", runValidators: true });
  if (!batch) return fail(res, 404, "Batch not found.");
  res.json({ success: true, message: "Batch updated.", batch });
});

const deleteBatch = wrap(async (req, res) => {
  const n = await Enrollment.countDocuments({ batch: req.params.id });
  if (n > 0) return fail(res, 400, `This batch has ${n} enrollment(s). Mark it Completed or Cancelled instead.`);
  const batch = await Batch.findByIdAndDelete(req.params.id);
  if (!batch) return fail(res, 404, "Batch not found.");
  res.json({ success: true, message: "Batch deleted." });
});

// Public: batches open for admission (for the website's Apply form).
const getOpenBatches = wrap(async (req, res) => {
  const filter = { admissionOpen: true, status: { $in: ["Upcoming", "Running"] } };
  if (req.query.course) filter.course = req.query.course;
  const batches = await Batch.find(filter)
    .select("course name code startDate endDate days startTime endTime mode capacity status")
    .populate("course", "name nameBn isPublic status")
    .sort({ startDate: 1 })
    .lean();
  const visible = batches.filter((b) => b.course && b.course.isPublic !== false && b.course.status !== "Archived");
  const counted = await withCounts(visible);
  res.json(counted.map((b) => ({ ...b, seatsLeft: b.capacity > 0 ? Math.max(0, b.capacity - b.enrolled) : null, enrolled: undefined, enrolledTotal: undefined })));
});

module.exports = { getBatches, getBatch, createBatch, updateBatch, deleteBatch, getOpenBatches };
