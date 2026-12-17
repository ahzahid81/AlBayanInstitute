import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Wallet, CheckCircle2, X, Receipt } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import StudentSearch from "../../components/StudentSearch";
import { PageHeader, Card, Button, Field, Input, Select, Spinner, ErrorBox, Avatar, StatusBadge, useFetch, money, errMsg, todayStr } from "../../components/ui";

const keyOf = (d) => `${d.enrollment}|${d.feeCategory}|${d.applicableType === "Month" ? `${d.year}-${d.month}` : "O"}`;

export default function CollectPayment() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const studentId = params.get("student") || "";
  const onlyEnrollment = params.get("enrollment") || "";
  const [toast, setToast] = useState(null);
  const [sel, setSel] = useState({});
  const [pay, setPay] = useState({ paymentMethod: "Cash", transactionId: "", senderNumber: "", receiveDate: todayStr(), manualReceiptNo: "", remarks: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const dues = useFetch(studentId ? `/fees/students/${studentId}/dues` : null);
  const settings = useFetch("/settings");
  const methods = settings.data?.paymentMethods?.length ? settings.data.paymentMethods : ["Cash", "bKash", "Nagad", "Bank"];

  const items = useMemo(() => (dues.data?.dueItems || []).filter((d) => !onlyEnrollment || d.enrollment === onlyEnrollment), [dues.data, onlyEnrollment]);
  const groups = useMemo(() => {
    const g = {};
    items.forEach((d) => { (g[d.enrollment] = g[d.enrollment] || { title: `${d.courseName} · ${d.batchName}`, rows: [] }).rows.push(d); });
    return Object.entries(g);
  }, [items]);

  // Tick everything that has already fallen due by default.
  useEffect(() => {
    const now = new Date();
    const next = {};
    items.forEach((d) => {
      const fallen = d.applicableType !== "Month" || d.year < now.getFullYear() || (d.year === now.getFullYear() && d.month <= now.getMonth() + 1);
      if (fallen) next[keyOf(d)] = { discount: 0, paid: d.dueAmount };
    });
    setSel(next);
  }, [items]);

  const toggle = (d) => setSel((s) => { const n = { ...s }; const k = keyOf(d); if (n[k]) delete n[k]; else n[k] = { discount: 0, paid: d.dueAmount }; return n; });
  const setLine = (d, field, v) => setSel((s) => {
    const k = keyOf(d);
    const line = { ...s[k], [field]: v };
    const disc = Math.min(Math.max(0, Number(line.discount) || 0), d.dueAmount);
    if (field === "discount") line.paid = d.dueAmount - disc;
    return { ...s, [k]: line };
  });

  const chosen = items.filter((d) => sel[keyOf(d)]);
  const totals = chosen.reduce((t, d) => { const l = sel[keyOf(d)]; t.due += d.dueAmount; t.discount += Number(l.discount) || 0; t.paid += Number(l.paid) || 0; return t; }, { due: 0, discount: 0, paid: 0 });

  const submit = async () => {
    if (!chosen.length) return setToast({ message: "Tick at least one fee", type: "error" });
    if (pay.paymentMethod !== "Cash" && !pay.transactionId.trim()) return setToast({ message: `Transaction ID is needed for ${pay.paymentMethod}`, type: "error" });
    setBusy(true);
    try {
      const res = await api.post("/payments/collect", {
        student: studentId,
        ...pay,
        items: chosen.map((d) => ({ enrollment: d.enrollment, feeCategory: d.feeCategory, feeName: d.feeName, applicableType: d.applicableType, month: d.month, year: d.year, discount: Number(sel[keyOf(d)].discount) || 0, paidAmount: Number(sel[keyOf(d)].paid) || 0 })),
      });
      setDone(res.data);
      dues.reload();
    } catch (e) {
      const extra = e?.response?.data?.duplicates;
      setToast({ message: extra?.length ? `${errMsg(e)} ${extra.join(" ")}` : errMsg(e), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const pickStudent = (s) => { setDone(null); setParams({ student: s._id }); };
  const student = dues.data?.student;

  return (
    <div className="max-w-6xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={Wallet} title="Collect Payment" subtitle="Find the student, tick the fees, and save. The receipt is created automatically." />
      <Card className="mb-5"><StudentSearch onSelect={pickStudent} autoFocus={!studentId} /></Card>

      {done && (
        <Card className="mb-5 border-emerald-200 bg-emerald-50/40">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-500" />
            <div className="flex-1">
              <p className="font-bold text-gray-900">Payment saved · {done.receiptNo}</p>
              <p className="text-sm text-gray-600">Received {money(done.paidAmount)}{done.totalDiscount ? `, discount ${money(done.totalDiscount)}` : ""}{done.dueAmount ? `, still due ${money(done.dueAmount)}` : ""}.</p>
            </div>
            <Button icon={Receipt} onClick={() => navigate(`/payment/receipt/${done.paymentId}`)}>Open receipt</Button>
          </div>
        </Card>
      )}

      {!studentId ? null : dues.loading ? <Spinner /> : dues.error ? <ErrorBox error={dues.error} onRetry={dues.reload} /> : (
        <div className="grid lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <Card>
              <div className="flex items-center gap-3">
                <Avatar src={student?.photo} name={student?.name} size={12} />
                <div className="flex-1"><p className="font-bold text-gray-900">{student?.name}</p><p className="text-sm text-gray-500"><span className="font-mono">{student?.studentId}</span> · {student?.mobile}</p></div>
                <Button size="sm" variant="ghost" onClick={() => navigate(`/students/${studentId}`)}>Profile</Button>
                <Button size="sm" variant="ghost" icon={X} onClick={() => setParams({})} />
              </div>
              {onlyEnrollment && <p className="text-xs text-gray-500 mt-3">Showing one course only. <button className="text-indigo-600 font-semibold" onClick={() => setParams({ student: studentId })}>Show all courses</button></p>}
            </Card>
            {groups.length === 0 ? (
              <Card><div className="text-center py-8"><CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" /><p className="font-semibold mt-2">Nothing due</p><p className="text-sm text-gray-500">All fees for this student are paid.</p></div></Card>
            ) : groups.map(([enr, g]) => (
              <Card key={enr} padded={false} title={g.title}>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="text-xs text-gray-500 uppercase text-left"><th className="px-4 py-2 w-8" /><th className="px-4 py-2">Fee</th><th className="px-4 py-2 text-right">Due</th><th className="px-4 py-2 text-right">Discount</th><th className="px-4 py-2 text-right">Paying</th></tr></thead>
                    <tbody>
                      {g.rows.map((d) => {
                        const l = sel[keyOf(d)];
                        return (
                          <tr key={keyOf(d)} className={`border-t border-gray-50 ${l ? "bg-indigo-50/40" : ""}`}>
                            <td className="px-4 py-2"><input type="checkbox" className="w-4 h-4 accent-indigo-600" checked={!!l} onChange={() => toggle(d)} /></td>
                            <td className="px-4 py-2">{d.feeName}{d.applicableType === "Month" && <span className="text-gray-500"> · {d.label}</span>} {d.status === "Partial" && <StatusBadge status="Partial" />}</td>
                            <td className="px-4 py-2 text-right">{money(d.dueAmount)}</td>
                            <td className="px-4 py-2 text-right">{l ? <input type="number" min="0" max={d.dueAmount} value={l.discount} onChange={(e) => setLine(d, "discount", e.target.value)} className="w-24 px-2 py-1 rounded-lg border border-gray-200 text-right" /> : "—"}</td>
                            <td className="px-4 py-2 text-right">{l ? <input type="number" min="0" value={l.paid} onChange={(e) => setLine(d, "paid", e.target.value)} className="w-28 px-2 py-1 rounded-lg border border-gray-200 text-right font-semibold" /> : "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            ))}
          </div>
          <div>
            <Card title="Payment" className="lg:sticky lg:top-4">
              <div className="space-y-4">
                <div className="rounded-xl bg-gray-50 p-4 space-y-1 text-sm">
                  <div className="flex justify-between"><span className="text-gray-500">Fees ticked</span><span>{chosen.length}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Due</span><span>{money(totals.due)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Discount</span><span className="text-amber-700">− {money(totals.discount)}</span></div>
                  <div className="flex justify-between text-lg font-bold pt-2 border-t border-gray-200"><span>Receiving</span><span className="text-indigo-700">{money(totals.paid)}</span></div>
                  {totals.due - totals.discount - totals.paid > 0 && <p className="text-xs text-red-600">{money(totals.due - totals.discount - totals.paid)} will stay due.</p>}
                </div>
                <Field label="Method"><Select value={pay.paymentMethod} onChange={(e) => setPay((p) => ({ ...p, paymentMethod: e.target.value }))} options={methods} /></Field>
                {pay.paymentMethod !== "Cash" && <>
                  <Field label="Transaction ID" required><Input value={pay.transactionId} onChange={(e) => setPay((p) => ({ ...p, transactionId: e.target.value }))} /></Field>
                  <Field label="Sender number / account"><Input value={pay.senderNumber} onChange={(e) => setPay((p) => ({ ...p, senderNumber: e.target.value }))} /></Field>
                </>}
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Date"><Input type="date" value={pay.receiveDate} onChange={(e) => setPay((p) => ({ ...p, receiveDate: e.target.value }))} /></Field>
                  <Field label="Manual receipt no."><Input value={pay.manualReceiptNo} onChange={(e) => setPay((p) => ({ ...p, manualReceiptNo: e.target.value }))} /></Field>
                </div>
                <Field label="Remarks"><Input value={pay.remarks} onChange={(e) => setPay((p) => ({ ...p, remarks: e.target.value }))} /></Field>
                <Button className="w-full" icon={CheckCircle2} loading={busy} onClick={submit} disabled={!chosen.length}>Save payment</Button>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
