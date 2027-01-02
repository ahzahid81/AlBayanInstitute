const Attendance = require("../models/Attendance");
const Enrollment = require("../models/Enrollment");
const Batch = require("../models/Batch");
const { holidayLookup } = require("../utils/holidays");
const { fail, wrap } = require("../utils/http");

// Dates are stored as Dhaka midnight of the class day.
const dayStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const dayEnd = (d) => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; };
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// A teacher may only mark batches they teach.
const canUseBatch = async (user, batchId) => {
  const batch = await Batch.findById(batchId).lean();
  if (!batch) return { error: [404, "Batch not found."] };
  if (user?.role === "teacher" && !batch.teachers.some((t) => t.toString() === user._id.toString())) {
    return { error: [403, "You are not assigned to this batch."] };
  }
  return { batch };
};

// Phone numbers are for the office only; teachers have no access to student records.
const isOffice = (user) => ["admin", "account-manager"].includes(user?.role);
const CONTACT = ["guardianName", "guardianMobile", "emergencyContact", "mobile"];

const rosterFor = (batchId, date, withContact) =>
  Enrollment.find({
    batch: batchId,
    $or: [{ status: { $in: ["Active", "Suspended"] } }, { completedAt: { $gte: dayStart(date) } }],
    enrollDate: { $lte: dayEnd(date) },
  })
    .populate("student", `studentId name nameBn photo gender${withContact ? ` ${CONTACT.join(" ")}` : ""}`)
    .lean();

// GET /attendance/batch?batch=&date= : the roster with today's marks.
const getBatchAttendance = wrap(async (req, res) => {
  const { batch: batchId, date } = req.query;
  if (!batchId || !date) return fail(res, 400, "Batch and date are required.");
  const { batch, error } = await canUseBatch(req.user, batchId);
  if (error) return fail(res, ...error);
  const office = isOffice(req.user);
  const [roster, records, holidayOf] = await Promise.all([
    rosterFor(batchId, date, office),
    Attendance.find({ batch: batchId, date: { $gte: dayStart(date), $lte: dayEnd(date) } }).lean(),
    holidayLookup(ymd(dayStart(date))),
  ]);
  const byStudent = Object.fromEntries(records.map((r) => [r.student.toString(), r]));
  const rows = roster
    .filter((e) => e.student)
    .sort((a, b) => (Number(a.roll) || 0) - (Number(b.roll) || 0))
    .map((e) => ({
      enrollment: e._id,
      roll: e.roll,
      student: e.student,
      status: byStudent[e.student._id.toString()]?.status || null,
      remarks: byStudent[e.student._id.toString()]?.remarks || "",
      recordId: byStudent[e.student._id.toString()]?._id || null,
      ...(office && { messagedAt: byStudent[e.student._id.toString()]?.messagedAt || null }),
    }));
  res.json({ success: true, batch, date, marked: records.length > 0, holiday: holidayOf(batchId)?.title || "", rows });
});

// POST /attendance/mark { batch, date, records: [{ enrollment, status, remarks }] }
const markAttendance = wrap(async (req, res) => {
  const { batch: batchId, date, records = [] } = req.body;
  if (!batchId || !date || !records.length) return fail(res, 400, "Batch, date and records are required.");
  const { batch, error } = await canUseBatch(req.user, batchId);
  if (error) return fail(res, ...error);
  const day = dayStart(date);
  if (day > dayEnd(new Date())) return fail(res, 400, "Cannot mark attendance for a future date.");

  const enrollments = await Enrollment.find({ _id: { $in: records.map((r) => r.enrollment) }, batch: batchId }).lean();
  const enrMap = Object.fromEntries(enrollments.map((e) => [e._id.toString(), e]));
  const ops = records
    .filter((r) => enrMap[r.enrollment] && ["Present", "Absent", "Late", "Leave"].includes(r.status))
    .map((r) => {
      const e = enrMap[r.enrollment];
      return {
        updateOne: {
          filter: { student: e.student, batch: batch._id, date: day },
          update: { $set: { studentId: e.studentId, enrollment: e._id, course: batch.course, status: r.status, remarks: r.remarks || "", markedBy: req.user?._id } },
          upsert: true,
        },
      };
    });
  if (ops.length) await Attendance.bulkWrite(ops);
  res.json({ success: true, message: `Attendance saved for ${ops.length} student(s).` });
});

// POST /attendance/:id/messaged : the office opened the WhatsApp message for this absence.
const markMessaged = wrap(async (req, res) => {
  const rec = await Attendance.findOneAndUpdate({ _id: req.params.id, status: "Absent" }, { messagedAt: new Date() }, { returnDocument: "after" });
  if (!rec) return fail(res, 404, "Absence not found.");
  res.json({ success: true, messagedAt: rec.messagedAt });
});

