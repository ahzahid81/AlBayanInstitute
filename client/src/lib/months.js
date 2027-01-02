// Calendar months as "YYYY-MM", in Bangladesh time.
import { MONTHS, todayStr, toInputDate } from "../components/ui";

export const thisMonth = () => todayStr().slice(0, 7);
export const monthName = (m) => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
export const shiftMonth = (m, by) => {
  const n = Number(m.slice(0, 4)) * 12 + Number(m.slice(5)) - 1 + by;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}`;
};
// The date a new entry gets: today, or the last day of an earlier month.
export const entryDate = (m) => (m === thisMonth() ? todayStr() : `${m}-${String(new Date(Number(m.slice(0, 4)), Number(m.slice(5)), 0).getDate()).padStart(2, "0")}`);
export const monthOfDate = (d) => toInputDate(d).slice(0, 7);
