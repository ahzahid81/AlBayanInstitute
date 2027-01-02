import { Field, Input } from "./ui";
import { enWindow, toWindow } from "../lib/quizTime";

// Admin: the date a quiz is open, with its start and end time.
export default function QuizTimeFields({ value, onChange }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  const time = toWindow(value);
  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Field label="Date" className="col-span-2 sm:col-span-1"><Input type="date" value={value.date} onChange={set("date")} /></Field>
        <Field label="Opens at"><Input type="time" value={value.start} onChange={set("start")} /></Field>
        <Field label="Closes at"><Input type="time" value={value.end} onChange={set("end")} /></Field>
      </div>
      <p className="mt-1.5 text-xs text-gray-500">{time.opensAt ? `${enWindow(time)}, Bangladesh time` : "Choose the date. The quiz opens and closes by itself at these times."}</p>
    </div>
  );
}
