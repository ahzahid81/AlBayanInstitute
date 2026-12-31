const Payment = require("../models/Payment");
const PaymentItem = require("../models/PaymentItem");
const Income = require("../models/Income");
const Expense = require("../models/Expense");
const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");
const { computeDues, isFallenDue } = require("../services/feeEngine");
const { wrap } = require("../utils/http");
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

// Outstanding fees by course and batch, with the students who owe.
const getDuesReport = wrap(async (req, res) => {
  const enrFilter = { status: { $in: ["Active", "Suspended"] } };
  if (req.query.course) enrFilter.course = req.query.course;
  if (req.query.batch) enrFilter.batch = req.query.batch;
  const studentIds = await Enrollment.distinct("student", enrFilter);
  const { byEnrollment } = await computeDues(studentIds, { enrollmentFilter: enrFilter });
  const asOf = new Date();
  const batches = {};
  const students = [];
  byEnrollment.forEach((e) => {
    let outstanding = 0;
    let upcoming = 0;
    e.fees.forEach((f) => {
      const inst = f.months || [f];
      inst.forEach((i) => {
        if (!i.dueAmount) return;
        if (isFallenDue({ applicableType: i.applicableType, month: i.month, year: i.year }, asOf)) outstanding += i.dueAmount;
        else upcoming += i.dueAmount;
      });
    });
    const k = e.batch;
    batches[k] = batches[k] || { batch: e.batch, batchName: e.batchName, course: e.course, courseName: e.courseName, students: 0, owing: 0, outstanding: 0, upcoming: 0 };
    batches[k].students += 1;
    batches[k].outstanding += outstanding;
    batches[k].upcoming += upcoming;
    if (outstanding > 0) {
      batches[k].owing += 1;
      const st = e.enrollment.student;
      students.push({ student: st, studentId: e.enrollment.studentId, courseName: e.courseName, batchName: e.batchName, outstanding });
    }
  });
  const Student = require("../models/Student");
  const people = await Student.find({ _id: { $in: students.map((s) => s.student) } }).select("name mobile studentId").lean();
  const pMap = Object.fromEntries(people.map((p) => [p._id.toString(), p]));
  const rows = Object.values(batches).sort((a, b) => b.outstanding - a.outstanding);
  res.json({
    success: true,
    asOf,
    totals: { outstanding: rows.reduce((s, r) => s + r.outstanding, 0), upcoming: rows.reduce((s, r) => s + r.upcoming, 0), owing: students.length },
    batches: rows,
    students: students.map((s) => ({ ...s, name: pMap[s.student.toString()]?.name, mobile: pMap[s.student.toString()]?.mobile })).sort((a, b) => b.outstanding - a.outstanding),
  });
});

module.exports = { getFinanceSummary, getDuesReport };
