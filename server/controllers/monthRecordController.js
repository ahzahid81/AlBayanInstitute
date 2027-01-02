const Payment = require("../models/Payment");
const Income = require("../models/Income");
const Expense = require("../models/Expense");
const FundTransfer = require("../models/FundTransfer");
const { wrap, fail } = require("../utils/http");

const monthOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

// One calendar month of the account book: every receipt, income and expense,
// what is left, and the expenses of the month before (to copy rent, salaries...).
// Counts money the same way as the dashboard; transfer charges are only reported.
const getMonthRecord = wrap(async (req, res) => {
  const month = String(req.query.month || monthOf(new Date()));
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return fail(res, 400, "Please choose a month.");
  const [y, m] = month.split("-").map(Number);
  const prev = new Date(y, m - 2, 1);
  const from = new Date(y, m - 1, 1);
  const inMonth = { $gte: from, $lt: new Date(y, m, 1) };
  const inPrev = { $gte: prev, $lt: from };
  const paid = { isVoided: { $ne: true }, paymentStatus: "Completed" };
  const tags = [{ path: "course", select: "name" }, { path: "batch", select: "name code" }];

  const [payments, incomes, expenses, transfers, prevPayments, prevIncomes, prevExpenses] = await Promise.all([
    Payment.find({ receiveDate: inMonth, ...paid }).sort({ receiveDate: -1, createdAt: -1 }).select("studentId studentName courseSummary receiptNo paymentMethod paidAmount receiveDate").lean(),
    Income.find({ date: inMonth }).sort({ date: -1, createdAt: -1 }).populate(tags).lean(),
    Expense.find({ date: inMonth }).sort({ date: -1, createdAt: -1 }).populate(tags).lean(),
    FundTransfer.find({ date: inMonth }).select("charge").lean(),
    Payment.find({ receiveDate: inPrev, ...paid }).select("paidAmount").lean(),
    Income.find({ date: inPrev }).select("amount").lean(),
    Expense.find({ date: inPrev }).sort({ date: 1, createdAt: 1 }).lean(),
  ]);

  const sum = (rows, k) => rows.reduce((t, r) => t + Number(r[k] || 0), 0);
  const totalsOf = (p, i, e) => {
    const t = { feeIncome: sum(p, "paidAmount"), otherIncome: sum(i, "amount"), expense: sum(e, "amount") };
    return { ...t, income: t.feeIncome + t.otherIncome, left: t.feeIncome + t.otherIncome - t.expense };
  };
  const cats = {};
  expenses.forEach((e) => { const k = e.category || "Other"; cats[k] = (cats[k] || 0) + Number(e.amount || 0); });

  res.json({
    success: true,
    month,
    totals: { ...totalsOf(payments, incomes, expenses), transferCharges: sum(transfers, "charge") },
    expenseByCategory: Object.entries(cats).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount),
    payments,
    incomes,
    expenses,
    previous: { month: monthOf(prev), totals: totalsOf(prevPayments, prevIncomes, prevExpenses), expenses: prevExpenses },
  });
});

module.exports = { getMonthRecord };
