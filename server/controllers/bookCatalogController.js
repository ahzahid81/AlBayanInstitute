const BookCatalog = require("../models/BookCatalog");
const { removeStoredImage } = require("../utils/imageStore");
const { fail, wrap } = require("../utils/http");

// Admin: the books, their prices and the delivery charges used by the /order
// page, the home page and phone orders. Orders already placed keep the title
// and price they were made with.

const TEXT = ["title", "titleEn", "shortBn", "shortEn"];
const PRICES = { full: "printed price", d20: "price for 1-9 copies", d30: "price for 10 or more copies" };
const isTrue = (v) => v === true || v === "true";

const readBook = (body = {}, book = {}) => {
  const data = {};
  TEXT.forEach((k) => { if (body[k] !== undefined) data[k] = String(body[k]).trim().slice(0, 150); });
  if (!(data.title ?? book.title)) return { error: "Book name is required." };
  for (const [k, label] of Object.entries(PRICES)) {
    if (body[k] === undefined && book[k] !== undefined) continue;
    const n = Number(body[k]);
    if (String(body[k] ?? "").trim() === "" || !Number.isFinite(n) || n < 0) return { error: `Enter a valid ${label}.` };
    data[k] = n;
  }
  const p = { full: book.full, d20: book.d20, d30: book.d30, ...data };
  if (p.d20 > p.full || p.d30 > p.d20) return { error: "The discount prices cannot be higher than the normal price." };
  if (body.active !== undefined) data.active = isTrue(body.active);
  return { data };
};

const coverKey = (cover) => (String(cover || "").startsWith("/uploads/") ? cover.slice("/uploads/".length) : null);
// The upload is saved before the form is checked, so drop it again on an error.
const reject = async (req, res, status, message) => {
  if (req.file) await removeStoredImage(req.file);
  return fail(res, status, message);
};

const getCatalog = wrap(async (req, res) => {
  const { books, delivery } = await BookCatalog.getCatalog();
  res.json({ books, delivery });
});

const createBook = wrap(async (req, res) => {
  const { data, error } = readBook(req.body);
  if (error) return reject(req, res, 400, error);
  // The code is also the name of the quantity in an order, so it is made here
  // and can never clash with "name", "phone" and the other order fields.
  const book = { active: true, ...data, code: `bk${Date.now().toString(36)}`, cover: req.file ? `/uploads/books/${req.file.filename}` : "" };
  const catalog = await BookCatalog.getCatalog();
  catalog.books.push(book);
  await catalog.save();
  res.status(201).json({ success: true, message: "Book added." });
});

const updateBook = wrap(async (req, res) => {
  const catalog = await BookCatalog.getCatalog();
  const book = catalog.books.id(req.params.id);
  if (!book) return reject(req, res, 404, "Book not found.");
  const { data, error } = readBook(req.body, book.toObject());
  if (error) return reject(req, res, 400, error);
  const oldCover = book.cover;
  if (req.file) data.cover = `/uploads/books/${req.file.filename}`;
  book.set(data);
  await catalog.save();
  if (req.file && coverKey(oldCover)) await removeStoredImage({ storedKey: coverKey(oldCover) });
  res.json({ success: true, message: "Book saved." });
});

const deleteBook = wrap(async (req, res) => {
  const catalog = await BookCatalog.getCatalog();
  const book = catalog.books.id(req.params.id);
  if (!book) return fail(res, 404, "Book not found.");
  const { cover } = book;
  book.deleteOne();
  await catalog.save();
  if (coverKey(cover)) await removeStoredImage({ storedKey: coverKey(cover) });
  res.json({ success: true, message: "Book deleted." });
});

// body: { delivery: [{ value, fee }] }
const updateDelivery = wrap(async (req, res) => {
  const catalog = await BookCatalog.getCatalog();
  const fees = Array.isArray(req.body.delivery) ? req.body.delivery : [];
  for (const d of catalog.delivery) {
    const sent = fees.find((x) => x?.value === d.value);
    if (!sent) continue;
    const fee = Number(sent.fee);
    if (String(sent.fee ?? "").trim() === "" || !Number.isFinite(fee) || fee < 0) return fail(res, 400, "Enter a valid delivery charge.");
    d.fee = fee;
  }
  await catalog.save();
  res.json({ success: true, message: "Delivery charges saved." });
});

module.exports = { getCatalog, createBook, updateBook, deleteBook, updateDelivery };
