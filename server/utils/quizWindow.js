// The time a quiz is open (for example 4:00 PM to 8:00 PM). A quiz opens and
// closes by itself. A quiz without a time is open whenever it is published.
const ms = (d) => new Date(d).getTime();

const phaseOf = (w, at = Date.now()) => {
  if (!w?.opensAt || !w?.closesAt) return "open";
  if (at < ms(w.opensAt)) return "soon";
  return at < ms(w.closesAt) ? "open" : "closed";
};

// The time that counts for one student: the quiz's own, or the one the admin
// gave with another try. An open time wins, then the next one to open.
const windowFor = (quiz, retry) => {
  const own = { opensAt: quiz.opensAt || null, closesAt: quiz.closesAt || null };
  if (!retry?.opensAt || !retry?.closesAt) return own;
  const extra = { opensAt: retry.opensAt, closesAt: retry.closesAt };
  for (const phase of ["open", "soon"]) {
    const fit = [own, extra].filter((w) => phaseOf(w) === phase);
    if (fit.length === 2) return phase === "open" ? (own.closesAt && ms(extra.closesAt) > ms(own.closesAt) ? extra : own) : ms(extra.opensAt) < ms(own.opensAt) ? extra : own;
    if (fit.length) return fit[0];
  }
  return ms(extra.closesAt) > ms(own.closesAt) ? extra : own;
};

// Reads { opensAt, closesAt } sent by the admin.
const readWindow = (body = {}) => {
  const opensAt = new Date(body.opensAt || NaN);
  const closesAt = new Date(body.closesAt || NaN);
  if (Number.isNaN(opensAt.getTime()) || Number.isNaN(closesAt.getTime())) return { error: "Choose the date, the start time and the end time" };
  if (closesAt <= opensAt) return { error: "The end time must be after the start time" };
  return { opensAt, closesAt };
};

// "২ জানুয়ারি, বিকাল ৪:০০" in Bangladesh time (the server runs in Asia/Dhaka).
const MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const bnNum = (n) => String(n).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
const partOfDay = (h) => (h < 4 ? "রাত" : h < 6 ? "ভোর" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকাল" : h < 20 ? "সন্ধ্যা" : "রাত");
const bnTime = (v) => { const d = new Date(v); return `${partOfDay(d.getHours())} ${bnNum(`${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`)}`; };
const bnDay = (v) => { const d = new Date(v); return `${bnNum(d.getDate())} ${MONTHS[d.getMonth()]}`; };
const bnWindow = (w) => `${bnDay(w.opensAt)}, ${bnTime(w.opensAt)} থেকে ${bnDay(w.opensAt) === bnDay(w.closesAt) ? "" : `${bnDay(w.closesAt)}, `}${bnTime(w.closesAt)}`;

module.exports = { phaseOf, windowFor, readWindow, bnTime, bnDay, bnWindow };
