const OnlinePayment = require("../models/OnlinePayment");
const Settings = require("../models/Settings");
const { computeDues, monthKey, onceKey } = require("../services/feeEngine");
const { collectPayment } = require("./paymentController");
const { fail, wrap, escapeRegex } = require("../utils/http");
const { cleanTrxId, findTrxUse, trxUsedMessage } = require("../utils/trxId");

// bKash / Nagad fee payments reported by students from the portal, and the
// admin page that checks and approves them.

const METHODS = ["bKash", "Nagad"];
const ACCOUNT_TYPES = ["Personal", "Merchant", "Agent"];
const DEFAULT_ACCOUNTS = {
  bKash: { number: "01727723883", type: "Personal", link: "", enabled: true },
  Nagad: { number: "", type: "Personal", link: "", enabled: false },
};

const cleanPhone = (s = "") => String(s).replace(/[^\d]/g, "").replace(/^880/, "0");
const isMobile = (s) => /^01[3-9]\d{8}$/.test(s);
const cleanLink = (s = "") => {
  const v = String(s).trim();
  return /^https:\/\/[^\s]+$/i.test(v) ? v.slice(0, 300) : "";
};

// The institute's bKash / Nagad numbers live in Settings.paymentMethodAccounts.
const readAccounts = (settings) => {
  const saved = settings?.paymentMethodAccounts || {};
  const out = {};
  METHODS.forEach((m) => { out[m] = { ...DEFAULT_ACCOUNTS[m], ...(saved[m] || {}) }; });
  return out;
};
const publicAccounts = (accounts) => METHODS
  .filter((m) => accounts[m].enabled && accounts[m].number)
  .map((m) => ({ method: m, number: accounts[m].number, type: accounts[m].type, link: accounts[m].link }));

const keyOf = (it) => (it.applicableType === "Month"
  ? monthKey(String(it.enrollment), String(it.feeCategory), Number(it.year), Number(it.month))
  : onceKey(String(it.enrollment), String(it.feeCategory)));

// Runs an existing Express handler and captures its JSON reply, so approving
// goes through exactly the same checks as Collect Payment.
const runHandler = (handler, req) => new Promise((resolve) => {
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { resolve({ code: this.statusCode, body }); return this; },
  };
  handler(req, res);
});

// ---------------- Student ----------------

// GET /api/online-payments/my
const getMine = wrap(async (req, res) => {
  const [settings, requests] = await Promise.all([
    Settings.getSettings(),
    OnlinePayment.find({ student: req.student._id }).sort({ createdAt: -1 }).limit(30).lean(),
  ]);
  res.json({ success: true, accounts: publicAccounts(readAccounts(settings)), requests });
});

// POST /api/online-payments/my
// body: { method, senderNumber, transactionId, items: [{ enrollment, feeCategory, applicableType, month, year }], note }
const submit = wrap(async (req, res) => {
  const b = req.body || {};
  const method = METHODS.includes(b.method) ? b.method : null;
  if (!method) return fail(res, 400, "Choose bKash or Nagad.");
  const accounts = readAccounts(await Settings.getSettings());
  if (!accounts[method].enabled || !accounts[method].number) return fail(res, 400, `${method} payments are not open right now.`);

  const senderNumber = cleanPhone(b.senderNumber);
  if (!isMobile(senderNumber)) return fail(res, 400, `Enter the ${method} number you sent the money from (01XXXXXXXXX).`);
  const transactionId = String(b.transactionId || "").trim().toUpperCase().replace(/\s+/g, "");
  if (!/^[A-Z0-9]{6,20}$/.test(transactionId)) return fail(res, 400, "Enter the Transaction ID (TrxID) from your payment message.");
  if (!Array.isArray(b.items) || !b.items.length) return fail(res, 400, "Select the fees you paid for.");

  const { dueItems } = await computeDues([req.student._id]);
  const dueMap = Object.fromEntries(dueItems.map((d) => [keyOf(d), d]));
  const pending = await OnlinePayment.find({ student: req.student._id, status: "Pending" }).select("items").lean();
  const pendingKeys = new Set(pending.flatMap((p) => p.items.map(keyOf)));

  const items = [];
  const seen = new Set();
  for (const it of b.items) {
    const k = keyOf(it);
    if (seen.has(k)) continue;
    seen.add(k);
    const d = dueMap[k];
    if (!d) return fail(res, 400, "One of the selected fees is already paid. Please refresh the page.");
    if (pendingKeys.has(k)) return fail(res, 400, `${d.feeName}${d.label && d.applicableType === "Month" ? ` (${d.label})` : ""} is already waiting for approval.`);
    items.push({
      enrollment: d.enrollment, feeCategory: d.feeCategory, feeName: d.feeName, courseName: d.courseName, batchName: d.batchName,
      applicableType: d.applicableType, month: d.month, year: d.year, label: d.label, dueAmount: d.dueAmount,
    });
  }
  const amount = items.reduce((s, i) => s + i.dueAmount, 0);

  // Same TrxID again: only allowed to replace this student's own rejected report.
  const existing = await OnlinePayment.findOne({ method, transactionId });
  if (existing) {
    if (existing.status !== "Rejected" || String(existing.student) !== String(req.student._id)) {
      return fail(res, 409, "This Transaction ID was already submitted.");
    }
  }
  // Already on an office receipt or a book order.
  if (await findTrxUse(transactionId)) return fail(res, 409, "This Transaction ID was already submitted.");
  if (existing) await existing.deleteOne();

  const doc = await OnlinePayment.create({
    student: req.student._id,
    studentId: req.student.studentId,
    studentName: req.student.name,
    method, senderNumber, transactionId, amount, items,
    note: String(b.note || "").slice(0, 300),
  });
  res.status(201).json({ success: true, message: "Payment submitted. The office will check it and send your receipt.", request: doc });
});

