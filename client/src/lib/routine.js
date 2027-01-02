// The weekly routine is read from each batch's own days, time, room and teachers,
// so there is one place to change it: the batch.
import { bdDateInput, bdToday } from "../utils/bdTime";
import { WEEK_DAYS } from "../components/ui";

export const DAY_NAMES = {
  Sat: ["Saturday", "শনিবার"], Sun: ["Sunday", "রবিবার"], Mon: ["Monday", "সোমবার"], Tue: ["Tuesday", "মঙ্গলবার"],
  Wed: ["Wednesday", "বুধবার"], Thu: ["Thursday", "বৃহস্পতিবার"], Fri: ["Friday", "শুক্রবার"],
};

// Calendar days are "YYYY-MM-DD" strings, worked out in UTC so no time zone can shift them.
const addDays = (day, n) => { const d = new Date(`${day}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const dayText = (day, opts = { day: "numeric", month: "short", year: "numeric" }) => (day ? new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" }) : "");
export const dayRangeText = (from, to) => (from === to ? dayText(from, { weekday: "long", day: "numeric", month: "short", year: "numeric" }) : `${dayText(from, { day: "numeric", month: "short", ...(from.slice(0, 4) === to.slice(0, 4) ? {} : { year: "numeric" }) })} to ${dayText(to)}`);
export const dayCount = (from, to) => Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 864e5) + 1;

// This week, Saturday to Friday: [{ key: "Sat", date: "2027-01-02" }, ...]
export const thisWeek = (today = bdToday()) => {
  const start = addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 1) % 7));
  return WEEK_DAYS.map((key, i) => ({ key, date: addDays(start, i) }));
};

const byTime = (a, b) => (a.startTime || "99").localeCompare(b.startTime || "99") || String(a.name).localeCompare(String(b.name));
export const sortByTime = (batches) => [...batches].sort(byTime);

// An upcoming batch has no class before its start date.
export const startsLater = (b, date) => b.status === "Upcoming" && (!b.startDate || bdDateInput(b.startDate) > date);

export const holidayFor = (holidays, batchId, date) => holidays.find((h) => h.from <= date && h.to >= date && (!h.batches?.length || h.batches.some((x) => (x._id || x) === batchId)));
