import { useRef } from "react";
import { useReactToPrint } from "react-to-print";
import { CalendarOff, MapPin, Pencil, Printer, Users } from "lucide-react";
import { Button, cx, fmtTime, WEEK_DAYS } from "./ui";
import { bdDateInput, bdToday } from "../utils/bdTime";
import { DAY_NAMES, dayCount, dayRangeText, dayText, holidayFor, sortByTime, startsLater, thisWeek } from "../lib/routine";

const timeText = (b) => (b.startTime ? `${fmtTime(b.startTime)}${b.endTime ? ` – ${fmtTime(b.endTime)}` : ""}` : "Time not set");
const teacherText = (b) => (b.teachers || []).map((t) => t.name).filter(Boolean).join(", ");
const placeText = (b) => b.venue || (b.mode === "Online" ? "Online" : "");

function ClassCard({ b, holiday, onEdit }) {
  return (
    <div className={cx("rounded-xl border p-2.5 text-left", holiday ? "border-amber-200 bg-amber-50" : "border-indigo-100 bg-indigo-50/50")}>
      <div className="flex items-start justify-between gap-1">
        <p className={cx("text-xs font-bold", holiday ? "text-gray-400 line-through" : "text-indigo-700")}>{timeText(b)}</p>
        {onEdit && <button onClick={() => onEdit(b)} aria-label={`Change the routine of ${b.name}`} title="Change days, time or room" className="p-1 -m-1 rounded-md text-gray-400 hover:text-indigo-600"><Pencil className="w-3.5 h-3.5" /></button>}
      </div>
      <p className="mt-0.5 text-sm font-semibold leading-snug text-gray-900 break-words">{b.course?.name}</p>
      <p className="text-xs text-gray-600 break-words">{b.name}</p>
      {holiday ? <p className="mt-1 text-xs font-semibold text-amber-800 break-words">Holiday: {holiday.title}</p> : (
        <>
          {placeText(b) && <p className="mt-1 flex items-start gap-1 text-xs text-gray-600"><MapPin className="w-3 h-3 mt-0.5 flex-shrink-0 text-gray-400" /><span className="min-w-0 break-words">{placeText(b)}</span></p>}
          {teacherText(b) && <p className="flex items-start gap-1 text-xs text-gray-600"><Users className="w-3 h-3 mt-0.5 flex-shrink-0 text-gray-400" /><span className="min-w-0 break-words">{teacherText(b)}</span></p>}
        </>
      )}
    </div>
  );
}

// This week's classes, Saturday to Friday. onEdit is given to admins only.
export function WeekRoutine({ batches, holidays, onEdit }) {
  const today = bdToday();
  const sorted = sortByTime(batches);
  const week = thisWeek(today);
  const later = sorted.filter((b) => b.days?.length && startsLater(b, week[6].date));
  const noDays = sorted.filter((b) => !b.days?.length);
  return (
    <div>
      <div className="grid gap-3 lg:grid-cols-7 lg:gap-2">
        {week.map(({ key, date }) => {
          const classes = sorted.filter((b) => b.days?.includes(key) && !startsLater(b, date));
          const closed = holidays.find((h) => !h.batches?.length && h.from <= date && h.to >= date);
          return (
            <section key={key} className={cx("min-w-0 rounded-2xl border p-2.5", date === today ? "border-indigo-300 ring-2 ring-indigo-100" : "border-gray-200/70")}>
              <div className="flex items-baseline justify-between gap-2 lg:block">
                <h3 className="text-sm font-bold text-gray-900">{DAY_NAMES[key][0]} <span className="lg:block text-xs font-medium text-gray-500">{DAY_NAMES[key][1]}</span></h3>
                <p className="text-xs text-gray-500">{date === today && <b className="text-indigo-700">Today · </b>}{dayText(date, { day: "numeric", month: "short" })}</p>
              </div>
              {classes.length > 0 ? <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">{classes.map((b) => <ClassCard key={b._id} b={b} holiday={holidayFor(holidays, b._id, date)} onEdit={onEdit} />)}</div>
                : <p className={cx("mt-1 text-xs", closed ? "font-semibold text-amber-800" : "text-gray-400")}>{closed ? `Holiday: ${closed.title}` : "No class"}</p>}
            </section>
          );
        })}
      </div>
      {(later.length > 0 || noDays.length > 0) && (
        <ul className="mt-4 space-y-1.5 text-sm text-gray-600">
          {later.map((b) => <li key={b._id}><b>{b.course?.name} · {b.name}</b> {b.startDate ? `starts on ${dayText(bdDateInput(b.startDate))}` : "has not started yet"}: {b.days.join(", ")} · {timeText(b)}{onEdit && <EditLink b={b} onEdit={onEdit} text="Change" />}</li>)}
          {noDays.map((b) => <li key={b._id}><b>{b.course?.name} · {b.name}</b>: class days are not set yet.{onEdit && <EditLink b={b} onEdit={onEdit} text="Set them" />}</li>)}
        </ul>
      )}
    </div>
  );
}

const EditLink = ({ b, onEdit, text }) => <button onClick={() => onEdit(b)} className="ml-2 font-semibold text-indigo-600 hover:underline">{text}</button>;

