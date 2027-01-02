const Attendance = require("../models/Attendance");
const ExamResult = require("../models/ExamResult");
const Payment = require("../models/Payment");
const Enrollment = require("../models/Enrollment");
const Report = require("../models/Report");
const { computeDues, isFallenDue } = require("../services/feeEngine");
const { normalizeAbsent } = require("./examResultController");
const { holidaysFor } = require("../utils/holidays");
const { ymd } = require("../utils/dayRange");
const { wrap } = require("../utils/http");

// The signed-in student is req.student (studentAuthMiddleware).

const myEnrollments = (student) =>
  Enrollment.find({ student: student._id })
    .populate("course", "name nameBn code thumbnail")
    .populate({ path: "batch", select: "name code startDate endDate days startTime endTime mode venue status teachers", populate: { path: "teachers", select: "name" } })
    .sort({ enrollDate: -1 })
    .lean();

const getDashboard = wrap(async (req, res) => {
  const s = req.student;
  const [enrollments, att, results, dues, payments] = await Promise.all([
    myEnrollments(s),
    Attendance.find({ student: s._id }).select("status batch").lean(),
    ExamResult.find({ student: s._id, resultPublished: true }).populate("exam", "examName").sort({ createdAt: -1 }).limit(3).lean(),
    computeDues([s._id]),
    Payment.find({ student: s._id, isVoided: false }).sort({ receiveDate: -1 }).limit(5).lean(),
  ]);
  const activeBatches = enrollments.filter((e) => e.status === "Active" && e.batch).map((e) => e.batch._id);
  const holidays = activeBatches.length ? await holidaysFor(activeBatches, ymd(new Date())) : [];
  const perBatch = {};
  att.forEach((a) => {
    const k = a.batch.toString();
    perBatch[k] = perBatch[k] || { total: 0, present: 0 };
    perBatch[k].total += 1;
    if (a.status === "Present" || a.status === "Late") perBatch[k].present += 1;
  });
  const outstanding = dues.dueItems.filter((d) => isFallenDue(d)).reduce((sum, d) => sum + d.dueAmount, 0);
  res.json({
    success: true,
    student: { _id: s._id, studentId: s.studentId, name: s.name, nameBn: s.nameBn, photo: s.photo, mobile: s.mobile, email: s.email, gender: s.gender, admissionDate: s.admissionDate },
    enrollments: enrollments.map((e) => {
      const a = perBatch[e.batch?._id?.toString()] || { total: 0, present: 0 };
      return { ...e, attendance: { ...a, percentage: a.total ? Number(((a.present / a.total) * 100).toFixed(1)) : 0 } };
    }),
    recentResults: results.map(normalizeAbsent),
    fees: { outstanding, totalDue: dues.dueItems.reduce((sum, d) => sum + d.dueAmount, 0) },
    recentPayments: payments,
    // Only when it is on now or starts within two weeks.
    nextHoliday: holidays.find((h) => h.from <= ymd(Date.now() + 14 * 864e5)) || null,
  });
});

const getAttendance = wrap(async (req, res) => {
  const filter = { student: req.student._id };
  if (req.query.batch) filter.batch = req.query.batch;
  if (req.query.month && req.query.year) {
    filter.date = { $gte: new Date(Number(req.query.year), Number(req.query.month) - 1, 1), $lte: new Date(Number(req.query.year), Number(req.query.month), 0, 23, 59, 59) };
  }
  const records = await Attendance.find(filter).populate("batch", "name code").populate("course", "name").sort({ date: -1 }).limit(500).lean();
  const summary = { total: records.length, present: 0, absent: 0, late: 0, leave: 0 };
  records.forEach((r) => { summary[r.status.toLowerCase()] += 1; });
  summary.percentage = summary.total ? Number((((summary.present + summary.late) / summary.total) * 100).toFixed(1)) : 0;
  res.json({ success: true, summary, records });
});

const getResults = wrap(async (req, res) => {
  const results = await ExamResult.find({ student: req.student._id, resultPublished: true })
    .populate({ path: "exam", select: "examName examCode startDate course", populate: { path: "course", select: "name" } })
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, results: results.map(normalizeAbsent) });
});

const getPaymentInfo = wrap(async (req, res) => {
  const [dues, payments] = await Promise.all([
    computeDues([req.student._id]),
    Payment.find({ student: req.student._id, isVoided: false }).sort({ receiveDate: -1 }).lean(),
  ]);
  res.json({
    success: true,
    enrollments: dues.byEnrollment.map((e) => ({ courseName: e.courseName, batchName: e.batchName, fees: e.fees, totalDue: e.totalDue })),
    outstanding: dues.dueItems.filter((d) => isFallenDue(d)).reduce((s, d) => s + d.dueAmount, 0),
    payments,
  });
});

// Class log of the student's running batches.
const getDailyDiary = wrap(async (req, res) => {
  const batches = await Enrollment.find({ student: req.student._id, status: { $in: ["Active", "Suspended"] } }).distinct("batch");
  const reports = await Report.find({ batch: { $in: batches } })
    .populate("batch", "name code")
    .populate("course", "name")
    .populate("entries.teacherId", "name")
    .sort({ date: -1 })
    .limit(Number(req.query.limit) || 30)
    .lean();
  res.json({ success: true, reports });
});

// The student's weekly classes and the holidays that touch them.
const getRoutine = wrap(async (req, res) => {
  const enrollments = await myEnrollments(req.student);
  const batches = enrollments
    .filter((e) => e.status === "Active" && e.batch && ["Running", "Upcoming"].includes(e.batch.status))
    .map((e) => ({ ...e.batch, course: e.course }));
  const holidays = batches.length ? await holidaysFor(batches.map((b) => b._id), ymd(new Date())) : [];
  res.json({ success: true, batches, holidays });
});

module.exports = { getRoutine, getDashboard, getAttendance, getResults, getPaymentInfo, getDailyDiary };
