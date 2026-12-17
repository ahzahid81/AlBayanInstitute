const StudentLedger = require("../models/StudentLedger");
const Payment = require("../models/Payment");
const Student = require("../models/Student");
const { computeDues, isFallenDue } = require("../services/feeEngine");
const { fail, wrap } = require("../utils/http");

// Every money movement of a student (charges at collection, payments,
// discounts, reversals) with a running balance.
const getStudentLedger = wrap(async (req, res) => {
  const { studentId } = req.params;
  const { limit = 200, page = 1 } = req.query;
  const student = await Student.findById(studentId).select("studentId name mobile").lean();
  if (!student) return fail(res, 404, "Student not found.");

  const filter = { student: studentId };
  if (req.query.enrollment) filter.enrollment = req.query.enrollment;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [entries, total, last] = await Promise.all([
    StudentLedger.find(filter).populate("createdBy", "name").populate("payment", "receiptNo")
      .sort({ transactionDate: -1, createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
    StudentLedger.countDocuments(filter),
    StudentLedger.findOne({ student: studentId }).sort({ createdAt: -1 }).lean(),
  ]);
  res.json({ success: true, student, entries, currentBalance: last ? last.balance : 0, pagination: { total, page: Number(page), limit: Number(limit) } });
});

// Fee position of a student: paid so far and dues per enrollment.
const getStudentDueSummary = wrap(async (req, res) => {
  const student = await Student.findById(req.params.studentId).select("studentId name mobile").lean();
  if (!student) return fail(res, 404, "Student not found.");
  const [{ byEnrollment, dueItems }, paidAgg, recentPayments] = await Promise.all([
    computeDues([student._id]),
    Payment.aggregate([{ $match: { student: student._id, isVoided: false } }, { $group: { _id: null, totalPaid: { $sum: "$paidAmount" } } }]),
    Payment.find({ student: student._id, isVoided: false }).sort({ receiveDate: -1 }).limit(5).lean(),
  ]);
  const outstanding = dueItems.filter((d) => isFallenDue(d)).reduce((s, d) => s + d.dueAmount, 0);
  res.json({
    success: true,
    student,
    summary: {
      totalPaid: paidAgg[0]?.totalPaid || 0,
      outstanding,
      upcoming: dueItems.reduce((s, d) => s + d.dueAmount, 0) - outstanding,
      dueItemsCount: dueItems.length,
    },
    enrollments: byEnrollment.map((e) => ({ enrollment: e.enrollment._id, courseName: e.courseName, batchName: e.batchName, totalDue: e.totalDue })),
    recentPayments,
  });
});

const createLedgerEntry = async ({ student, studentId, academicSession, payment, paymentItem, enrollment, transactionType, description, debit, credit, createdBy, remarks, session: mongoSession }) => {
  const opts = mongoSession ? { session: mongoSession } : {};
  const lastEntry = await StudentLedger.findOne({ student }).sort({ createdAt: -1 }).session(mongoSession || null);
  const balance = (lastEntry ? lastEntry.balance : 0) + (debit || 0) - (credit || 0);
  const [entry] = await StudentLedger.create([{
    student,
    studentId,
    academicSession: academicSession || String(new Date().getFullYear()),
    payment: payment || null,
    paymentItem: paymentItem || null,
    enrollment: enrollment || null,
    transactionType: transactionType || "Adjustment",
    description: description || "",
    debit: debit || 0,
    credit: credit || 0,
    balance,
    createdBy: createdBy || null,
    remarks: remarks || "",
  }], opts);
  return entry;
};

module.exports = { getStudentLedger, getStudentDueSummary, createLedgerEntry };
