// Starting list of the books sold on the /order page. After the first run the
// list lives in the database (models/BookCatalog.js) and the admin changes it
// in Book Orders > Books and Prices, so editing this file does not change a
// website that is already running.
const BOOKS = [
  { code: "k1", title: "কায়েদাতুল বায়ান কিডস-১", titleEn: "Qayedatul Bayan Kids 1", shortBn: "কিডস-১", shortEn: "Kids 1", cover: "/order/k1.jpg", full: 230, d20: 184, d30: 161 },
  { code: "k2", title: "কায়েদাতুল বায়ান কিডস-২", titleEn: "Qayedatul Bayan Kids 2", shortBn: "কিডস-২", shortEn: "Kids 2", cover: "/order/k2.jpg", full: 210, d20: 168, d30: 147 },
  { code: "k3", title: "কায়েদাতুল বায়ান কিডস-৩", titleEn: "Qayedatul Bayan Kids 3", shortBn: "কিডস-৩", shortEn: "Kids 3", cover: "/order/k3.jpg", full: 190, d20: 152, d30: 133 },
  { code: "k4", title: "কায়েদাতুল বায়ান কিডস-৪", titleEn: "Qayedatul Bayan Kids 4", shortBn: "কিডস-৪", shortEn: "Kids 4", cover: "/order/k4.jpg", full: 175, d20: 140, d30: 123 },
  { code: "tj", title: "তাজভীদুল বায়ান", titleEn: "Tajweedul Bayan", shortBn: "তাজভীদুল বায়ান", shortEn: "Tajweedul Bayan", cover: "/order/tj.jpg", full: 220, d20: 176, d30: 154 },
];

const DELIVERY = [
  { value: "সিলেট শহরের ভেতরে কুরিয়ার", fee: 60 },
  { value: "সিলেট শহরের বাইরে কুরিয়ার", fee: 120 },
  { value: "অফিস থেকে সংগ্রহ", fee: 0 },
];

const BULK = 10; // copies in total for the 30% price

// The server works out every order total from the saved list, so a changed
// price in the browser can never change what is recorded.
const price = (qtyByCode, deliveryValue, { books, delivery }) => {
  const items = [];
  let copies = 0;
  books.forEach((b) => {
    const q = Math.max(0, Math.min(999, parseInt(qtyByCode[b.code], 10) || 0));
    if (q) {
      copies += q;
      items.push({ code: b.code, title: b.title, qty: q, fullPrice: b.full });
    }
  });
  const bulk = copies >= BULK;
  items.forEach((it) => {
    const b = books.find((x) => x.code === it.code);
    it.unitPrice = bulk ? b.d30 : b.d20;
  });
  const fullTotal = items.reduce((s, it) => s + it.qty * it.fullPrice, 0);
  const booksTotal = items.reduce((s, it) => s + it.qty * it.unitPrice, 0);
  const d = delivery.find((x) => x.value === deliveryValue) || delivery[0];
  const deliveryFee = copies ? d.fee : 0;
  return { items, copies, discountPercent: bulk ? 30 : 20, fullTotal, booksTotal, deliveryFee, total: booksTotal + deliveryFee, deliveryMethod: d.value };
};

// An admin's extra discount on the books (never on delivery), on top of price().
// extra: { type: "percent" | "amount", value, note }. No value means no discount.
const withExtraDiscount = (calc, extra) => {
  const bad = (message) => Object.assign(new Error(message), { status: 400 });
  const value = Number(extra?.value || 0);
  if (!Number.isFinite(value) || value < 0) throw bad("Enter a valid discount.");
  if (!value) return { ...calc, extraDiscountType: "", extraDiscountValue: 0, extraDiscount: 0, extraDiscountNote: "" };
  if (!["percent", "amount"].includes(extra.type)) throw bad("Choose percent or taka for the discount.");
  if (extra.type === "percent" && value > 100) throw bad("The discount cannot be more than 100%.");
  const extraDiscount = Math.round(extra.type === "percent" ? (calc.booksTotal * value) / 100 : value);
  if (extraDiscount > calc.booksTotal) throw bad(`The discount cannot be more than the price of the books (৳${calc.booksTotal}).`);
  return {
    ...calc,
    extraDiscountType: extra.type,
    extraDiscountValue: value,
    extraDiscount,
    extraDiscountNote: String(extra.note || "").trim().slice(0, 200),
    total: calc.booksTotal - extraDiscount + calc.deliveryFee,
  };
};

module.exports = { BOOKS, DELIVERY, BULK, price, withExtraDiscount };
