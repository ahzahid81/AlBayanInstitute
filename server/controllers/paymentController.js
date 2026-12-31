const mongoose = require("mongoose");
const Payment = require("../models/Payment");
const PaymentItem = require("../models/PaymentItem");
const PaymentAllocation = require("../models/PaymentAllocation");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const FeeCategory = require("../models/FeeCategory");
const StudentLedger = require("../models/StudentLedger");
const Enrollment = require("../models/Enrollment");
const ExamSetting = require("../models/ExamSetting");
const Settings = require("../models/Settings");

const { createLedgerEntry } = require("./studentLedgerController");
const { computeDues, monthKey, onceKey, MONTHS } = require("../services/feeEngine");
const { runInTxn } = require("../utils/txn");
const { fail, wrap, escapeRegex } = require("../utils/http");
const { isMobileMoney, cleanTrxId, findTrxUse, trxUsedMessage } = require("../utils/trxId");
const { dayStart, dayEnd } = require("../utils/dayRange");

// Receipt number: ABI-2026-000001
const generateReceiptNo = async () => {
  const year = new Date().getFullYear();
  const prefix = `ABI-${year}`;
  const last = await Payment.findOne({ receiptNo: { $regex: `^${prefix}` } }).sort({ createdAt: -1 });
  const lastNumber = last ? parseInt(last.receiptNo.split("-")[2]) || 0 : 0;
  return `${prefix}-${String(lastNumber + 1).padStart(6, "0")}`;
};

const itemLabel = (it) => {
  let label = it.feeName || "Fee";
  if (it.applicableType === "Month" && it.month) label += ` (${MONTHS[it.month - 1]} ${it.year || ""})`;
  if (it.courseName) label += ` — ${it.courseName}`;
  return label;
};

