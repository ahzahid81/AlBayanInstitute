const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const Payment = require("../models/Payment");
const Income = require("../models/Income");
const Expense = require("../models/Expense");
const Attendance = require("../models/Attendance");
const Enrollment = require("../models/Enrollment");
const Batch = require("../models/Batch");
const Course = require("../models/Course");
const Report = require("../models/Report");
const AdmissionApplication = require("../models/AdmissionApplication");
const Order = require("../models/Order");
const { computeDues, isFallenDue } = require("../services/feeEngine");
const { holidayLookup } = require("../utils/holidays");
const { wrap } = require("../utils/http");

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayRange = () => { const s = new Date(); s.setHours(0, 0, 0, 0); const e = new Date(); e.setHours(23, 59, 59, 999); return { s, e }; };
const monthStart = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); };
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Today's position of a set of running batches: enrolled, attendance marked, class log.
const batchCards = async (batches) => {
  const { s, e } = dayRange();
  const ids = batches.map((b) => b._id);
  const [counts, att, logs, holidayOf] = await Promise.all([
    Enrollment.aggregate([{ $match: { batch: { $in: ids }, status: "Active" } }, { $group: { _id: "$batch", n: { $sum: 1 } } }]),
    Attendance.aggregate([{ $match: { batch: { $in: ids }, date: { $gte: s, $lte: e } } }, { $group: { _id: { b: "$batch", st: "$status" }, n: { $sum: 1 } } }]),
    Report.find({ batch: { $in: ids }, date: ymd(new Date()) }).select("batch entries.subject").lean(),
    holidayLookup(ymd(new Date())),
  ]);
  const cMap = Object.fromEntries(counts.map((c) => [c._id.toString(), c.n]));
  const logMap = Object.fromEntries(logs.map((l) => [l.batch.toString(), l.entries.length]));
  const today = WEEKDAY[new Date().getDay()];
  return batches.map((b) => {
    const k = b._id.toString();
    const a = { present: 0, absent: 0, late: 0, leave: 0 };
    att.filter((x) => x._id.b.toString() === k).forEach((x) => { a[x._id.st.toLowerCase()] = x.n; });
    return {
      _id: b._id, name: b.name, code: b.code, course: b.course?.name, days: b.days, startTime: b.startTime, endTime: b.endTime, capacity: b.capacity,
      classToday: (!b.days?.length || b.days.includes(today)) && !holidayOf(b._id),
      holiday: holidayOf(b._id)?.title || "",
      enrolled: cMap[k] || 0,
      attendance: { ...a, marked: a.present + a.absent + a.late + a.leave > 0 },
      classLogEntries: logMap[k] || 0,
    };
  });
};

const getSummary = wrap(async (req, res) => {
  const user = req.user;
  const base = { role: user.role, name: user.name };

  // ---------- Teacher: only their batches ----------
  if (user.role === "teacher") {
    const batches = await Batch.find({ teachers: user._id, status: "Running" }).populate("course", "name").lean();
    const cards = await batchCards(batches);
    return res.json({
      ...base,
      batches: cards,
      pendingAttendance: cards.filter((c) => c.classToday && !c.attendance.marked).length,
      pendingClassLog: cards.filter((c) => c.classToday && c.classLogEntries === 0).length,
      totalStudents: cards.reduce((s, c) => s + c.enrolled, 0),
    });
  }

  // ---------- Admin / account manager: institute-wide ----------
  const { s: dayS, e: dayE } = dayRange();
  const mStart = monthStart();
  const [
    activeStudents, teachers, activeCourses, runningBatchesList, upcomingBatches,
    newApplications, openOrders, monthPayments, monthIncome, monthExpense, todayPayments, recentPayments, newThisMonth,
  ] = await Promise.all([
    Student.countDocuments({ status: "Active", approval: { $nin: ["Pending", "Rejected"] } }),
    Teacher.countDocuments(),
    Course.countDocuments({ status: "Active" }),
    Batch.find({ status: "Running" }).populate("course", "name").lean(),
    Batch.countDocuments({ status: "Upcoming" }),
    AdmissionApplication.countDocuments({ status: "New" }),
    Order.countDocuments({ status: { $in: ["New", "Confirmed", "Packed"] } }),
    Payment.aggregate([{ $match: { receiveDate: { $gte: mStart }, isVoided: { $ne: true }, paymentStatus: "Completed" } }, { $group: { _id: null, t: { $sum: "$paidAmount" }, n: { $sum: 1 } } }]),
    Income.aggregate([{ $match: { date: { $gte: mStart } } }, { $group: { _id: null, t: { $sum: "$amount" } } }]),
    Expense.aggregate([{ $match: { date: { $gte: mStart } } }, { $group: { _id: null, t: { $sum: "$amount" } } }]),
    Payment.aggregate([{ $match: { receiveDate: { $gte: dayS, $lte: dayE }, isVoided: { $ne: true } } }, { $group: { _id: null, t: { $sum: "$paidAmount" }, n: { $sum: 1 } } }]),
    Payment.find({ isVoided: false }).sort({ receiveDate: -1, createdAt: -1 }).limit(8).select("receiptNo studentName studentId courseSummary paidAmount paymentMethod receiveDate").lean(),
    Enrollment.countDocuments({ enrollDate: { $gte: mStart } }),
  ]);

  const cards = await batchCards(runningBatchesList);

  // Outstanding fees (fallen due) across all active enrollments.
  let outstanding = 0;
  let owing = 0;
  if (user.role === "admin" || user.role === "account-manager") {
    const studentIds = await Enrollment.distinct("student", { status: { $in: ["Active", "Suspended"] } });
    if (studentIds.length) {
      const { dueItems } = await computeDues(studentIds, { enrollmentFilter: { status: { $in: ["Active", "Suspended"] } } });
      const owingSet = new Set();
      dueItems.filter((d) => isFallenDue(d)).forEach((d) => { outstanding += d.dueAmount; owingSet.add(d.student); });
      owing = owingSet.size;
    }
  }

  // Students per course (active enrollments).
  const perCourse = await Enrollment.aggregate([
    { $match: { status: "Active" } },
    { $group: { _id: "$course", n: { $sum: 1 } } },
    { $lookup: { from: "courses", localField: "_id", foreignField: "_id", as: "c" } },
    { $project: { n: 1, name: { $arrayElemAt: ["$c.name", 0] } } },
    { $sort: { n: -1 } },
  ]);

  const feeIncome = monthPayments[0]?.t || 0;
  const otherIncome = monthIncome[0]?.t || 0;
  const expense = monthExpense[0]?.t || 0;
  res.json({
    ...base,
    counts: { activeStudents, teachers, activeCourses, runningBatches: runningBatchesList.length, upcomingBatches, newApplications, openOrders, newEnrollmentsThisMonth: newThisMonth },
    finance: {
      month: { feeIncome, otherIncome, income: feeIncome + otherIncome, expense, net: feeIncome + otherIncome - expense, receipts: monthPayments[0]?.n || 0 },
      today: { collected: todayPayments[0]?.t || 0, receipts: todayPayments[0]?.n || 0 },
      outstanding,
      owing,
    },
    batches: cards,
    studentsPerCourse: perCourse.map((p) => ({ course: p._id, name: p.name || "—", students: p.n })),
    recentPayments,
  });
});

module.exports = { getSummary };
