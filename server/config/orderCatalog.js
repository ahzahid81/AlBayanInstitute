// Books sold on the /order page. Keep in step with client/src/pages/public/OrderPage.jsx.
// The server recomputes every order total from this list, so a changed
// price in the browser can never change what is recorded.
const BOOKS = [
  { code: "k1", title: "কায়েদাতুল বায়ান কিডস-১", full: 230, d20: 184, d30: 161 },
  { code: "k2", title: "কায়েদাতুল বায়ান কিডস-২", full: 210, d20: 168, d30: 147 },
  { code: "k3", title: "কায়েদাতুল বায়ান কিডস-৩", full: 190, d20: 152, d30: 133 },
  { code: "k4", title: "কায়েদাতুল বায়ান কিডস-৪", full: 175, d20: 140, d30: 123 },
  { code: "tj", title: "তাজভীদুল বায়ান", full: 220, d20: 176, d30: 154 },
];

const DELIVERY = [
  { value: "সিলেট শহরের ভেতরে কুরিয়ার", fee: 60 },
  { value: "সিলেট শহরের বাইরে কুরিয়ার", fee: 120 },
  { value: "অফিস থেকে সংগ্রহ", fee: 0 },
];

const BULK = 10; // copies in total for the 30% price

const price = (qtyByCode, deliveryValue) => {
  const items = [];
  let copies = 0;
  BOOKS.forEach((b) => {
    const q = Math.max(0, Math.min(999, parseInt(qtyByCode[b.code], 10) || 0));
    if (q) {
      copies += q;
      items.push({ code: b.code, title: b.title, qty: q, fullPrice: b.full });
    }
  });
  const bulk = copies >= BULK;
  items.forEach((it) => {
    const b = BOOKS.find((x) => x.code === it.code);
    it.unitPrice = bulk ? b.d30 : b.d20;
  });
  const fullTotal = items.reduce((s, it) => s + it.qty * it.fullPrice, 0);
  const booksTotal = items.reduce((s, it) => s + it.qty * it.unitPrice, 0);
  const d = DELIVERY.find((x) => x.value === deliveryValue) || DELIVERY[0];
  const deliveryFee = copies ? d.fee : 0;
  return { items, copies, discountPercent: bulk ? 30 : 20, fullTotal, booksTotal, deliveryFee, total: booksTotal + deliveryFee, deliveryMethod: d.value };
};

module.exports = { BOOKS, DELIVERY, BULK, price };