// =====================================================
// COLLECT PAYMENT
// body: { student, items: [{ enrollment, feeCategory, applicableType, month, year,
//         discount, paidAmount }], paymentMethod, transactionId, ... }
// Amounts are checked against the fee engine, so nothing can be paid twice
// or over its due.
// =====================================================
const collectPayment = wrap(async (req, res) => {
  const b = req.body;
  const studentInfo = await Student.findById(b.student);
  if (!studentInfo) return fail(res, 404, "Student not found.");
  if (!Array.isArray(b.items) || b.items.length === 0) return fail(res, 400, "No fee item selected.");
  if (b.paymentMethod && b.paymentMethod !== "Cash" && !String(b.transactionId || "").trim()) {
    return fail(res, 400, `Transaction ID is required for ${b.paymentMethod} payments.`);
  }
  if (isMobileMoney(b.paymentMethod)) {
    b.transactionId = cleanTrxId(b.transactionId);
    const use = await findTrxUse(b.transactionId);
    if (use) return fail(res, 409, trxUsedMessage(b.transactionId, use));
  }

  const { dueItems } = await computeDues([studentInfo._id]);
  const dueMap = {};
  dueItems.forEach((d) => {
    const k = d.applicableType === "Month" ? monthKey(d.enrollment, d.feeCategory, d.year, d.month) : onceKey(d.enrollment, d.feeCategory);
    dueMap[k] = d;
  });

  const lines = [];
  const problems = [];
  for (const it of b.items) {
    const k = it.applicableType === "Month"
      ? monthKey(String(it.enrollment), String(it.feeCategory), Number(it.year), Number(it.month))
      : onceKey(String(it.enrollment), String(it.feeCategory));
    const due = dueMap[k];
    if (!due) {
      problems.push(`${it.feeName || "A fee"}${it.month ? ` (${MONTHS[it.month - 1]} ${it.year})` : ""} is already paid or not due.`);
      continue;
    }
    const discount = Math.min(Math.max(0, Number(it.discount || 0)), due.dueAmount);
    const payable = due.dueAmount;
    const paid = Math.min(Math.max(0, Number(it.paidAmount ?? payable - discount)), payable - discount);
    lines.push({ due, discount, payable, paid, remaining: Math.max(0, payable - discount - paid), remarks: it.remarks || "" });
  }
  if (problems.length) return fail(res, 400, "Some items cannot be collected.", { duplicates: problems });
  if (!lines.some((l) => l.paid > 0 || l.discount > 0)) return fail(res, 400, "Enter an amount to collect.");

  const settings = await Settings.getSettings();
  const academicSession = b.academicSession || settings.currentSession;
  const receiptNo = await generateReceiptNo();
  const totalAmount = lines.reduce((s, l) => s + l.payable, 0);
  const paidAmount = lines.reduce((s, l) => s + l.paid, 0);
  const totalDiscount = lines.reduce((s, l) => s + l.discount, 0);
  const dueAmount = lines.reduce((s, l) => s + l.remaining, 0);
  const courseSummary = [...new Set(lines.map((l) => `${l.due.courseName}${l.due.batchName ? ` · ${l.due.batchName}` : ""}`))].join(", ");
  const receivedBy = b.receivedBy || req.user?._id;

  const opening = await StudentLedger.findOne({ student: studentInfo._id }).sort({ createdAt: -1 });

  const header = await runInTxn(async (session) => {
    const opts = session ? { session } : {};
    const [payment] = await Payment.create([{
      student: studentInfo._id,
      studentId: studentInfo.studentId,
      studentName: studentInfo.name,
      courseSummary,
      receiptNo,
      manualReceiptNo: String(b.manualReceiptNo || "").trim(),
      academicSession,
      totalAmount,
      totalDiscount,
      totalFine: 0,
      paidAmount,
      dueAmount,
      paymentMethod: b.paymentMethod || "Cash",
      senderNumber: b.senderNumber,
      transactionId: b.transactionId,
      bankName: b.bankName,
      bankBranch: b.bankBranch,
      chequeNo: b.chequeNo,
      referenceNo: b.referenceNo,
      remarks: b.remarks,
      receivedBy,
      receiveDate: b.receiveDate || new Date(),
    }], opts);

    const items = await PaymentItem.insertMany(lines.map((l) => ({
      payment: payment._id,
      student: studentInfo._id,
      enrollment: l.due.enrollment,
      course: l.due.course,
      batch: l.due.batch,
      courseName: l.due.courseName,
      batchName: l.due.batchName,
      feeCategory: l.due.feeCategory,
      feeName: l.due.feeName,
      applicableType: l.due.applicableType,
      month: l.due.month,
      year: l.due.year,
      payableAmount: l.payable,
      discount: l.discount,
      paidAmount: l.paid,
      dueAmount: l.remaining,
      paymentStatus: l.remaining > 0 ? (l.paid > 0 || l.discount > 0 ? "Partial" : "Unpaid") : "Paid",
      remarks: l.remarks,
    })), opts);

    const base = { student: studentInfo._id, studentId: studentInfo.studentId, academicSession, payment: payment._id, createdBy: receivedBy, session };
    for (const pi of items) {
      await createLedgerEntry({ ...base, paymentItem: pi._id, enrollment: pi.enrollment, transactionType: "Charge", description: `Fee charged: ${itemLabel(pi)}`, debit: pi.payableAmount, credit: 0, remarks: `Receipt: ${receiptNo}` });
    }
    if (totalDiscount > 0) {
      await createLedgerEntry({ ...base, transactionType: "Discount", description: `Discount - ${receiptNo}`, debit: 0, credit: totalDiscount, remarks: `Discount: ${totalDiscount}` });
    }
    if (paidAmount > 0) {
      await createLedgerEntry({ ...base, transactionType: "Payment", description: `Payment received - ${receiptNo}`, debit: 0, credit: paidAmount, remarks: `Payment via ${b.paymentMethod || "Cash"}. Receipt: ${receiptNo}` });
    }
    return payment;
  });

  const closing = await StudentLedger.findOne({ student: studentInfo._id }).sort({ createdAt: -1 });
  res.status(201).json({
    success: true,
    message: "Payment collected successfully.",
    receiptNo: header.receiptNo,
    paymentId: header._id,
    totalAmount,
    paidAmount,
    dueAmount,
    totalDiscount,
    openingBalance: opening ? opening.balance : 0,
    closingBalance: closing ? closing.balance : 0,
  });
});