// ---------------- Admin ----------------

// GET /api/online-payments?status=Pending&search=
const list = wrap(async (req, res) => {
  const filter = {};
  if (["Pending", "Approved", "Rejected"].includes(req.query.status)) filter.status = req.query.status;
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(String(req.query.search).trim()), "i");
    filter.$or = [{ studentName: rx }, { studentId: rx }, { transactionId: rx }, { senderNumber: rx }];
  }
  const [requests, counts] = await Promise.all([
    OnlinePayment.find(filter).sort({ createdAt: -1 }).limit(200).populate("student", "mobile photo").populate("reviewedBy", "name").lean(),
    OnlinePayment.aggregate([{ $group: { _id: "$status", n: { $sum: 1 }, amount: { $sum: "$amount" } } }]),
  ]);
  const summary = Object.fromEntries(counts.map((c) => [c._id, { count: c.n, amount: c.amount }]));
  res.json({ success: true, requests, summary });
});

// GET /api/online-payments/pending-count  (sidebar badge)
const pendingCount = wrap(async (req, res) => {
  res.json({ success: true, count: await OnlinePayment.countDocuments({ status: "Pending" }) });
});

// POST /api/online-payments/:id/approve  body: { amount? }
// Records a normal Payment (receipt + ledger) for the selected fees.
const approve = wrap(async (req, res) => {
  const op = await OnlinePayment.findById(req.params.id);
  if (!op) return fail(res, 404, "Payment not found.");
  if (op.status !== "Pending") return fail(res, 400, `Already ${op.status.toLowerCase()}.`);

  const received = Math.max(0, Number(req.body?.amount ?? op.amount));
  if (!received) return fail(res, 400, "Enter the amount you received.");

  // Spread what was received over the fees in order (oldest first as listed).
  let left = received;
  const items = op.items.map((it) => {
    const paid = Math.min(left, it.dueAmount);
    left -= paid;
    return { enrollment: it.enrollment, feeCategory: it.feeCategory, applicableType: it.applicableType, month: it.month, year: it.year, feeName: it.feeName, paidAmount: paid, discount: 0 };
  }).filter((it) => it.paidAmount > 0);

  // Claim it first so two admins can't approve the same one twice.
  const claimed = await OnlinePayment.findOneAndUpdate({ _id: op._id, status: "Pending" }, { status: "Approved", reviewedBy: req.user?._id, reviewedAt: new Date() }, { new: true });
  if (!claimed) return fail(res, 400, "Someone else already handled this payment.");

  const result = await runHandler(collectPayment, {
    user: req.user,
    body: {
      student: op.student,
      items,
      paymentMethod: op.method,
      senderNumber: op.senderNumber,
      transactionId: op.transactionId,
      remarks: `Paid from student portal${op.note ? `: ${op.note}` : ""}`,
      receiveDate: op.createdAt,
    },
  });

  if (result.code >= 400) {
    await OnlinePayment.updateOne({ _id: op._id }, { status: "Pending", $unset: { reviewedBy: 1, reviewedAt: 1 } });
    return res.status(result.code).json(result.body);
  }
  claimed.payment = result.body.paymentId;
  claimed.receiptNo = result.body.receiptNo;
  if (received !== op.amount) claimed.amount = received;
  await claimed.save();
  res.json({ success: true, message: `Approved. Receipt ${result.body.receiptNo}.`, receiptNo: result.body.receiptNo, paymentId: result.body.paymentId });
});