// GET /attendance/monthly-report?batch=&month=&year=
const getMonthlyReport = wrap(async (req, res) => {
  const { batch: batchId, month, year } = req.query;
  if (!batchId || !month || !year) return fail(res, 400, "Batch, month and year are required.");
  const start = new Date(Number(year), Number(month) - 1, 1);
  const end = new Date(Number(year), Number(month), 0, 23, 59, 59);
  const [batch, records, roster] = await Promise.all([
    Batch.findById(batchId).populate("course", "name").lean(),
    Attendance.find({ batch: batchId, date: { $gte: start, $lte: end } }).lean(),
    Enrollment.find({ batch: batchId }).populate("student", "studentId name").lean(),
  ]);
  if (!batch) return fail(res, 404, "Batch not found.");
  const days = [...new Set(records.map((r) => ymd(new Date(r.date))))].sort();
  const stats = {};
  roster.filter((e) => e.student).forEach((e) => {
    stats[e.student._id.toString()] = { student: e.student, roll: e.roll, enrollmentStatus: e.status, totalDays: 0, present: 0, absent: 0, late: 0, leave: 0, percentage: 0, days: {} };
  });
  records.forEach((r) => {
    const s = stats[r.student.toString()];
    if (!s) return;
    s.totalDays += 1;
    s[r.status.toLowerCase()] += 1;
    s.days[ymd(new Date(r.date))] = r.status;
  });
  Object.values(stats).forEach((s) => { if (s.totalDays) s.percentage = Number((((s.present + s.late) / s.totalDays) * 100).toFixed(1)); });
  const students = Object.values(stats).filter((s) => s.totalDays > 0 || s.enrollmentStatus === "Active")
    .sort((a, b) => (Number(a.roll) || 0) - (Number(b.roll) || 0));
  res.json({ success: true, batch, month: Number(month), year: Number(year), totalWorkingDays: days.length, days, students });
});

// GET /attendance/student/:studentId?batch=&from=&to=
const getAttendanceByStudent = wrap(async (req, res) => {
  const filter = { student: req.params.studentId };
  if (req.query.batch) filter.batch = req.query.batch;
  if (req.query.from || req.query.to) {
    filter.date = {};
    if (req.query.from) filter.date.$gte = dayStart(req.query.from);
    if (req.query.to) filter.date.$lte = dayEnd(req.query.to);
  }
  const records = await Attendance.find(filter).populate("batch", "name code").populate("course", "name").sort({ date: -1 }).limit(1000).lean();
  const summary = { total: records.length, present: 0, absent: 0, late: 0, leave: 0 };
  records.forEach((r) => { summary[r.status.toLowerCase()] += 1; });
  summary.percentage = summary.total ? Number((((summary.present + summary.late) / summary.total) * 100).toFixed(1)) : 0;
  res.json({ success: true, summary, records });
});

// GET /attendance/today : today's position of every running batch (dashboard).
const getTodaySummary = wrap(async (req, res) => {
  const today = new Date();
  const batchFilter = { status: "Running" };
  if (req.user?.role === "teacher") batchFilter.teachers = req.user._id;
  const batches = await Batch.find(batchFilter).populate("course", "name").lean();
  const ids = batches.map((b) => b._id);
  const [records, counts] = await Promise.all([
    Attendance.aggregate([
      { $match: { batch: { $in: ids }, date: { $gte: dayStart(today), $lte: dayEnd(today) } } },
      { $group: { _id: { batch: "$batch", status: "$status" }, n: { $sum: 1 } } },
    ]),
    Enrollment.aggregate([{ $match: { batch: { $in: ids }, status: "Active" } }, { $group: { _id: "$batch", n: { $sum: 1 } } }]),
  ]);
  const cMap = Object.fromEntries(counts.map((c) => [c._id.toString(), c.n]));
  const rows = batches.map((b) => {
    const r = { batch: { _id: b._id, name: b.name, code: b.code, course: b.course?.name, days: b.days, startTime: b.startTime }, enrolled: cMap[b._id.toString()] || 0, present: 0, absent: 0, late: 0, leave: 0 };
    records.filter((x) => x._id.batch.toString() === b._id.toString()).forEach((x) => { r[x._id.status.toLowerCase()] = x.n; });
    r.marked = r.present + r.absent + r.late + r.leave > 0;
    return r;
  });
  res.json({ success: true, date: ymd(today), batches: rows });
});

// Admin record maintenance.
const listAllAttendance = wrap(async (req, res) => {
  const filter = {};
  if (req.query.batch) filter.batch = req.query.batch;
  if (req.query.course) filter.course = req.query.course;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.from || req.query.to) {
    filter.date = {};
    if (req.query.from) filter.date.$gte = dayStart(req.query.from);
    if (req.query.to) filter.date.$lte = dayEnd(req.query.to);
  }
  const records = await Attendance.find(filter)
    .populate("student", "studentId name")
    .populate("batch", "name code")
    .populate("markedBy", "name")
    .sort({ date: -1 })
    .limit(Number(req.query.limit) || 500)
    .lean();
  res.json({ success: true, records });
});

const updateAttendanceRecord = wrap(async (req, res) => {
  const rec = await Attendance.findByIdAndUpdate(req.params.id, { status: req.body.status, remarks: req.body.remarks }, { returnDocument: "after", runValidators: true });
  if (!rec) return fail(res, 404, "Record not found.");
  res.json({ success: true, record: rec });
});

const deleteAttendanceRecord = wrap(async (req, res) => {
  await Attendance.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

const deleteAttendanceByBatchDate = wrap(async (req, res) => {
  const { batch, date } = req.query;
  if (!batch || !date) return fail(res, 400, "Batch and date are required.");
  const r = await Attendance.deleteMany({ batch, date: { $gte: dayStart(date), $lte: dayEnd(date) } });
  res.json({ success: true, deleted: r.deletedCount });
});

module.exports = {
  getBatchAttendance, markAttendance, markMessaged, getMonthlyReport, getAttendanceByStudent, getTodaySummary,
  listAllAttendance, updateAttendanceRecord, deleteAttendanceRecord, deleteAttendanceByBatchDate,
};