// Coming holidays. A student in several batches is told which one a holiday is for.
export function HolidayList({ holidays, batches }) {
  const today = bdToday();
  if (!holidays.length) return <p className="text-sm text-gray-500">No holidays coming up.</p>;
  return (
    <ul className="divide-y divide-gray-100">
      {holidays.map((h) => {
        const only = batches.length > 1 && h.batches?.length ? batches.filter((b) => h.batches.includes(b._id)).map((b) => b.name) : [];
        const n = dayCount(h.from, h.to);
        return (
          <li key={h._id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center flex-shrink-0"><CalendarOff className="w-4 h-4" /></span>
            <div className="min-w-0 text-sm">
              <p className="font-semibold text-gray-900">{h.title}{h.from <= today && <span className="ml-2 text-xs font-semibold text-amber-700">Now</span>}</p>
              <p className="text-gray-600">{dayRangeText(h.from, h.to)}{n > 1 ? ` (${n} days)` : ""}</p>
              {only.length > 0 && <p className="text-xs text-gray-500">Only for {only.join(", ")}</p>}
              {h.note && <p className="text-xs text-gray-500 whitespace-pre-line">{h.note}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

const PRINT_CSS = `
@page { size: A4 landscape; margin: 10mm; }
@media print {
  html, body { background: #fff !important; }
  .routine-sheet * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .routine-sheet tr, .routine-sheet li { break-inside: avoid; }
}
`;
const CELL = "border border-gray-300 px-1.5 py-1.5 align-middle";

function RoutineSheet({ batches, holidays, ref }) {
  const rows = sortByTime(batches.filter((b) => b.days?.length));
  const names = (h) => h.batches.map((x) => x.name || batches.find((b) => b._id === x)?.name).filter(Boolean).join(", ");
  return (
    <div ref={ref} className="routine-sheet bg-white text-gray-900">
      <div className="flex items-center gap-4 border-b-4 border-[#B82025] pb-3">
        <img src="/AlBayanLogo.png" alt="" className="w-14 h-14 object-contain" />
        <div className="flex-1"><h1 className="text-2xl font-black text-[#B82025] leading-tight">Al Bayan Institute</h1><p className="text-xs text-gray-600">Learn Arabic and Islamic Shariah</p></div>
        <div className="text-right"><p className="text-xl font-bold">Class Routine <span className="font-semibold">/ ক্লাস রুটিন</span></p><p className="text-xs text-gray-600">Printed on {dayText(bdToday())}</p></div>
      </div>
      <table className="mt-4 w-full border-collapse text-[12px]">
        <thead><tr className="bg-[#B82025] text-white">
          <th className={`${CELL} text-left`}>Course and batch</th>
          {WEEK_DAYS.map((d) => <th key={d} className={`${CELL} text-center w-[8.5%]`}>{DAY_NAMES[d][0]}<span className="block text-[11px] font-medium">{DAY_NAMES[d][1]}</span></th>)}
          <th className={`${CELL} text-left w-[11%]`}>Room</th><th className={`${CELL} text-left w-[12%]`}>Teacher</th>
        </tr></thead>
        <tbody>{rows.map((b) => (
          <tr key={b._id}>
            <td className={CELL}><b>{b.course?.name}</b><span className="block text-gray-600">{b.name}</span>{startsLater(b, bdToday()) && b.startDate && <span className="block text-[11px] text-[#B82025]">Starts {dayText(bdDateInput(b.startDate))}</span>}</td>
            {WEEK_DAYS.map((d) => <td key={d} className={cx(CELL, "text-center", b.days.includes(d) && "bg-red-50 font-semibold")}>{b.days.includes(d) ? (b.startTime ? <>{fmtTime(b.startTime)}{b.endTime && <span className="block">to {fmtTime(b.endTime)}</span>}</> : "Class") : ""}</td>)}
            <td className={`${CELL} break-words`}>{placeText(b)}</td><td className={CELL}>{teacherText(b)}</td>
          </tr>
        ))}</tbody>
      </table>
      {holidays.length > 0 && (
        <div className="mt-4">
          <h2 className="text-sm font-bold text-[#B82025]">Holidays / ছুটি</h2>
          <ul className="mt-1 grid grid-cols-2 gap-x-8 gap-y-1 text-[12px]">{holidays.map((h) => <li key={h._id}><b>{h.title}</b>: {dayRangeText(h.from, h.to)}{h.batches?.length ? ` (only ${names(h)})` : ""}</li>)}</ul>
        </div>
      )}
    </div>
  );
}

export function PrintRoutine({ batches, holidays }) {
  const ref = useRef(null);
  const print = useReactToPrint({ contentRef: ref, documentTitle: "Al Bayan class routine", pageStyle: PRINT_CSS });
  return (
    <>
      <Button size="sm" variant="secondary" className="whitespace-nowrap" icon={Printer} onClick={print} disabled={!batches.some((b) => b.days?.length)}>Print routine</Button>
      <div className="hidden"><RoutineSheet ref={ref} batches={batches} holidays={holidays} /></div>
    </>
  );
}
