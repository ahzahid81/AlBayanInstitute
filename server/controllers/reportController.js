const Report = require("../models/Report");
const Batch = require("../models/Batch");
const Course = require("../models/Course");
const { holidayLookup } = require("../utils/holidays");
const { fail, wrap } = require("../utils/http");

// Class log: per batch per day, one entry per subject with classwork + homework.
const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

const createEntry = wrap(async (req, res) => {
  const { batch: batchId, date, subject, takenBy, classWork, homeWork } = req.body;
  if (!batchId || !date || !subject) return fail(res, 400, "Batch, date and subject are required.");
  const batch = await Batch.findById(batchId).lean();
  if (!batch) return fail(res, 404, "Batch not found.");
  if (req.user.role === "teacher" && !batch.teachers.some((t) => t.toString() === req.user._id.toString())) {
    return fail(res, 403, "You are not assigned to this batch.");
  }
  let report = await Report.findOne({ batch: batchId, date });
  if (!report) report = new Report({ batch: batchId, course: batch.course, date, entries: [] });
  if (report.entries.some((e) => e.subject === subject)) return fail(res, 400, "This subject is already logged for this day.");
  report.entries.push({ subject, teacherId: req.user._id, takenBy: takenBy || null, classWork, homeWork });
  await report.save();
  res.status(201).json({ success: true, message: "Class log saved.", report });
});

const getBatchReport = wrap(async (req, res) => {
  const { batch, date } = req.query;
  const report = await Report.findOne({ batch, date }).populate("entries.teacherId", "name").populate("entries.takenBy", "name").populate("batch", "name code").lean();
  if (!report) return fail(res, 404, "No class log for this day.");
  res.json(report);
});

const getAllReports = wrap(async (req, res) => {
  const filter = {};
  if (req.query.batch) filter.batch = req.query.batch;
  if (req.query.course) filter.course = req.query.course;
  if (req.query.from || req.query.to) {
    filter.date = {};
    if (req.query.from) filter.date.$gte = req.query.from;
    if (req.query.to) filter.date.$lte = req.query.to;
  }
  if (req.user.role === "teacher") {
    const mine = await Batch.find({ teachers: req.user._id }).distinct("_id");
    filter.batch = filter.batch ? filter.batch : { $in: mine };
  }
  const reports = await Report.find(filter)
    .populate("batch", "name code")
    .populate("course", "name")
    .populate("entries.teacherId", "name")
    .populate("entries.takenBy", "name")
    .sort({ date: -1 })
    .limit(Number(req.query.limit) || 300)
    .lean();
  res.json(reports);
});

// Running batches that have class today but no log yet (for the teacher's own batches,
// or all batches for admin).
const getPendingSummary = wrap(async (req, res) => {
  const date = req.query.date || todayStr();
  const weekday = WEEKDAY[new Date(date).getDay()];
  const filter = { status: "Running" };
  if (req.user.role === "teacher") filter.teachers = req.user._id;
  const batches = await Batch.find(filter).populate("course", "name subjects").populate("teachers", "name").lean();
  const holidayOf = await holidayLookup(String(date).slice(0, 10));
  const scheduled = batches.filter((b) => (!b.days?.length || b.days.includes(weekday)) && !holidayOf(b._id));
  const reports = await Report.find({ batch: { $in: scheduled.map((b) => b._id) }, date }).lean();
  const done = Object.fromEntries(reports.map((r) => [r.batch.toString(), r.entries.map((e) => e.subject)]));
  const pending = scheduled
    .map((b) => {
      const subjects = b.course?.subjects?.length ? b.course.subjects : [b.course?.name || "Class"];
      const logged = done[b._id.toString()] || [];
      return { batch: { _id: b._id, name: b.name, code: b.code, course: b.course?.name, teachers: b.teachers.map((t) => t.name) }, subjects, logged, missing: subjects.filter((s) => !logged.includes(s)) };
    })
    .filter((p) => p.missing.length);
  res.json({ success: true, date, pending, count: pending.reduce((s, p) => s + p.missing.length, 0) });
});

const updateEntry = wrap(async (req, res) => {
  const report = await Report.findById(req.params.reportId);
  if (!report) return fail(res, 404, "Class log not found.");
  const entry = report.entries.id(req.params.entryId);
  if (!entry) return fail(res, 404, "Entry not found.");
  if (req.user.role === "teacher" && entry.teacherId?.toString() !== req.user._id.toString()) return fail(res, 403, "You can only edit your own entries.");
  ["subject", "classWork", "homeWork", "takenBy"].forEach((k) => { if (req.body[k] !== undefined) entry[k] = k === "takenBy" ? req.body[k] || null : req.body[k]; });
  await report.save();
  res.json({ success: true, report });
});

const deleteEntry = wrap(async (req, res) => {
  const report = await Report.findById(req.params.reportId);
  if (!report) return fail(res, 404, "Class log not found.");
  const entry = report.entries.id(req.params.entryId);
  if (!entry) return fail(res, 404, "Entry not found.");
  if (req.user.role === "teacher" && entry.teacherId?.toString() !== req.user._id.toString()) return fail(res, 403, "You can only delete your own entries.");
  entry.deleteOne();
  if (report.entries.length === 0) await report.deleteOne();
  else await report.save();
  res.json({ success: true });
});

module.exports = { createEntry, getBatchReport, getAllReports, getPendingSummary, updateEntry, deleteEntry };
