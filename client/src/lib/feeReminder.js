import { bnNum } from "./bangla";

// The WhatsApp fee reminder the office sends by hand. The wording is here.

const MONTHS_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const taka = (n) => `৳${bnNum(Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 }))}`;
const total = (items) => items.reduce((sum, i) => sum + i.dueAmount, 0);

// A wa.me link, or "" when the number can't be one. 01XXXXXXXXX is Bangladeshi;
// other countries need their code with + or 00.
export const whatsappTo = (number, text) => {
  const raw = String(number || "").replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d)).trim();
  const digits = raw.replace(/\D/g, "");
  const bd = digits.replace(/^(00)?(880)?0?/, "");
  let to = "";
  if (/^1[3-9]\d{8}$/.test(bd)) to = `880${bd}`;
  else if (/^(\+|00)/.test(raw) && /^[1-9]\d{8,14}$/.test(digits.replace(/^00/, ""))) to = digits.replace(/^00/, "");
  return to && `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
};

// What to ask for: everything due except fees the student already reported paying online.
export const payableItems = (s) => s.items.filter((i) => !i.waiting);

// "নভেম্বর, ডিসেম্বর ২০২৬, জানুয়ারি ২০২৭"
const monthList = (items) => {
  const years = {};
  items.forEach((i) => { (years[i.year] = years[i.year] || []).push(MONTHS_BN[i.month - 1]); });
  return Object.entries(years).map(([y, months]) => `${months.join(", ")} ${bnNum(y)}`).join(", ");
};

export const reminderText = (s, accounts = []) => {
  const items = payableItems(s);
  const courses = [...new Set(items.map((i) => i.courseName))];
  const lines = courses.flatMap((course) => {
    const mine = items.filter((i) => i.courseName === course);
    const fees = [...new Set(mine.map((i) => i.feeName))];
    return [`কোর্স: ${course}`, ...fees.map((fee) => {
      const rows = mine.filter((i) => i.feeName === fee);
      const months = monthList(rows.filter((i) => i.month));
      return `• ${fee}${months ? ` (${months})` : ""}: ${taka(total(rows))}`;
    })];
  });
  const bkash = accounts.find((a) => a.method === "bKash" && a.type === "Personal");
  return [
    "আসসালামু আলাইকুম।",
    "আল বায়ান ইনস্টিটিউট থেকে জানানো যাচ্ছে, নিচের ফি এখনো বাকি আছে।",
    "",
    `শিক্ষার্থী: ${s.nameBn || s.name} (${s.studentId})`,
    ...lines,
    `মোট বাকি: ${taka(total(items))}`,
    "",
    bkash
      ? `অনুগ্রহ করে অফিসে এসে অথবা বিকাশে (${bkash.number}, Send Money) ফি পরিশোধ করুন। বিকাশে পাঠালে TrxID আমাদের জানাবেন।`
      : "অনুগ্রহ করে অফিসে এসে ফি পরিশোধ করুন।",
    "ইতোমধ্যে পরিশোধ করে থাকলে আমাদের জানাবেন। জাযাকাল্লাহু খাইরান।",
  ].join("\n");
};