const getStudentPaymentHistory = wrap(async (req, res) => {
  // Accepts the student's Mongo id or the printed student ID.
  const key = req.params.studentId;
  const filter = /^[a-f0-9]{24}$/i.test(key) ? { student: key } : { studentId: key };
  const payments = await Payment.find({ ...filter, isVoided: false }).sort({ receiveDate: -1 }).lean();
  const items = await PaymentItem.find({ payment: { $in: payments.map((p) => p._id) } }).lean();
  const map = {};
  items.forEach((it) => { (map[it.payment.toString()] = map[it.payment.toString()] || []).push(it); });
  res.json({ success: true, count: payments.length, payments: payments.map((p) => ({ ...p, feeDetails: (map[p._id.toString()] || []).map(itemLabel).join(", ") })) });
});

const getPaymentReceipt = wrap(async (req, res) => {
  const payment = await Payment.findById(req.params.paymentId).populate("receivedBy", "name role");
  if (!payment) return fail(res, 404, "Receipt not found.");
  if (req.student && payment.student.toString() !== req.student._id.toString()) return fail(res, 403, "Access denied.");
  const [items, student, before, after, settings] = await Promise.all([
    PaymentItem.find({ payment: payment._id }).populate("feeCategory", "name feeType").lean(),
    Student.findById(payment.student).select("studentId name mobile photo guardianName fatherName").lean(),
    StudentLedger.findOne({ student: payment.student, createdAt: { $lt: payment.createdAt } }).sort({ createdAt: -1 }),
    StudentLedger.findOne({ student: payment.student }).sort({ createdAt: -1 }),
    Settings.getSettings(),
  ]);
  res.json({
    success: true,
    payment,
    items,
    student,
    institute: { name: settings.instituteName, nameBn: settings.instituteNameBn, address: settings.address, phone: settings.phone, website: settings.website },
    openingBalance: before ? before.balance : 0,
    closingBalance: after ? after.balance : 0,
  });
});

// All receipts, filterable by course / batch / method / status / date.
const getAllPayments = wrap(async (req, res) => {
  const { search, course, batch, paymentMethod, status, from, to, page = 1, limit = 50 } = req.query;
  const filter = {};
  if (!status) filter.isVoided = false;
  if (status) filter.paymentStatus = status;
  if (paymentMethod) filter.paymentMethod = paymentMethod;
  if (from || to) {
    filter.receiveDate = {};
    if (from) filter.receiveDate.$gte = dayStart(from);
    if (to) filter.receiveDate.$lte = dayEnd(to);
  }
  if (course || batch) {
    const iFilter = {};
    if (course) iFilter.course = course;
    if (batch) iFilter.batch = batch;
    filter._id = { $in: await PaymentItem.distinct("payment", iFilter) };
  }
  if (search) {
    const re = new RegExp(escapeRegex(String(search).trim()), "i");
    filter.$or = [{ studentId: re }, { studentName: re }, { receiptNo: re }, { manualReceiptNo: re }];
  }
  const skip = (Number(page) - 1) * Number(limit);
  const [total, payments, sum] = await Promise.all([
    Payment.countDocuments(filter),
    Payment.find(filter).sort({ receiveDate: -1, createdAt: -1 }).populate("receivedBy", "name").skip(skip).limit(Number(limit)).lean(),
    Payment.aggregate([{ $match: filter }, { $group: { _id: null, paid: { $sum: "$paidAmount" }, discount: { $sum: "$totalDiscount" } } }]),
  ]);
  const items = await PaymentItem.find({ payment: { $in: payments.map((p) => p._id) } }).lean();
  const map = {};
  items.forEach((it) => { (map[it.payment.toString()] = map[it.payment.toString()] || []).push(it); });
  res.json({
    success: true,
    total,
    page: Number(page),
    limit: Number(limit),
    totals: { paid: sum[0]?.paid || 0, discount: sum[0]?.discount || 0 },
    payments: payments.map((p) => ({ ...p, feeDetails: (map[p._id.toString()] || []).map(itemLabel).join(", ") })),
  });
});

