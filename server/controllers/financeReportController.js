const Payment = require("../models/Payment");
const PaymentItem = require("../models/PaymentItem");
const Income = require("../models/Income");
const Expense = require("../models/Expense");
const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");
const Student = require("../models/Student");
const Settings = require("../models/Settings");
const OnlinePayment = require("../models/OnlinePayment");
const { readAccounts, publicAccounts, keyOf } = require("./onlinePaymentController");
const { computeDues, isFallenDue } = require("../services/feeEngine");
const { wrap, fail } = require("../utils/http");
const { dayStart, dayEnd } = require("../utils/dayRange");

const range = (q) => {
  const now = new Date();
  const from = q.from ? dayStart(q.from) : new Date(now.getFullYear(), 0, 1);
  const to = dayEnd(q.to || now);
  return { from, to };
};
const monthOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

// Institute-wide income vs expense for a period, by month, by category and
// by course (direct fee income + tagged income − tagged expenses).
// Untagged costs stay as shared institute costs; nothing is split automatically.
const getFinanceSummary = wrap(async (req, res) => {
  const { from, to } = range(req.query);
  const courseFilter = req.query.course || null;

  const [payments, incomes, expenses, courses] = await Promise.all([
    Payment.find({ receiveDate: { $gte: from, $lte: to }, isVoided: { $ne: true }, paymentStatus: "Completed" }).select("_id receiveDate paidAmount").lean(),
    Income.find({ date: { $gte: from, $lte: to } }).lean(),
    Expense.find({ date: { $gte: from, $lte: to } }).lean(),
    Course.find().select("name nameBn code").lean(),
  ]);
  const payMap = Object.fromEntries(payments.map((p) => [p._id.toString(), p]));
  const items = await PaymentItem.find({ payment: { $in: payments.map((p) => p._id) } }).select("payment course courseName feeName paidAmount").lean();

  const months = {};
  const bump = (m, k, v) => { months[m] = months[m] || { month: m, feeIncome: 0, otherIncome: 0, expense: 0 }; months[m][k] += v; };
  const byCourse = {};
  const course = (id, name) => {
    const k = id ? id.toString() : "none";
    byCourse[k] = byCourse[k] || { course: id || null, name: name || "Not tagged / shared", feeIncome: 0, otherIncome: 0, expense: 0 };
    return byCourse[k];
  };
  courses.forEach((c) => course(c._id, c.name));
  const incomeCats = {};
  const expenseCats = {};
  const feeByName = {};

  items.forEach((it) => {
    const p = payMap[it.payment.toString()];
    const v = Number(it.paidAmount || 0);
    if (courseFilter && String(it.course) !== courseFilter) return;
    bump(monthOf(new Date(p.receiveDate)), "feeIncome", v);
    course(it.course, it.courseName).feeIncome += v;
    feeByName[it.feeName] = (feeByName[it.feeName] || 0) + v;
  });
  incomes.forEach((i) => {
    if (courseFilter && String(i.course) !== courseFilter) return;
    const v = Number(i.amount || 0);
    bump(monthOf(new Date(i.date)), "otherIncome", v);
    course(i.course).otherIncome += v;
    incomeCats[i.category || "Other"] = (incomeCats[i.category || "Other"] || 0) + v;
  });
  expenses.forEach((e) => {
    if (courseFilter && String(e.course) !== courseFilter) return;
    const v = Number(e.amount || 0);
    bump(monthOf(new Date(e.date)), "expense", v);
    course(e.course).expense += v;
    expenseCats[e.category || "Other"] = (expenseCats[e.category || "Other"] || 0) + v;
  });

  const monthly = Object.values(months).sort((a, b) => a.month.localeCompare(b.month)).map((m) => ({ ...m, net: m.feeIncome + m.otherIncome - m.expense }));
  const courseRows = Object.values(byCourse)
    .map((c) => ({ ...c, net: c.feeIncome + c.otherIncome - c.expense }))
    .filter((c) => c.feeIncome || c.otherIncome || c.expense)
    .sort((a, b) => b.feeIncome + b.otherIncome - (a.feeIncome + a.otherIncome));
  const totals = monthly.reduce((t, m) => ({ feeIncome: t.feeIncome + m.feeIncome, otherIncome: t.otherIncome + m.otherIncome, expense: t.expense + m.expense }), { feeIncome: 0, otherIncome: 0, expense: 0 });
  totals.income = totals.feeIncome + totals.otherIncome;
  totals.net = totals.income - totals.expense;

  const toList = (o) => Object.entries(o).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount);
  res.json({ success: true, from, to, totals, monthly, byCourse: courseRows, feeIncomeByFee: toList(feeByName), otherIncomeByCategory: toList(incomeCats), expenseByCategory: toList(expenseCats) });
});

