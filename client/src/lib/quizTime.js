import { bdDateInput, bdToday } from "../utils/bdTime";
import { bnNum } from "./bangla";

// Quiz times are Bangladesh times, whatever the device's own time zone is.
const TZ = "Asia/Dhaka";
export const DEFAULT_START = "16:00"; // 4:00 PM
export const DEFAULT_END = "22:00"; // 10:00 PM

const hhmm = (v) => new Date(v).toLocaleTimeString("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const nextDay = (date) => new Date(new Date(`${date}T00:00:00Z`).getTime() + 864e5).toISOString().slice(0, 10);

// Saved quiz time <-> the admin's date, start and end boxes.
export const toFields = (q) => (q?.opensAt && q?.closesAt
  ? { date: bdDateInput(q.opensAt), start: hhmm(q.opensAt), end: hhmm(q.closesAt) }
  : { date: "", start: DEFAULT_START, end: DEFAULT_END });
// An end at or before the start means after midnight, so the next day.
export const toWindow = ({ date, start, end }) => (date && start && end
  ? { opensAt: new Date(`${date}T${start}:00+06:00`).toISOString(), closesAt: new Date(`${end <= start ? nextDay(date) : date}T${end}:00+06:00`).toISOString() }
  : { opensAt: null, closesAt: null });
export const todayFields = () => ({ date: bdToday(), start: DEFAULT_START, end: DEFAULT_END });

export const phaseOf = (w, at = Date.now()) => {
  if (!w?.opensAt || !w?.closesAt) return "open";
  if (at < new Date(w.opensAt).getTime()) return "soon";
  return at < new Date(w.closesAt).getTime() ? "open" : "closed";
};

// English, for the admin: "Sat, 2 Jan 2027, 4:00 PM to 10:00 PM".
const enDay = (v) => new Date(v).toLocaleDateString("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short", year: "numeric" });
const enTime = (v) => new Date(v).toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
export const enWindow = (w) => `${enDay(w.opensAt)}, ${enTime(w.opensAt)} to ${enDay(w.opensAt) === enDay(w.closesAt) ? "" : `${enDay(w.closesAt)}, `}${enTime(w.closesAt)}`;

// Bangla, for students: "২ জানুয়ারি, বিকাল ৪:০০ থেকে রাত ১০:০০".
const MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const partOfDay = (h) => (h < 4 ? "রাত" : h < 6 ? "ভোর" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকাল" : h < 20 ? "সন্ধ্যা" : "রাত");
export const bnTime = (v) => {
  const [h, m] = hhmm(v).split(":");
  return `${partOfDay(Number(h))} ${bnNum(`${Number(h) % 12 || 12}:${m}`)}`;
};
const bnDay = (v) => { const [, m, d] = bdDateInput(v).split("-"); return `${bnNum(Number(d))} ${MONTHS[Number(m) - 1]}`; };
export const bnWindow = (w) => `${bnDay(w.opensAt)}, ${bnTime(w.opensAt)} থেকে ${bnDay(w.opensAt) === bnDay(w.closesAt) ? "" : `${bnDay(w.closesAt)}, `}${bnTime(w.closesAt)}`;