// Metadata only — never amounts.
const updatePayment = wrap(async (req, res) => {
  const payment = await Payment.findById(req.params.paymentId);
  if (!payment) return fail(res, 404, "Receipt not found.");
  if (payment.isVoided) return fail(res, 400, "Cannot edit a canceled receipt.");
  ["paymentMethod", "senderNumber", "transactionId", "bankName", "bankBranch", "chequeNo", "referenceNo", "manualReceiptNo", "remarks", "receivedBy", "receiveDate"]
    .forEach((k) => { if (req.body[k] !== undefined) payment[k] = req.body[k]; });
  if (isMobileMoney(payment.paymentMethod) && (payment.isModified("transactionId") || payment.isModified("paymentMethod"))) {
    payment.transactionId = cleanTrxId(payment.transactionId);
    const use = await findTrxUse(payment.transactionId, { payment: payment._id });
    if (use) return fail(res, 409, trxUsedMessage(payment.transactionId, use));
  }
  await payment.save();
  res.json({ success: true, message: "Payment updated successfully.", payment: await Payment.findById(payment._id).populate("receivedBy", "name") });
});

const cancelPayment = wrap(async (req, res) => {
  const payment = await Payment.findById(req.params.paymentId);
  if (!payment) return fail(res, 404, "Receipt not found.");
  if (payment.isVoided) return fail(res, 400, "Receipt already canceled.");
  const reason = req.body.reason || "";
  const actorId = req.user?._id || payment.receivedBy || (await Teacher.findOne({ role: "admin" }).select("_id").lean())?._id;

  await runInTxn(async (session) => {
    const opts = session ? { session } : {};
    payment.isVoided = true;
    payment.paymentStatus = "Cancelled";
    payment.voidReason = reason;
    await payment.save(opts);
    await PaymentItem.updateMany({ payment: payment._id }, { paymentStatus: "Cancelled" }, opts);
    const entries = await StudentLedger.find({ payment: payment._id }).session(session || null);
    const base = { student: payment.student, studentId: payment.studentId, academicSession: payment.academicSession, payment: payment._id, createdBy: actorId, remarks: reason || "Receipt cancelled", session };
    for (const e of entries) {
      if (e.transactionType === "Payment" && e.credit > 0) {
        await createLedgerEntry({ ...base, transactionType: "Refund", description: `Payment reversed - ${payment.receiptNo}`, debit: e.credit, credit: 0 });
      } else if (e.transactionType === "Discount" && e.credit > 0) {
        await createLedgerEntry({ ...base, transactionType: "Adjustment", description: `Discount reversed - ${payment.receiptNo}`, debit: e.credit, credit: 0 });
      } else if (e.transactionType === "Charge" && e.debit > 0) {
        await createLedgerEntry({ ...base, enrollment: e.enrollment, transactionType: "Adjustment", description: `Fee reversed - ${payment.receiptNo}`, debit: 0, credit: e.debit });
      }
    }
  });
  res.json({ success: true, message: "Receipt canceled successfully." });
});

// =====================================================
// ADMIT CARD ELIGIBILITY
// A student is eligible for an exam when, in their enrollment of the exam's
// course, every fee the exam requires is paid: one-time fees fully, monthly
// fees for every month up to monthUpTo (or the exam start month).
// =====================================================
const examEnrollmentFilter = (exam) => {
  const f = { course: exam.course, status: { $in: ["Active", "Suspended"] } };
  if (exam.batches && exam.batches.length) f.batch = { $in: exam.batches };
  return f;
};

