import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Smartphone, Copy, Check, ExternalLink, Send, Receipt, Clock } from "lucide-react";
import studentApi from "../services/studentApi";
import { Card, Button, Field, Input, Modal, StatusBadge, Badge, money, fmtDate, errMsg, cx } from "./ui";

// Student portal: pay fees by bKash / Nagad and report the TrxID.
// The office checks each report and approves it into a normal receipt.

const keyOf = (i) => (i.applicableType === "Month" ? `${i.enrollment}:${i.feeCategory}:${i.year}:${i.month}` : `${i.enrollment}:${i.feeCategory}`);
const fallenDue = (i) => {
  if (i.applicableType !== "Month") return true;
  const now = new Date();
  return i.year < now.getFullYear() || (i.year === now.getFullYear() && i.month <= now.getMonth() + 1);
};
const itemName = (i) => `${i.feeName}${i.applicableType === "Month" ? ` · ${i.label}` : ""}`;

const BRAND = {
  bKash: { text: "text-[#e2136e]", ring: "ring-[#e2136e]", bg: "bg-[#e2136e]", soft: "bg-pink-50" },
  Nagad: { text: "text-[#ec1c24]", ring: "ring-[#f7941d]", bg: "bg-[#f7941d]", soft: "bg-orange-50" },
};
const how = (a) => (a.type === "Merchant" ? "Payment" : a.type === "Agent" ? "Cash In" : "Send Money");

function CopyNumber({ number }) {
  const [done, setDone] = useState(false);
  const copy = () => { navigator.clipboard?.writeText(number).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }); };
  return (
    <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50">
      {done ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}{done ? "Copied" : "Copy"}
    </button>
  );
}