// POST /api/online-payments/:id/reject  body: { reason }
const reject = wrap(async (req, res) => {
  const reason = String(req.body?.reason || "").trim().slice(0, 300);
  if (!reason) return fail(res, 400, "Write a short reason so the student knows what to fix.");
  const op = await OnlinePayment.findOneAndUpdate(
    { _id: req.params.id, status: "Pending" },
    { status: "Rejected", rejectReason: reason, reviewedBy: req.user?._id, reviewedAt: new Date() },
    { new: true }
  );
  if (!op) return fail(res, 400, "This payment is not pending.");
  res.json({ success: true, message: "Rejected.", request: op });
});

// PUT /api/online-payments/:id  body: { method, senderNumber, transactionId, note }
// Admin: fix what the student typed. The fees and the amount are not changed here.
const update = wrap(async (req, res) => {
  const op = await OnlinePayment.findById(req.params.id);
  if (!op) return fail(res, 404, "Payment not found.");
  if (op.status !== "Pending") return fail(res, 400, "Only a waiting payment can be edited.");
  const b = req.body || {};
  const method = b.method === undefined ? op.method : b.method;
  if (!METHODS.includes(method)) return fail(res, 400, "Choose bKash or Nagad.");
  const senderNumber = b.senderNumber === undefined ? op.senderNumber : cleanPhone(b.senderNumber);
  if (!isMobile(senderNumber)) return fail(res, 400, "The sender number must look like 01XXXXXXXXX.");
  const transactionId = b.transactionId === undefined ? op.transactionId : cleanTrxId(b.transactionId);
  if (!/^[A-Z0-9]{6,20}$/.test(transactionId)) return fail(res, 400, "Enter a valid TrxID.");
  const use = await findTrxUse(transactionId, { online: op._id });
  if (use) return fail(res, 409, trxUsedMessage(transactionId, use));
  const note = b.note === undefined ? op.note : String(b.note).trim().slice(0, 300);
  // Only while it is still waiting: someone may approve it at the same moment.
  const saved = await OnlinePayment.findOneAndUpdate({ _id: op._id, status: "Pending" }, { method, senderNumber, transactionId, note }, { returnDocument: "after" });
  if (!saved) return fail(res, 400, "Someone else already handled this payment.");
  res.json({ success: true, message: "Payment saved.", request: saved });
});

// DELETE /api/online-payments/:id
// An approved one belongs to a receipt, so it stays: cancel the receipt instead.
const remove = wrap(async (req, res) => {
  const gone = await OnlinePayment.findOneAndDelete({ _id: req.params.id, status: { $ne: "Approved" } });
  if (!gone) return fail(res, 400, "An approved payment cannot be deleted. Cancel its receipt in Payment History instead.");
  res.json({ success: true, message: "Payment deleted." });
});

// GET /api/online-payments/accounts
const getAccounts = wrap(async (req, res) => {
  res.json({ success: true, accounts: readAccounts(await Settings.getSettings()), types: ACCOUNT_TYPES });
});

// PUT /api/online-payments/accounts  body: { bKash: {number,type,link,enabled}, Nagad: {...} }
const saveAccounts = wrap(async (req, res) => {
  const settings = await Settings.getSettings();
  const current = readAccounts(settings);
  const next = { ...(settings.paymentMethodAccounts || {}) };
  for (const m of METHODS) {
    const v = req.body?.[m];
    if (!v) { next[m] = current[m]; continue; }
    const number = cleanPhone(v.number);
    if (number && !isMobile(number)) return fail(res, 400, `${m} number must look like 01XXXXXXXXX.`);
    next[m] = {
      number,
      type: ACCOUNT_TYPES.includes(v.type) ? v.type : "Personal",
      link: cleanLink(v.link),
      enabled: Boolean(v.enabled) && Boolean(number),
    };
  }
  settings.paymentMethodAccounts = next;
  settings.markModified("paymentMethodAccounts");
  await settings.save();
  res.json({ success: true, accounts: readAccounts(settings), types: ACCOUNT_TYPES });
});

module.exports = { getMine, submit, list, pendingCount, approve, reject, update, remove, getAccounts, saveAccounts, readAccounts, publicAccounts, keyOf };