const reasonsFor = (exam, dueItems, enrollmentId) => {
  const start = exam.startDate ? new Date(exam.startDate) : new Date();
  const reasons = [];
  for (const rf of exam.requiredFees || []) {
    const catId = (rf.feeCategory?._id || rf.feeCategory).toString();
    const upY = rf.year || start.getFullYear();
    const upM = rf.monthUpTo || start.getMonth() + 1;
    const unpaid = dueItems.filter((d) => d.enrollment === enrollmentId && d.feeCategory === catId &&
      (d.applicableType !== "Month" || d.year < upY || (d.year === upY && d.month <= upM)));
    unpaid.forEach((d) => reasons.push(`${d.feeName}${d.month ? ` (${MONTHS[d.month - 1]} ${d.year})` : ""} not paid — ${d.dueAmount} Tk due`));
  }
  return reasons;
};

const loadExam = (id) => ExamSetting.findById(id).populate("requiredFees.feeCategory", "name feeType").populate("course", "name nameBn").lean();

const studentCard = (s, e) => ({
  _id: s._id,
  studentId: s.studentId,
  name: s.name,
  nameBn: s.nameBn,
  photo: s.photo,
  mobile: s.mobile,
  fatherName: s.fatherName,
  guardianName: s.guardianName,
  roll: e?.roll || "",
  batchName: e?.batch ? `${e.batch.name} (${e.batch.code})` : "",
  enrollment: e?._id,
});

const checkAdmitCardEligibility = wrap(async (req, res) => {
  if (!req.query.examId) return fail(res, 400, "Please select an exam.", { eligible: false });
  const exam = await loadExam(req.query.examId);
  if (!exam) return fail(res, 404, "Exam not found.", { eligible: false });
  const student = await Student.findOne({ studentId: req.params.studentId }).lean();
  if (!student) return fail(res, 404, "Student not found.", { eligible: false });
  const enrollment = await Enrollment.findOne({ student: student._id, ...examEnrollmentFilter(exam) }).populate("batch", "name code").lean();
  if (!enrollment) {
    return res.json({ success: true, eligible: false, reasons: [`Not enrolled in ${exam.course?.name || "this course"} for this exam.`], exam, student: studentCard(student) });
  }
  const { dueItems } = await computeDues([student._id], { enrollmentFilter: { _id: enrollment._id } });
  const reasons = reasonsFor(exam, dueItems, enrollment._id.toString());
  res.json({ success: true, eligible: reasons.length === 0, reasons, fee: Number(exam.admitCardFee || 0), exam, student: studentCard(student, enrollment) });
});

const getEligibleStudentsForAdmitCards = wrap(async (req, res) => {
  if (!req.query.examId) return fail(res, 400, "Please select an exam.");
  const exam = await loadExam(req.query.examId);
  if (!exam) return fail(res, 404, "Exam not found.");
  const filter = examEnrollmentFilter(exam);
  if (req.query.batch) filter.batch = req.query.batch;
  const enrollments = await Enrollment.find(filter).populate("student").populate("batch", "name code").lean();
  const studentIds = enrollments.map((e) => e.student._id);
  const { dueItems } = await computeDues(studentIds, { enrollmentFilter: { _id: { $in: enrollments.map((e) => e._id) } } });
  const eligible = [];
  const blocked = [];
  enrollments
    .sort((a, b) => (a.batch?.code || "").localeCompare(b.batch?.code || "") || (Number(a.roll) || 0) - (Number(b.roll) || 0))
    .forEach((e) => {
      const reasons = reasonsFor(exam, dueItems, e._id.toString());
      (reasons.length ? blocked : eligible).push({ ...studentCard(e.student, e), reasons });
    });
  res.json({ success: true, exam, count: eligible.length, students: eligible, blocked });
});

