const Payment = require("../models/Payment");
const OnlinePayment = require("../models/OnlinePayment");
const Order = require("../models/Order");
const { escapeRegex } = require("./http");

// One bKash / Nagad / Rocket transfer has one TrxID, so a TrxID may be used
// only once across fee receipts, payments sent from the portal and book orders.
// Cash, bank and cheque references are free text and are not checked.

const isMobileMoney = (method) => /bkash|nagad|rocket|বিকাশ|নগদ|রকেট/i.test(String(method || ""));
const cleanTrxId = (v) => String(v || "").replace(/\s+/g, "").toUpperCase();

// Matches the TrxID however it was typed before (small letters, spaces).
const trxRegex = (id) => new RegExp(`^\\s*${[...id].map(escapeRegex).join("\\s*")}\\s*$`, "i");

// Where a TrxID is already used, or null.
//   order / payment / online: the record being saved now, which does not count
//   bookedOnly: count only money that was already recorded as received
const findTrxUse = async (trxId, { order = null, payment = null, online: self = null, bookedOnly = false } = {}) => {
  const id = cleanTrxId(trxId);
  if (!id) return null;
  const transactionId = trxRegex(id);
  const [receipt, online, sale] = await Promise.all([
    Payment.findOne({ transactionId, isVoided: false, _id: { $ne: payment } }).select("receiptNo").lean(),
    // Approved ones are counted by their receipt.
    bookedOnly ? null : OnlinePayment.findOne({ transactionId, status: "Pending", _id: { $ne: self } }).select("studentId").lean(),
    // A canceled order whose money was never recorded does not block its TrxID.
    Order.findOne({
      transactionId,
      _id: { $ne: order },
      ...(bookedOnly ? { paymentStatus: { $ne: "Unverified" } } : { $or: [{ paymentStatus: { $ne: "Unverified" } }, { status: { $nin: ["Cancelled", "Returned"] } }] }),
    }).select("orderNo").lean(),
  ]);
  if (receipt) return { type: "receipt", label: `receipt ${receipt.receiptNo}` };
  if (online) return { type: "online", label: `a payment ${online.studentId} sent from the student portal. Approve it in Online Payments instead` };
  if (sale) return { type: "order", label: `book order ${sale.orderNo}` };
  return null;
};

// Message for office staff, who may see where the TrxID was used.
const trxUsedMessage = (trxId, use) => `TrxID ${cleanTrxId(trxId)} is already used in ${use.label}.`;

module.exports = { isMobileMoney, cleanTrxId, findTrxUse, trxUsedMessage };