// Outstanding fees by course and batch, with the students who owe (one row per
// student, whatever number of courses) and what a reminder to them should list.
const getDuesReport = wrap(async (req, res) => {
  const enrFilter = { status: { $in: ["Active", "Suspended"] } };
  if (req.query.course) enrFilter.course = req.query.course;
  if (req.query.batch) enrFilter.batch = req.query.batch;
  const studentIds = await Enrollment.distinct("student", enrFilter);
  const { byEnrollment } = await computeDues(studentIds, { enrollmentFilter: enrFilter });
  const asOf = new Date();
  const batches = {};
  const owing = {};
  byEnrollment.forEach((e) => {
    let outstanding = 0;
    let upcoming = 0;
    const items = [];
    e.fees.forEach((f) => {
      const inst = f.months || [f];
      inst.forEach((i) => {
        if (!i.dueAmount) return;
        if (isFallenDue({ applicableType: i.applicableType, month: i.month, year: i.year }, asOf)) {
          outstanding += i.dueAmount;
          items.push({ courseName: e.courseName, feeName: i.feeName, month: i.month, year: i.year, dueAmount: i.dueAmount, key: keyOf(i) });
        } else upcoming += i.dueAmount;
      });
    });
    const k = e.batch;
    batches[k] = batches[k] || { batch: e.batch, batchName: e.batchName, course: e.course, courseName: e.courseName, students: 0, owing: 0, outstanding: 0, upcoming: 0 };
    batches[k].students += 1;
    batches[k].outstanding += outstanding;
    batches[k].upcoming += upcoming;
    if (outstanding > 0) {
      batches[k].owing += 1;
      const st = e.student;
      owing[st] = owing[st] || { student: st, studentId: e.enrollment.studentId, courses: [], items: [], outstanding: 0 };
      owing[st].courses.push({ courseName: e.courseName, batchName: e.batchName });
      owing[st].items.push(...items);
      owing[st].outstanding += outstanding;
    }
  });
  const students = Object.values(owing);
  const ids = students.map((s) => s.student);
  const [people, waiting, settings] = await Promise.all([
    Student.find({ _id: { $in: ids } }).select("name nameBn mobile guardianMobile feeRemindedAt").lean(),
    OnlinePayment.find({ student: { $in: ids }, status: "Pending" }).select("items").lean(),
    Settings.getSettings(),
  ]);
  const pMap = Object.fromEntries(people.map((p) => [p._id.toString(), p]));
  // Fees the student already reported paying online: not to be asked for again.
  const waitingKeys = new Set(waiting.flatMap((w) => w.items.map(keyOf)));
  const rows = Object.values(batches).sort((a, b) => b.outstanding - a.outstanding);
  res.json({
    success: true,
    asOf,
    totals: { outstanding: rows.reduce((s, r) => s + r.outstanding, 0), upcoming: rows.reduce((s, r) => s + r.upcoming, 0), owing: students.length },
    batches: rows,
    accounts: publicAccounts(readAccounts(settings)),
    students: students.map((s) => {
      const { _id, ...person } = pMap[s.student] || {};
      const items = s.items.map(({ key, ...i }) => ({ ...i, waiting: waitingKeys.has(key) }));
      return { ...s, ...person, items };
    }).sort((a, b) => b.outstanding - a.outstanding),
  });
});

// The office opened a WhatsApp reminder for this student. The message itself is
// sent by hand from WhatsApp, so this only remembers the date.
const markReminded = wrap(async (req, res) => {
  const feeRemindedAt = new Date();
  const r = await Student.updateOne({ _id: req.params.studentId }, { $set: { feeRemindedAt } }, { timestamps: false });
  if (!r.matchedCount) return fail(res, 404, "Student not found.");
  res.json({ success: true, feeRemindedAt });
});

module.exports = { getFinanceSummary, getDuesReport, markReminded };
