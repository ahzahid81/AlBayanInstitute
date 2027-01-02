const XLSX = require("xlsx");
const Order = require("../models/Order");
const Income = require("../models/Income");
const Settings = require("../models/Settings");
const BookCatalog = require("../models/BookCatalog");
const { price, withExtraDiscount, BULK } = require("../config/orderCatalog");
const { fail, wrap, pick, escapeRegex } = require("../utils/http");
const { isMobileMoney, cleanTrxId, findTrxUse, trxUsedMessage } = require("../utils/trxId");
const { dayStart, dayEnd } = require("../utils/dayRange");
const { alertOrder } = require("../services/emailAlerts");

const makeOrderNo = () => {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `AB-${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
};

// =====================================================
// PUBLIC: place an order from the /order page
// =====================================================
const createOrder = wrap(async (req, res) => {
  const b = req.body || {};
  const txt = (v, n = 120) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, n) : "");
  const name = txt(b.name);
  const phone = txt(b.phone, 30).replace(/[^\d]/g, "");
  const address = txt(b.address, 400);
  if (!name) return fail(res, 400, "Name is required.");
  if (phone.length < 11) return fail(res, 400, "A valid mobile number is required.");
  if (address.length < 5) return fail(res, 400, "Address is required.");

  // Books hidden a moment ago still count: the customer may have paid already.
  const catalog = await BookCatalog.getCatalog();
  const qty = {};
  catalog.books.forEach((bk) => { qty[bk.code] = b[bk.code] ?? b.items?.[bk.code] ?? 0; });
  const calc = price(qty, b.delivery, catalog);
  if (!calc.copies) return fail(res, 400, "Please choose at least one book.");

  let orderNo = txt(b.order_id || b.orderNo, 40).replace(/[^\w-]/g, "") || makeOrderNo();
  if (await Order.exists({ orderNo })) {
    // Same order sent twice (double click / retry): return the existing one.
    const existing = await Order.findOne({ orderNo }).lean();
    if (existing.phone === phone) return res.status(200).json({ success: true, orderNo, duplicate: true });
    orderNo = makeOrderNo();
  }

  // One bKash payment pays for one order. The page shows its own message for this code.
  const transactionId = cleanTrxId(txt(b.trx, 60));
  if (isMobileMoney(b.payment) && (await findTrxUse(transactionId))) {
    return fail(res, 409, "This TrxID was already used for another payment. Please check it, or call the office.", { code: "TRX_USED" });
  }

  // The page was open while the admin changed a price: tell the office.
  const seenTotal = Number(b.total) || 0;
  const seen = seenTotal && seenTotal !== calc.total ? `. The customer saw a total of ৳${seenTotal}` : "";

  const order = await Order.create({
    orderNo,
    lang: b.lang === "en" ? "en" : "bn",
    customerType: txt(b.type, 60),
    institution: txt(b.institution, 200),
    name,
    phone,
    address,
    deliveryMethod: calc.deliveryMethod,
    items: calc.items,
    copies: calc.copies,
    discountPercent: calc.discountPercent,
    fullTotal: calc.fullTotal,
    booksTotal: calc.booksTotal,
    deliveryFee: calc.deliveryFee,
    total: calc.total,
    paymentMethod: txt(b.payment, 60),
    payer: txt(b.payer, 60),
    transactionId,
    note: txt(b.note, 1000),
    source: txt(b.source, 80) || "website",
    history: [{ status: "New", note: `Order placed on the website${seen}` }],
  });
  alertOrder(order);
  res.status(201).json({ success: true, orderNo: order.orderNo, total: order.total });
});

// =====================================================
// ADMIN
// =====================================================
// An order typed in by the office (phone, WhatsApp, walk-in). Prices follow the
// website; only an admin may take more off with an extra discount.
const OFFICE_PICKUP = /অফিস/;
const createOfficeOrder = wrap(async (req, res) => {
  const b = req.body || {};
  const txt = (v, n = 120) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, n) : "");
  const name = txt(b.name);
  const phone = txt(b.phone, 30).replace(/[^\d]/g, "");
  if (!name) return fail(res, 400, "Name is required.");
  if (phone.length < 11) return fail(res, 400, "A valid mobile number is required.");

  const catalog = await BookCatalog.getCatalog();
  let calc = price(b.qty && typeof b.qty === "object" ? b.qty : {}, b.delivery, { books: catalog.books.filter((bk) => bk.active), delivery: catalog.delivery });
  if (!calc.copies) return fail(res, 400, "Please choose at least one book.");
  const address = txt(b.address, 400) || (OFFICE_PICKUP.test(calc.deliveryMethod) ? calc.deliveryMethod : "");
  if (address.length < 5) return fail(res, 400, "Address is required.");

  if (Number(b.discount?.value || 0) !== 0 && req.user.role !== "admin") return fail(res, 403, "Only an admin can give an extra discount.");
  try {
    calc = withExtraDiscount(calc, b.discount);
  } catch (e) {
    return fail(res, e.status || 400, e.message);
  }

  const paymentMethod = txt(b.payment, 60);
  let transactionId = txt(b.trx, 60);
  if (isMobileMoney(paymentMethod)) {
    transactionId = cleanTrxId(transactionId);
    const use = await findTrxUse(transactionId);
    if (use) return fail(res, 409, trxUsedMessage(transactionId, use));
  }

  const order = await Order.create({
    ...calc,
    orderNo: makeOrderNo(),
    institution: txt(b.institution, 200),
    name,
    phone,
    address,
    paymentMethod,
    transactionId,
    note: txt(b.note, 1000),
    source: "office",
    history: [{ status: "New", note: `Order created in the office${discountText(calc)}`, by: req.user._id }],
  });
  alertOrder(order);
  res.status(201).json({ success: true, message: "Order created.", order });
});

// For the order history: ". Extra discount 10% (৳50): old student"
const discountText = (o) => (o.extraDiscount
  ? `. Extra discount ${o.extraDiscountType === "percent" ? `${o.extraDiscountValue}% (৳${o.extraDiscount})` : `৳${o.extraDiscount}`}${o.extraDiscountNote ? `: ${o.extraDiscountNote}` : ""}`
  : "");

const listFilter = (q) => {
  const filter = {};
  if (q.status) filter.status = { $in: String(q.status).split(",") };
  if (q.paymentStatus) filter.paymentStatus = q.paymentStatus;
  if (q.from || q.to) {
    filter.createdAt = {};
    if (q.from) filter.createdAt.$gte = dayStart(q.from);
    if (q.to) filter.createdAt.$lte = dayEnd(q.to);
  }
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), "i");
    filter.$or = [{ orderNo: rx }, { name: rx }, { phone: rx }, { institution: rx }, { transactionId: rx }, { trackingNo: rx }];
  }
  if (q.ids) filter._id = { $in: String(q.ids).split(",") };
  return filter;
};

const getOrders = wrap(async (req, res) => {
  const orders = await Order.find(listFilter(req.query)).sort({ createdAt: -1 }).limit(Number(req.query.limit) || 1000).lean();
  const stats = await Order.aggregate([
    { $group: { _id: "$status", n: { $sum: 1 }, total: { $sum: "$total" }, copies: { $sum: "$copies" } } },
  ]);
  res.json({ orders, stats });
});

const getOrder = wrap(async (req, res) => {
  const order = await Order.findById(req.params.id).populate("history.by", "name").lean();
  if (!order) return fail(res, 404, "Order not found.");
  res.json(order);
});

const TIMESTAMP = { Shipped: "shippedAt", Delivered: "deliveredAt" };

const applyStatus = (order, status, note, userId) => {
  if (!Order.STATUSES.includes(status)) throw Object.assign(new Error("Invalid status."), { status: 400 });
  if (status === order.status) return;
  order.status = status;
  if (TIMESTAMP[status]) order[TIMESTAMP[status]] = new Date();
  order.history.push({ status, note: note || "", by: userId || null });
};

const updateOrder = wrap(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return fail(res, 404, "Order not found.");
  const data = pick(req.body, ["name", "phone", "address", "institution", "courier", "trackingNo", "codAmount", "weightKg", "adminNote", "note"]);
  Object.assign(order, data);
  if (req.body.status) {
    try {
      applyStatus(order, req.body.status, req.body.statusNote, req.user?._id);
    } catch (e) {
      return fail(res, e.status || 400, e.message);
    }
  }
  await order.save();
  res.json({ success: true, order });
});

// Admin: change the books, delivery or payment details of an order whose money
// is not recorded yet. Books already in the order keep the price the customer
// was given, unless the order moves into or out of the 10-copy discount.
const updateOrderItems = wrap(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return fail(res, 404, "Order not found.");
  if (order.paymentStatus !== "Unverified") return fail(res, 400, "The payment is already recorded, so the books and payment details cannot be changed.");
  if (["Cancelled", "Returned"].includes(order.status)) return fail(res, 400, "This order is closed.");

  const catalog = await BookCatalog.getCatalog();
  const old = Object.fromEntries(order.items.map((i) => [i.code, i]));
  // A book deleted from the list can stay in the order it was bought in.
  const gone = order.items.filter((i) => !catalog.books.some((bk) => bk.code === i.code)).map((i) => ({ code: i.code, title: i.title, full: i.fullPrice, d20: i.unitPrice, d30: i.unitPrice }));
  const delivery = catalog.delivery.map((d) => ({ value: d.value, fee: d.value === order.deliveryMethod ? order.deliveryFee : d.fee }));
  if (!delivery.some((d) => d.value === order.deliveryMethod)) delivery.push({ value: order.deliveryMethod, fee: order.deliveryFee });
  const wasBulk = order.copies >= BULK;
  const sent = req.body.qty && typeof req.body.qty === "object" ? req.body.qty : Object.fromEntries(order.items.map((i) => [i.code, i.qty]));
  const books = [...catalog.books.map((bk) => {
    const o = old[bk.code];
    if (!o) return bk;
    return { code: bk.code, title: o.title, full: o.fullPrice, d20: wasBulk ? bk.d20 : o.unitPrice, d30: wasBulk ? o.unitPrice : bk.d30 };
  }), ...gone];
  let calc = price(sent, req.body.delivery || order.deliveryMethod, { books, delivery });
  if (!calc.copies) return fail(res, 400, "Please keep at least one book.");
  // An extra discount already given stays, unless a new one is sent.
  const hadDiscount = discountText(order);
  try {
    calc = withExtraDiscount(calc, req.body.discount || { type: order.extraDiscountType, value: order.extraDiscountValue, note: order.extraDiscountNote });
  } catch (e) {
    return fail(res, e.status || 400, e.message);
  }

  const pay = pick(req.body, ["paymentMethod", "payer", "transactionId"]);
  Object.assign(order, pay);
  if (isMobileMoney(order.paymentMethod)) {
    order.transactionId = cleanTrxId(order.transactionId);
    if (order.isModified("transactionId") || order.isModified("paymentMethod")) {
      const use = await findTrxUse(order.transactionId, { order: order._id });
      if (use) return fail(res, 409, trxUsedMessage(order.transactionId, use));
    }
  }
  const before = order.total;
  Object.assign(order, calc);
  const discountNote = discountText(calc) === hadDiscount ? "" : discountText(calc) || ". Extra discount removed";
  order.history.push({ status: order.status, note: `${before === calc.total ? "Order details edited" : `Order edited: total ৳${before} to ৳${calc.total}`}${discountNote}`, by: req.user?._id || null });
  await order.save();
  res.json({ success: true, message: "Order updated.", order });
});

const bulkStatus = wrap(async (req, res) => {
  const { ids = [], status, courier } = req.body;
  if (!ids.length) return fail(res, 400, "No orders selected.");
  const orders = await Order.find({ _id: { $in: ids } });
  for (const o of orders) {
    if (courier) o.courier = courier;
    applyStatus(o, status, "Bulk update", req.user?._id);
    await o.save();
  }
  res.json({ success: true, message: `${orders.length} order(s) updated.` });
});

// Verify the customer's payment and book it as institute income.
const verifyPayment = wrap(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return fail(res, 404, "Order not found.");
  if (order.paymentStatus === "Verified") return fail(res, 400, "Payment is already verified.");
  // Orders placed before the TrxID check may share one: record its money only once.
  if (isMobileMoney(order.paymentMethod)) {
    const use = await findTrxUse(order.transactionId, { order: order._id, bookedOnly: true });
    if (use) return fail(res, 409, trxUsedMessage(order.transactionId, use));
  }
  const settings = await Settings.getSettings();
  const accountFor = (method) => {
    const m = String(method || "");
    if (/বিকাশ|bkash/i.test(m)) return "bKash";
    if (/ব্যাংক|bank/i.test(m)) return "Bank";
    return settings.paymentMethods?.[0] || "Cash";
  };
  const account = String(req.body.account || "").trim() || accountFor(order.paymentMethod);
  const amount = Number(req.body.amount ?? order.total) || 0;

  const income = await Income.create({
    account,
    category: "Book Sales",
    description: `Book order ${order.orderNo} — ${order.name} (${order.copies} copies)`,
    amount,
    date: new Date(),
    receivedFrom: order.name,
    voucherNo: order.orderNo,
    academicSession: settings.currentSession,
    createdBy: req.user?._id,
  });
  order.paymentStatus = "Verified";
  order.paidAccount = account;
  order.income = income._id;
  if (order.status === "New") applyStatus(order, "Confirmed", `Payment verified (${account})`, req.user?._id);
  else order.history.push({ status: order.status, note: `Payment verified (${account})`, by: req.user?._id });
  await order.save();
  res.json({ success: true, message: "Payment verified and recorded as income.", order });
});

// Cancel / return: reverses the income entry if the money is refunded.
const refundOrder = wrap(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return fail(res, 404, "Order not found.");
  if (order.income) await Income.findByIdAndDelete(order.income);
  order.income = null;
  if (order.paymentStatus === "Verified") order.paymentStatus = "Refunded";
  applyStatus(order, req.body.status === "Returned" ? "Returned" : "Cancelled", req.body.note || "Refunded", req.user?._id);
  await order.save();
  res.json({ success: true, message: "Order canceled and income reversed.", order });
});

const deleteOrder = wrap(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return fail(res, 404, "Order not found.");
  if (order.paymentStatus === "Verified") return fail(res, 400, "Refund / cancel a verified order instead of deleting it.");
  await order.deleteOne();
  res.json({ success: true });
});

// Excel export (courier bulk upload or records). Same filters as the list.
const exportOrders = wrap(async (req, res) => {
  const orders = await Order.find(listFilter(req.query)).sort({ createdAt: -1 }).lean();
  const rows = orders.map((o) => ({
    "Order No": o.orderNo,
    Date: new Date(o.createdAt).toLocaleDateString("en-GB"),
    "Recipient Name": o.institution ? `${o.name} (${o.institution})` : o.name,
    "Recipient Phone": o.phone,
    "Recipient Address": o.address,
    Items: o.items.map((i) => `${i.title} x${i.qty}`).join(", "),
    Copies: o.copies,
    "Books (Tk)": o.booksTotal,
    "Extra Discount (Tk)": o.extraDiscount || 0,
    "Delivery (Tk)": o.deliveryFee,
    "Total (Tk)": o.total,
    "COD Amount": o.codAmount || 0,
    "Weight (kg)": o.weightKg || "",
    Payment: o.paymentMethod,
    TrxID: o.transactionId,
    "Payment Status": o.paymentStatus,
    Status: o.status,
    Courier: o.courier,
    "Tracking No": o.trackingNo,
    Note: o.note,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Orders");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="orders-${Date.now()}.xlsx"`);
  res.send(buf);
});

