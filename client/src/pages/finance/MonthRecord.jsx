// One month of the account book: what came in, what went out and what is left.
import { useState } from "react";
import { ChevronLeft, ChevronRight, Copy, Save } from "lucide-react";
import api from "../../services/api";
import { Card, Button, Modal, Field, Input, Select, ErrorBox, cx, money, errMsg } from "../../components/ui";
import { thisMonth, monthName, shiftMonth, entryDate } from "../../lib/months";


function Line({ label, value, sign = "", cls = "text-gray-900", strong }) {
  return (
    <div className={cx("flex items-baseline justify-between gap-4", strong ? "pt-3 border-t border-gray-200" : "")}>
      <span className={strong ? "text-base font-bold text-gray-900" : "text-sm text-gray-600"}>{label}</span>
      <span className={cx("tabular-nums whitespace-nowrap", strong ? "text-3xl font-bold tracking-tight" : "text-base font-semibold", cls)}>{sign}{money(value)}</span>
    </div>
  );
}

export function MonthSummary({ month, onMonth, data, loading, error, onRetry, onCopy }) {
  const ready = data?.month === month;
  const t = data?.totals || {};
  const before = data?.previous;
  const cats = data?.expenseByCategory || [];
  const top = cats[0]?.amount || 1;
  return (
    <Card className="mb-5" title="Month by month"
      actions={<>
        <Button size="sm" variant="secondary" icon={ChevronLeft} aria-label="Previous month" onClick={() => onMonth(shiftMonth(month, -1))} />
        <b className="min-w-32 text-center text-sm text-gray-900">{monthName(month)}</b>
        <Button size="sm" variant="secondary" icon={ChevronRight} aria-label="Next month" disabled={month >= thisMonth()} onClick={() => onMonth(shiftMonth(month, 1))} />
      </>}>
      {error ? <ErrorBox error={error} onRetry={onRetry} /> : !ready ? <p className="py-10 text-center text-sm text-gray-500">Loading {monthName(month)}...</p> : (
        <div className={cx("grid md:grid-cols-2 gap-x-10 gap-y-6 transition-opacity", loading && "opacity-60")}>
          <div className="space-y-3">
            <Line label="Student fees" value={t.feeIncome} cls="text-emerald-700" />
            <Line label="Other income" value={t.otherIncome} sign="+ " cls="text-emerald-700" />
            <Line label="Expenses" value={t.expense} sign="− " cls="text-red-600" />
            <Line strong label={t.left < 0 ? "Short this month" : "Left this month"} value={Math.abs(t.left)} cls={t.left < 0 ? "text-red-600" : "text-emerald-700"} />
            <p className="text-xs text-gray-500">
              {monthName(before.month)}: {before.totals.left < 0 ? "short by" : "left"} {money(Math.abs(before.totals.left))}.
              {t.transferCharges > 0 && ` Transfer charges of ${money(t.transferCharges)} are not counted here.`}
            </p>
          </div>
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-sm font-semibold text-gray-900">Where the money went</h3>
              {before.expenses.length > 0 && <Button size="sm" variant="soft" icon={Copy} onClick={onCopy}>Copy last month&apos;s costs</Button>}
            </div>
            {!cats.length ? <p className="py-4 text-sm text-gray-500">No expenses recorded for {monthName(month)} yet.</p> : (
              <ul className="space-y-2.5">
                {cats.map((c) => (
                  <li key={c.name}>
                    <div className="flex justify-between gap-3 text-sm"><span className="text-gray-700">{c.name}</span><b className="tabular-nums text-gray-900">{money(c.amount)}</b></div>
                    <div className="mt-1 h-1.5 rounded-full bg-gray-100" aria-hidden="true"><div className="h-full rounded-full bg-red-400" style={{ width: `${Math.max(2, (c.amount / top) * 100)}%` }} /></div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

// Costs that normally come back every month start ticked.
const REGULAR = ["Salary", "Rent", "Utilities"];
const sameCost = (e) => [e.category, e.paidTo, e.description].map((x) => String(x || "").trim().toLowerCase()).join("|");

// Copies last month's expenses into this month; the amounts can be changed first.
export function CopyCostsModal({ data, methods, onClose, onSaved }) {
  const [rows, setRows] = useState(() => {
    const have = data.expenses.map(sameCost);
    return data.previous.expenses.map((e) => {
      const at = have.indexOf(sameCost(e));
      if (at >= 0) have.splice(at, 1);
      return { ...e, done: at >= 0, on: at < 0 && REGULAR.includes(e.category) };
    });
  });
  const [date, setDate] = useState(entryDate(data.month));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const chosen = rows.filter((r) => r.on && !r.done);
  const total = chosen.reduce((s, r) => s + Number(r.amount || 0), 0);
  const set = (id, change) => setRows((list) => list.map((r) => (r._id === id ? { ...r, ...change } : r)));

  const save = async () => {
    if (chosen.some((r) => !(Number(r.amount) > 0))) { setError("Every ticked cost needs an amount above 0."); return; }
    if (!date.startsWith(data.month) || date > entryDate(data.month)) { setError(`Choose a date in ${monthName(data.month)}, not in the future.`); return; }
    setBusy(true);
    setError("");
    let saved = 0;
    try {
      // One at a time, because each expense takes the next voucher number.
      for (const r of chosen) {
        await api.post("/statement/expense", { account: r.account, category: r.category, description: r.description, paidTo: r.paidTo, amount: r.amount, date, course: r.course || null, batch: r.batch || null });
        set(r._id, { done: true, on: false });
        saved += 1;
      }
      onSaved(saved, date, true);
    } catch (e) {
      setError(`${saved ? `${saved} saved, then it stopped. ` : ""}${errMsg(e)}`);
      if (saved) onSaved(saved, date, false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open wide onClose={busy ? undefined : onClose} title={`Copy costs from ${monthName(data.previous.month)} to ${monthName(data.month)}`}
      footer={<><Button variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button><Button icon={Save} loading={busy} disabled={!chosen.length || !date} onClick={save}>Save {chosen.length} {chosen.length === 1 ? "expense" : "expenses"} · {money(total)}</Button></>}>
      <p className="text-sm text-gray-600 mb-4">Tick the costs you paid again and correct any amount that changed.</p>
      {error && <div className="mb-4"><ErrorBox error={error} /></div>}
      <Field label="Date paid" className="mb-4 max-w-48"><Input type="date" value={date} disabled={busy} min={`${data.month}-01`} max={entryDate(data.month)} onChange={(e) => setDate(e.target.value)} /></Field>
      <ul className="divide-y divide-gray-100 border-y border-gray-100 max-h-96 overflow-y-auto">
        {rows.map((r) => {
          const name = [r.category, r.paidTo, r.description].filter(Boolean).join(" · ") || "Expense";
          return (
            <li key={r._id} className="flex flex-wrap items-center gap-3 py-2.5">
              <label className="flex flex-1 min-w-44 items-center gap-3 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={r.on} disabled={r.done || busy} onChange={(e) => set(r._id, { on: e.target.checked })} />
                <span><b className={r.done ? "text-gray-400" : "text-gray-900"}>{r.category || "Expense"}</b><span className="block text-xs text-gray-500">{r.done ? "Already recorded this month" : [r.paidTo && `to ${r.paidTo}`, r.description].filter(Boolean).join(" · ")}</span></span>
              </label>
              {!r.done && <>
                <div className="w-32"><Select aria-label={`Account for ${name}`} value={r.account} disabled={busy} onChange={(e) => set(r._id, { account: e.target.value })} options={methods.includes(r.account) ? methods : [r.account, ...methods]} /></div>
                <div className="w-32"><Input type="number" min="0" aria-label={`Amount for ${name}`} className="text-right" value={r.amount} disabled={busy} onChange={(e) => set(r._id, { amount: e.target.value })} /></div>
              </>}
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
