import { Field, Input, cx, money } from "../../components/ui";

const QUICK = { percent: [5, 10, 15, 20], amount: [50, 100, 200, 500] };

// An admin's extra discount: { type: "percent" | "amount", value, note }
export default function DiscountFields({ value, onChange, error }) {
  const set = (x) => onChange({ ...value, ...x });
  const chip = (on) => cx("px-3 py-1.5 rounded-lg text-sm font-semibold transition", on ? "bg-white text-indigo-700 shadow-sm ring-1 ring-gray-200" : "text-gray-600 hover:text-gray-900");
  return (
    <div className="rounded-xl bg-emerald-50/60 ring-1 ring-emerald-100 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-gray-900">Extra discount <span className="font-normal text-gray-500">(on the books)</span></p>
        <div className="flex gap-1 p-1 bg-gray-100 rounded-xl">
          {[["percent", "% Percent"], ["amount", "৳ Taka"]].map(([type, label]) => (
            <button key={type} type="button" aria-pressed={value.type === type} className={chip(value.type === type)} onClick={() => value.type !== type && set({ type, value: "" })}>{label}</button>
          ))}
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label={value.type === "percent" ? "Discount (%)" : "Discount (৳)"}>
          <Input type="number" min="0" max={value.type === "percent" ? 100 : undefined} step={value.type === "percent" ? "any" : "1"} placeholder="0" value={value.value} onChange={(e) => set({ value: e.target.value })} />
        </Field>
        <Field label="Reason (optional)"><Input value={value.note} maxLength={200} placeholder="Madrasa order, old student" onChange={(e) => set({ note: e.target.value })} /></Field>
      </div>
      <div className="flex flex-wrap gap-2">
        {QUICK[value.type].map((n) => (
          <button key={n} type="button" onClick={() => set({ value: n })} className={cx("px-3 py-1 rounded-full text-xs font-semibold ring-1 transition", Number(value.value) === n ? "bg-emerald-600 text-white ring-emerald-600" : "bg-white text-gray-700 ring-gray-200 hover:ring-emerald-400")}>{value.type === "percent" ? `${n}%` : money(n)}</button>
        ))}
        {Number(value.value) !== 0 && <button type="button" onClick={() => set({ value: "", note: "" })} className="px-3 py-1 text-xs font-semibold text-gray-500 hover:text-red-600">Remove</button>}
      </div>
      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
    </div>
  );
}
