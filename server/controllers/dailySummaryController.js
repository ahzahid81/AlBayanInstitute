const Payment = require("../models/Payment");
const OnlinePayment = require("../models/OnlinePayment");
const Attendance = require("../models/Attendance");
const Enrollment = require("../models/Enrollment");
const Batch = require("../models/Batch");
const AdmissionApplication = require("../models/AdmissionApplication");
const Student = require("../models/Student");
const Order = require("../models/Order");
const { fail, wrap } = require("../utils/http");
const { dayStart, dayEnd, ymd } = require("../utils/dayRange");
const { holidayLookup } = require("../utils/holidays");

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const hhmm = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const CLOSED_ORDER = ["Cancelled", "Returned"];

// ---------- Fees: receipts dated that day ----------
const feesOf = async (range) => {
  const [receipts, waiting] = await Promise.all([
    Payment.find({ receiveDate: range, isVoided: { $ne: true }, paymentStatus: "Completed" })
      .sort({ createdAt: -1 }).select("receiptNo studentName studentId courseSummary paidAmount paymentMethod").lean(),
    OnlinePayment.countDocuments({ status: "Pending" }),
  ]);
  const byMethod = {};
  receipts.forEach((p) => { const m = p.paymentMethod || "Other"; byMethod[m] = (byMethod[m] || 0) + p.paidAmount; });
  return {
    collected: receipts.reduce((s, p) => s + p.paidAmount, 0),
    methods: Object.entries(byMethod).map(([method, amount]) => ({ method, amount })).sort((a, b) => b.amount - a.amount),
    receipts,
    waiting,
  };
};

// ---------- Attendance: batches with a class that day, or with marks saved ----------
const attendanceOf = async (date, range, now) => {
  const [records, holidayOf] = await Promise.all([
    Attendance.find({ date: range }).select("batch status student").populate("student", "name studentId").lean(),
    holidayLookup(date),
  ]);
  const byBatch = {};
  records.forEach((r) => { (byBatch[r.batch] ||= []).push(r); });
  const weekday = WEEKDAY[range.$gte.getDay()];
  const batches = await Batch.find({ $or: [{ status: "Running" }, { _id: { $in: Object.keys(byBatch) } }] }).populate("course", "name").lean();
  const enrolled = await Enrollment.aggregate([
    { $match: { batch: { $in: batches.map((b) => b._id) }, status: "Active", enrollDate: { $lte: range.$lte } } },
    { $group: { _id: "$batch", n: { $sum: 1 } } },
  ]);
  const count = Object.fromEntries(enrolled.map((x) => [x._id.toString(), x.n]));

  const rows = batches.map((b) => {
    const marks = byBatch[b._id] || [];
    const row = { _id: b._id, name: b.name, course: b.course?.name || "", startTime: b.startTime, enrolled: count[b._id] || 0, present: 0, absent: 0, late: 0, leave: 0 };
    marks.forEach((m) => { row[m.status.toLowerCase()] += 1; });
    row.absentees = marks.filter((m) => m.status === "Absent" && m.student).map((m) => ({ _id: m.student._id, name: m.student.name, studentId: m.student.studentId }));
    const inDates = (!b.startDate || b.startDate <= range.$lte) && (!b.endDate || b.endDate >= range.$gte);
    const hasClass = b.status === "Running" && inDates && row.enrolled > 0 && (!b.days?.length || b.days.includes(weekday));
    row.state = marks.length ? "taken" : !hasClass ? null : holidayOf(b._id) ? "holiday" : date === ymd(now) && b.startTime > hhmm(now) ? "later" : "missing";
    return row;
  }).filter((r) => r.state).sort((a, b) => (a.startTime || "").localeCompare(b.startTime || "") || a.name.localeCompare(b.name));

  const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
  return { present: sum("present"), late: sum("late"), absent: sum("absent"), leave: sum("leave"), missing: rows.filter((r) => r.state === "missing").length, batches: rows };
};

// ---------- New requests: enrollment requests, and sign-ups for the admin ----------
const requestsOf = async (range, isAdmin) => {
  const signup = { selfRegistered: true };
  const [list, waiting, signups, signupsWaiting] = await Promise.all([
    AdmissionApplication.find({ createdAt: range }).sort({ createdAt: -1 }).select("name mobile status course createdAt").populate("course", "name").lean(),
    AdmissionApplication.countDocuments({ status: "New" }),
    isAdmin ? Student.countDocuments({ ...signup, createdAt: range }) : null,
    isAdmin ? Student.countDocuments({ ...signup, approval: "Pending" }) : null,
  ]);
  return { list: list.map((a) => ({ ...a, course: a.course?.name || "" })), waiting, signups, signupsWaiting };
};

// ---------- Book orders placed that day ----------
const ordersOf = async (range) => {
  const [list, toProcess] = await Promise.all([
    Order.find({ createdAt: range }).sort({ createdAt: -1 }).select("orderNo name copies total status paymentStatus createdAt").lean(),
    Order.countDocuments({ status: { $in: ["New", "Confirmed", "Packed"] } }),
  ]);
  const live = list.filter((o) => !CLOSED_ORDER.includes(o.status));
  return { list, count: live.length, copies: live.reduce((s, o) => s + o.copies, 0), total: live.reduce((s, o) => s + o.total, 0), toProcess };
};

// GET /dashboard/daily?date=YYYY-MM-DD : one day of the office on one page.
const getDailySummary = wrap(async (req, res) => {
  const now = new Date();
  const date = String(req.query.date || ymd(now));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(date).getTime())) return fail(res, 400, "Choose a valid date.");
  if (date > ymd(now)) return fail(res, 400, "This day has not come yet.");
  const range = { $gte: dayStart(date), $lte: dayEnd(date) };
  const [fees, attendance, requests, orders] = await Promise.all([
    feesOf(range), attendanceOf(date, range, now), requestsOf(range, req.user.role === "admin"), ordersOf(range),
  ]);
  res.json({ date, fees, attendance, requests, orders });
});

module.exports = { getDailySummary };