// =====================================================
// DELETE ALL PAYMENTS (preview + execute) — admin reset tool
// =====================================================
const previewDeleteAllPayments = async (req, res) => {
  try {
    const [payments, items, allocations, ledgerRows, students] = await Promise.all([
      Payment.countDocuments({}),
      PaymentItem.countDocuments({}),
      PaymentAllocation.countDocuments({}),
      StudentLedger.countDocuments({ payment: { $ne: null } }),
      Payment.distinct("student"),
    ]);

    const totals = await Payment.aggregate([
      {
        $group: {
          _id: null,
          collected: { $sum: "$paidAmount" },
          outstanding: { $sum: "$dueAmount" },
          advance: { $sum: "$advanceReceived" },
        },
      },
    ]);

    const t = totals[0] || { collected: 0, outstanding: 0, advance: 0 };

    // Non-payment ledger rows are preserved, so say so rather than implying
    // every ledger entry disappears.
    const preservedLedger = await StudentLedger.countDocuments({ payment: null });

    return res.status(200).json({
      success: true,
      counts: {
        payments,
        items,
        allocations,
        ledgerRows,
        preservedLedger,
        students: students.length,
      },
      totals: {
        collected: t.collected,
        outstanding: t.outstanding,
        advance: t.advance,
      },
      confirm: String(payments),
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Performs the delete. Admin only, and gated on the preview token.
const deleteAllPayments = async (req, res) => {
  try {
    const confirm = String(req.body?.confirm ?? "").trim();

    // Validate before opening a transaction. A read does not need to be part
    // of the write transaction, and keeping it outside means the gate still
    // works on a standalone mongod, where transactions are unavailable.
    const paymentCount = await Payment.countDocuments({});

    if (paymentCount === 0) {
      return res.status(400).json({ success: false, message: "There are no payments to delete." });
    }

    // The client must echo the count it was shown. Guards against confirming
    // against a stale preview, and makes an accidental call a no-op.
    if (confirm !== String(paymentCount)) {
      return res.status(400).json({
        success: false,
        message:
          "Confirmation does not match the current payment count. Reload the preview and try again.",
      });
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const itemIds = (await PaymentItem.find({}).select("_id").session(session)).map((i) => i._id);

      // Children first, so a failure can never leave a PaymentItem or ledger
      // row pointing at a receipt that is already gone.
      const deletedAllocations = await PaymentAllocation.deleteMany(
        { paymentItem: { $in: itemIds } },
        { session }
      );
      const deletedLedger = await StudentLedger.deleteMany(
        { payment: { $ne: null } },
        { session }
      );
      const deletedItems = await PaymentItem.deleteMany({}, { session });
      const deletedPayments = await Payment.deleteMany({}, { session });

      await session.commitTransaction();

      console.log(
        `[deleteAllPayments] by ${req.user?._name || req.user?.email || req.user?._id || "unknown"}: ` +
          `${deletedPayments.deletedCount} payments, ${deletedItems.deletedCount} items, ` +
          `${deletedAllocations.deletedCount} allocations, ${deletedLedger.deletedCount} ledger rows`
      );

      return res.status(200).json({
        success: true,
        message: `Deleted ${deletedPayments.deletedCount} payment record(s).`,
        deleted: {
          payments: deletedPayments.deletedCount,
          items: deletedItems.deletedCount,
          allocations: deletedAllocations.deletedCount,
          ledgerRows: deletedLedger.deletedCount,
        },
      });
    } catch (txError) {
      // Roll back so a failure never leaves payments without their items.
      await session.abortTransaction().catch(() => {});
      throw txError;
    } finally {
      session.endSession();
    }
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};


module.exports = {
  collectPayment,
  getStudentPaymentHistory,
  getPaymentReceipt,
  getAllPayments,
  updatePayment,
  cancelPayment,
  checkAdmitCardEligibility,
  getEligibleStudentsForAdmitCards,
  previewDeleteAllPayments,
  deleteAllPayments,
};