export default function MobilePay({ enrollments = [], onSubmitted }) {
  const [info, setInfo] = useState(null);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState({});
  const [method, setMethod] = useState("");
  const [f, setF] = useState({ senderNumber: "", transactionId: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const load = () => studentApi.get("/online-payments/my").then((r) => setInfo(r.data)).catch(() => setInfo({ accounts: [], requests: [] }));
  useEffect(() => { load(); }, []);

  const pendingKeys = useMemo(() => new Set((info?.requests || []).filter((r) => r.status === "Pending").flatMap((r) => r.items.map(keyOf))), [info]);
  const dueRows = useMemo(() => enrollments.flatMap((e) => e.fees.flatMap((fee) => (fee.months || [fee]).filter((i) => i.dueAmount > 0).map((i) => ({ ...i, feeName: fee.feeName, courseName: e.courseName, batchName: e.batchName, key: keyOf({ ...i, feeCategory: i.feeCategory || fee.feeCategory }) })))), [enrollments]);
  const payable = dueRows.filter((r) => !pendingKeys.has(r.key));
  const total = payable.filter((r) => picked[r.key]).reduce((s, r) => s + r.dueAmount, 0);
  const accounts = info?.accounts || [];
  const acc = accounts.find((a) => a.method === method);

  const start = () => {
    setPicked(Object.fromEntries(payable.filter(fallenDue).map((r) => [r.key, true])));
    setMethod(accounts[0]?.method || "");
    setF({ senderNumber: "", transactionId: "", note: "" });
    setErr("");
    setOpen(true);
  };

  const submit = async () => {
    setErr("");
    const items = payable.filter((r) => picked[r.key]).map((r) => ({ enrollment: r.enrollment, feeCategory: r.feeCategory, applicableType: r.applicableType, month: r.month, year: r.year }));
    if (!items.length) return setErr("Select the fees you are paying for.");
    setBusy(true);
    try {
      const r = await studentApi.post("/online-payments/my", { method, ...f, items });
      setOpen(false);
      setMsg(r.data.message);
      load();
      onSubmitted?.();
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };

  if (!info) return null;
  const requests = info.requests || [];
  if (!accounts.length && !requests.length) return null;

  return (
    <>
      {accounts.length > 0 && (
        <Card>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Smartphone className="w-5 h-5" /></div>
            <div className="flex-1 min-w-[12rem]">
              <p className="font-semibold text-gray-900">Pay online with {accounts.map((a) => a.method).join(" or ")}</p>
              <p className="text-sm text-gray-500">Send the money, then enter the Transaction ID here. The office checks it and your receipt appears below.</p>
            </div>
            <Button icon={Send} onClick={start} disabled={!payable.length}>{payable.length ? "Pay now" : "Nothing to pay"}</Button>
          </div>
          {msg && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-emerald-100">{msg}</p>}
        </Card>
      )}

      {requests.length > 0 && (
        <Card padded={false} title="My online payments">
          <ul className="divide-y divide-gray-100">
            {requests.map((r) => (
              <li key={r._id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                <span className={cx("font-bold", BRAND[r.method]?.text)}>{r.method}</span>
                <span className="font-mono text-xs text-gray-600">{r.transactionId}</span>
                <span className="text-gray-500">{fmtDate(r.createdAt)}</span>
                <span className="flex-1 min-w-[10rem] text-gray-600 truncate">{r.items.map(itemName).join(", ")}</span>
                <b>{money(r.amount)}</b>
                {r.status === "Pending" ? <Badge color="amber"><Clock className="w-3 h-3" />Being checked</Badge> : <StatusBadge status={r.status === "Approved" ? "Paid" : r.status} />}
                {r.status === "Approved" && r.payment && <Link to={`/payment/receipt/${r.payment}`} className="inline-flex items-center gap-1 text-indigo-600 font-semibold"><Receipt className="w-4 h-4" />Receipt</Link>}
                {r.status === "Rejected" && r.rejectReason && <p className="basis-full text-xs text-red-600">Not accepted: {r.rejectReason}</p>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Pay fees online" wide footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button icon={Send} loading={busy} onClick={submit} disabled={!total || !method}>Submit payment</Button></>}>
        <div className="space-y-5">
          <section>
            <p className="mb-2 text-sm font-semibold text-gray-800">1. Choose the fees</p>
            <div className="max-h-56 overflow-y-auto rounded-xl ring-1 ring-gray-200 divide-y divide-gray-100">
              {dueRows.map((r) => {
                const waiting = pendingKeys.has(r.key);
                return (
                  <label key={r.key} className={cx("flex items-center gap-3 px-3 py-2 text-sm", waiting ? "opacity-60" : "cursor-pointer hover:bg-gray-50")}>
                    <input type="checkbox" className="h-4 w-4 accent-indigo-600" disabled={waiting} checked={!waiting && !!picked[r.key]} onChange={(e) => setPicked((p) => ({ ...p, [r.key]: e.target.checked }))} />
                    <span className="flex-1">{itemName(r)}<span className="block text-xs text-gray-400">{r.courseName}{r.batchName ? ` · ${r.batchName}` : ""}</span></span>
                    {waiting ? <Badge color="amber"><Clock className="w-3 h-3" />Checking</Badge> : !fallenDue(r) && <Badge color="blue">Advance</Badge>}
                    <b>{money(r.dueAmount)}</b>
                  </label>
                );
              })}
            </div>
            <p className="mt-2 text-right text-sm">Total to send: <b className="text-lg text-gray-900">{money(total)}</b></p>
          </section>

          <section>
            <p className="mb-2 text-sm font-semibold text-gray-800">2. Send the money</p>
            {accounts.length > 1 && (
              <div className="mb-3 grid grid-cols-2 gap-2">
                {accounts.map((a) => (
                  <button key={a.method} type="button" onClick={() => setMethod(a.method)} className={cx("rounded-xl px-3 py-2.5 text-sm font-bold ring-1 transition", method === a.method ? cx("ring-2", BRAND[a.method].ring, BRAND[a.method].soft, BRAND[a.method].text) : "ring-gray-200 text-gray-600 hover:bg-gray-50")}>{a.method}</button>
                ))}
              </div>
            )}
            {acc && (
              <div className={cx("rounded-xl p-4", BRAND[acc.method].soft)}>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{acc.method} {acc.type.toLowerCase()} number</p>
                <div className="mt-1 flex flex-wrap items-center gap-3">
                  <span className={cx("font-mono text-2xl font-bold tracking-wider", BRAND[acc.method].text)}>{acc.number}</span>
                  <CopyNumber number={acc.number} />
                  {acc.link && <a href={acc.link} target="_blank" rel="noopener noreferrer" className={cx("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white", BRAND[acc.method].bg)}><ExternalLink className="w-3.5 h-3.5" />Pay with {acc.method} link</a>}
                </div>
                <ol className="mt-3 list-decimal space-y-0.5 pl-5 text-sm text-gray-700">
                  <li>Open the {acc.method} app or dial {acc.method === "bKash" ? "*247#" : "*167#"}.</li>
                  <li>Choose <b>{how(acc)}</b> and enter the number above.</li>
                  <li>Send exactly <b>{money(total)}</b>. In reference, write your student ID.</li>
                  <li>Copy the <b>TrxID</b> from the confirmation message.</li>
                </ol>
              </div>
            )}
          </section>

          <section>
            <p className="mb-2 text-sm font-semibold text-gray-800">3. Tell us about the payment</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={`${method || "Mobile"} number you sent from`} required><Input inputMode="numeric" maxLength={14} placeholder="01XXXXXXXXX" value={f.senderNumber} onChange={(e) => setF((x) => ({ ...x, senderNumber: e.target.value }))} /></Field>
              <Field label="Transaction ID (TrxID)" required><Input className="font-mono uppercase placeholder:normal-case" maxLength={20} placeholder="e.g. 9AB7C6D5EF" value={f.transactionId} onChange={(e) => setF((x) => ({ ...x, transactionId: e.target.value }))} /></Field>
              <Field label="Note (optional)" className="sm:col-span-2"><Input maxLength={300} value={f.note} onChange={(e) => setF((x) => ({ ...x, note: e.target.value }))} /></Field>
            </div>
          </section>
          {err && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-100">{err}</p>}
        </div>
      </Modal>
    </>
  );
}