const getCatalog = wrap(async (req, res) => {
  const { books, delivery } = await BookCatalog.getCatalog();
  res.json({ books: books.filter((b) => b.active), delivery, statuses: Order.STATUSES });
});

module.exports = { createOrder, createOfficeOrder, getOrders, getOrder, updateOrder, updateOrderItems, bulkStatus, verifyPayment, refundOrder, deleteOrder, exportOrders, getCatalog };

// Public: track orders by mobile number or by order number; either one is enough.
// Anyone who knows the number can look, so the answer leaves out the name,
// phone, address, note, amounts and payment details.
const TRACK_LIMIT = 10;
const trackOrder = wrap(async (req, res) => {
  const { q, orderNo, phone } = req.query;
  const text = String(q || orderNo || phone || "").trim().slice(0, 60);
  const digits = text.replace(/[^\d]/g, "");
  const code = text.replace(/[^a-z\d]/gi, "");
  // Spaces and dashes do not matter, in what was typed or in what was saved.
  const loose = (s) => [...s].join("[\\s-]*");

  let filter;
  if (!/[a-z]/i.test(text) && /^(0?0?880|0)?1[3-9]\d{8}$/.test(digits)) {
    filter = { phone: new RegExp(`^\\+?(0?0?880|0)?[\\s-]*${loose(digits.slice(-10))}$`) };
  } else if (/[a-z]/i.test(code) && code.length >= 8) {
    filter = { orderNo: new RegExp(`^${loose(code)}$`, "i") };
  } else {
    return fail(res, 400, "Enter the mobile number or the order number.");
  }
  const found = await Order.find(filter).sort({ createdAt: -1 }).limit(TRACK_LIMIT).lean();
  if (!found.length) return fail(res, 404, "No order found.");
  res.json({
    orders: found.map((o) => ({
      orderNo: o.orderNo,
      createdAt: o.createdAt,
      items: (o.items || []).map((i) => ({ title: i.title, qty: i.qty })),
      status: o.status,
      pickup: /অফিস/.test(o.deliveryMethod) || o.courier === "Office pickup",
      courier: o.courier,
      trackingNo: o.trackingNo,
      shippedAt: o.shippedAt,
      deliveredAt: o.deliveredAt,
    })),
  });
});

module.exports.trackOrder = trackOrder;
