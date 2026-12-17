import { useState } from "react";
import { Wallet, Percent, Settings2, Plus, Trash2 } from "lucide-react";
import api from "../services/api";
import { Card, Button, Badge, StatusBadge, Modal, Field, Input, Select, Spinner, ErrorBox, useFetch, money, errMsg, currentUser } from "./ui";

// Fee position of one student, per enrollment, with per-student fees and discounts.
export default function StudentFees({ studentId, onCollect, onToast }) {
  const dues = useFetch(`/fees/students/${studentId}/dues?includeClosed=1`);
  const cats = useFetch("/fees/categories?active=1", { initial: [] });
  const assigns = useFetch(`/fees/students/${studentId}/assignments`, { initial: [] });
  const [discount, setDiscount] = useState(null);
  const [assign, setAssign] = useState(null);
  const [busy, setBusy] = useState(false);
  const role = currentUser().role;
  const canEdit = role === "admin" || role === "account-manager";
  const reload = () => { dues.reload(); assigns.reload(); };

  const saveDiscount = async () => {
    setBusy(true);
    try {
      await api.post("/fees/discounts", discount);
      onToast?.({ message: Number(discount.discountAmount) > 0 ? "Discount saved" : "Discount removed", type: "success" });
      setDiscount(null);
      reload();
    } catch (e) {
      onToast?.({ message: errMsg(e), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const saveAssign = async () => {
    setBusy(true);
    try {
      await api.post("/fees/assignments", assign);
      onToast?.({ message: "Student fee saved", type: "success" });
      setAssign(null);
      reload();
    } catch (e) {
      onToast?.({ message: errMsg(e), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const removeAssign = async (a) => {
    if (!window.confirm(`Remove the special amount for ${a.feeCategory?.name}? The normal course amount will apply.`)) return;
    try { await api.delete(`/fees/assignments/${a._id}`); reload(); } catch (e) { onToast?.({ message: errMsg(e), type: "error" }); }
  };

  if (dues.loading) return <Spinner />;
  if (dues.error) return <ErrorBox error={dues.error} onRetry={reload} />;
  const enrollments = dues.data?.enrollments || [];
  if (!enrollments.length) return <Card><p className="text-sm text-gray-500">Enroll the student in a batch to see fees.</p></Card>;
  const catById = Object.fromEntries((cats.data || []).map((c) => [c._id, c]));

  const instanceRow = (enr, f, inst) => (
    <tr key={`${f.feeCategory}-${inst.label}`} className="border-t border-gray-50">
      <td className="px-4 py-2.5">{f.feeName}{inst.applicableType === "Month" && <span className="text-gray-500"> · {inst.label}</span>}</td>
      <td className="px-4 py-2.5 text-right">{money(inst.amount)}</td>
      <td className="px-4 py-2.5 text-right text-emerald-700">{inst.paidAmount ? money(inst.paidAmount) : "—"}</td>
      <td className="px-4 py-2.5 text-right text-amber-700">{inst.discount ? money(inst.discount) : "—"}</td>
      <td className="px-4 py-2.5 text-right font-semibold">{inst.dueAmount ? money(inst.dueAmount) : "—"}</td>
      <td className="px-4 py-2.5"><StatusBadge status={inst.status} /></td>
      <td className="px-4 py-2.5 text-right print:hidden">
        {canEdit && inst.dueAmount + inst.discount > 0 && catById[f.feeCategory]?.allowDiscount !== false && (
          <button className="text-xs font-semibold text-indigo-600 hover:underline" onClick={() => setDiscount({
            enrollment: enr.enrollmentId, feeCategory: f.feeCategory, applicableType: inst.applicableType, month: inst.month, year: inst.year,
            discountAmount: inst.discount || "", reason: inst.discountReason || "", _label: `${f.feeName}${inst.applicableType === "Month" ? ` · ${inst.label}` : ""}`, _max: inst.dueAmount + inst.discount,
          })}>{inst.discount ? "Edit discount" : "Discount"}</button>
        )}
      </td>
    </tr>
  );

  return (
    <div className="space-y-5">
      {enrollments.map((enr) => {
        const myAssigns = (assigns.data || []).filter((a) => (a.enrollment?._id || a.enrollment) === enr.enrollmentId);
        return (
          <Card key={enr.enrollmentId} padded={false}
            title={<span>{enr.courseName} <span className="text-gray-400 font-normal">· {enr.batchName}</span> <span className="ml-2"><StatusBadge status={enr.enrollment?.status} /></span></span>}
            actions={<>
              <span className="text-sm text-gray-500 mr-2">Due: <b className={enr.totalDue > 0 ? "text-red-600" : "text-emerald-600"}>{money(enr.totalDue)}</b></span>
              {canEdit && <Button size="sm" variant="secondary" icon={Settings2} onClick={() => setAssign({ enrollment: enr.enrollmentId, feeCategory: "", amount: "", frequency: "One Time", isActive: true, reason: "" })}>Special fee</Button>}
              {enr.totalDue > 0 && onCollect && <Button size="sm" icon={Wallet} onClick={() => onCollect(enr.enrollmentId)}>Collect</Button>}
            </>}>
            {myAssigns.length > 0 && (
              <div className="px-5 py-3 bg-amber-50/60 border-b border-amber-100 flex flex-wrap gap-2 items-center">
                <span className="text-xs font-semibold text-amber-800">Special for this student:</span>
                {myAssigns.map((a) => (
                  <Badge key={a._id} color={a.isActive ? "amber" : "gray"}>
                    {a.feeCategory?.name}: {a.isActive ? `${money(a.amount)}${a.frequency === "Monthly" ? "/month" : ""}` : "off"}
                    {canEdit && <button onClick={() => removeAssign(a)} className="ml-1 hover:text-red-600"><Trash2 className="w-3 h-3" /></button>}
                  </Badge>
                ))}
              </div>
            )}
            {enr.fees.length === 0 ? <p className="px-5 py-4 text-sm text-gray-500">No fees apply. Set amounts in Fee Settings.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-xs text-gray-500 uppercase text-left"><th className="px-4 py-2">Fee</th><th className="px-4 py-2 text-right">Amount</th><th className="px-4 py-2 text-right">Paid</th><th className="px-4 py-2 text-right">Discount</th><th className="px-4 py-2 text-right">Due</th><th className="px-4 py-2">Status</th><th /></tr></thead>
                  <tbody>
                    {enr.fees.map((f) => (f.months ? f.months.map((m) => instanceRow(enr, f, m)) : instanceRow(enr, f, f)))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        );
      })}

      <Modal open={!!discount} onClose={() => setDiscount(null)} title={`Discount · ${discount?._label || ""}`}
        footer={<><Button variant="secondary" onClick={() => setDiscount(null)}>Cancel</Button><Button icon={Percent} loading={busy} onClick={saveDiscount}>Save</Button></>}>
        <div className="space-y-4">
          <Field label="Discount amount (৳)" hint={`Up to ${money(discount?._max)}. Enter 0 to remove.`}><Input type="number" min="0" max={discount?._max} value={discount?.discountAmount ?? ""} onChange={(e) => setDiscount((d) => ({ ...d, discountAmount: e.target.value }))} /></Field>
          <Field label="Reason"><Input value={discount?.reason || ""} onChange={(e) => setDiscount((d) => ({ ...d, reason: e.target.value }))} placeholder="Orphan, sibling, scholarship..." /></Field>
        </div>
      </Modal>

      <Modal open={!!assign} onClose={() => setAssign(null)} title="Special fee for this student"
        footer={<><Button variant="secondary" onClick={() => setAssign(null)}>Cancel</Button><Button icon={Plus} loading={busy} onClick={saveAssign} disabled={!assign?.feeCategory}>Save</Button></>}>
        <div className="space-y-4">
          <p className="text-sm text-gray-600">Use this to give this student a different amount, to switch a fee off for them, or to add a Specific fee (like books or a uniform) only they pay.</p>
          <Field label="Fee"><Select value={assign?.feeCategory || ""} onChange={(e) => setAssign((a) => ({ ...a, feeCategory: e.target.value }))} placeholder="Choose fee" options={(cats.data || []).map((c) => ({ value: c._id, label: `${c.name} (${c.feeType})` }))} /></Field>
          {catById[assign?.feeCategory]?.feeType === "Specific" && (
            <Field label="Charged"><Select value={assign?.frequency} onChange={(e) => setAssign((a) => ({ ...a, frequency: e.target.value }))} options={["One Time", "Monthly"]} /></Field>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount (৳)"><Input type="number" min="0" value={assign?.amount ?? ""} onChange={(e) => setAssign((a) => ({ ...a, amount: e.target.value }))} /></Field>
            <Field label="Fee is"><Select value={assign?.isActive ? "on" : "off"} onChange={(e) => setAssign((a) => ({ ...a, isActive: e.target.value === "on" }))} options={[{ value: "on", label: "On for this student" }, { value: "off", label: "Off (not charged)" }]} /></Field>
          </div>
          <Field label="Reason"><Input value={assign?.reason || ""} onChange={(e) => setAssign((a) => ({ ...a, reason: e.target.value }))} /></Field>
        </div>
      </Modal>
    </div>
  );
}
