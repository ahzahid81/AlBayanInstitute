import { useState } from "react";
import { Settings, Plus, Pencil, Trash2, Save, Layers } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Badge, Modal, Field, Input, Select, Textarea, Spinner, Empty, ErrorBox, Table, useFetch, money, errMsg, currentUser } from "../../components/ui";

const EMPTY = { name: "", code: "", description: "", feeType: "Monthly", scope: "All Courses", defaultAmount: "", allowDiscount: true, requiredForAdmitCard: false, isActive: true, sortOrder: 0 };
const KIND_HELP = {
  "One Time": "Charged once per course enrollment, e.g. admission fee, course fee, certificate fee.",
  Monthly: "Charged every month the student's batch runs, from the month they join.",
  Specific: "Only charged to students you pick, with an amount per student (on the student's Fees tab).",
};

export default function FeeSettings() {
  const [toast, setToast] = useState(null);
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [course, setCourse] = useState("");
  const [amounts, setAmounts] = useState({});
  const isAdmin = currentUser().role === "admin";
  const cats = useFetch("/fees/categories", { initial: [] });
  const courses = useFetch("/courses?all=1", { initial: [] });
  const settings = useFetch(course ? `/fees/course-settings?course=${course}` : null, { initial: [] });
  const say = (message, type = "success") => setToast({ message, type });

  const save = async () => {
    setBusy(true);
    try {
      if (edit._id) await api.put(`/fees/categories/${edit._id}`, edit);
      else await api.post("/fees/categories", edit);
      say("Fee saved");
      setEdit(null);
      cats.reload();
    } catch (e) {
      say(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete fee "${c.name}"?`)) return;
    try { await api.delete(`/fees/categories/${c._id}`); cats.reload(); } catch (e) { say(errMsg(e), "error"); }
  };

  const courseObj = (courses.data || []).find((c) => c._id === course);
  const courseBatches = courseObj?.batches || [];
  const nonSpecific = (cats.data || []).filter((c) => c.feeType !== "Specific" && c.isActive);
  const settingFor = (catId, batchId) => (settings.data || []).find((s) => (s.feeCategory?._id || s.feeCategory) === catId && ((s.batch?._id || s.batch || "") === (batchId || "")));
  const key = (catId, batchId) => `${catId}|${batchId || ""}`;

  const saveAmount = async (cat, batchId) => {
    const k = key(cat._id, batchId);
    const v = amounts[k];
    if (v === undefined) return;
    const existing = settingFor(cat._id, batchId);
    try {
      if (v === "" && existing) await api.delete(`/fees/course-settings/${existing._id}`);
      else if (v !== "") await api.post("/fees/course-settings", { course, batch: batchId || null, feeCategory: cat._id, amount: v });
      setAmounts((a) => { const n = { ...a }; delete n[k]; return n; });
      settings.reload();
      say("Amount saved");
    } catch (e) {
      say(errMsg(e), "error");
    }
  };

  const amountInput = (cat, batchId) => {
    const s = settingFor(cat._id, batchId);
    const k = key(cat._id, batchId);
    const value = amounts[k] !== undefined ? amounts[k] : s ? s.amount : "";
    const placeholder = batchId ? "same as course" : cat.scope === "Selected Courses" ? "not charged" : `default ${cat.defaultAmount || 0}`;
    return (
      <input type="number" min="0" value={value} placeholder={placeholder}
        onChange={(e) => setAmounts((a) => ({ ...a, [k]: e.target.value }))}
        onBlur={() => saveAmount(cat, batchId)}
        className={`w-32 px-2.5 py-1.5 rounded-lg border text-sm ${amounts[k] !== undefined ? "border-amber-400 bg-amber-50" : s ? "border-indigo-200 bg-indigo-50/50" : "border-gray-200"}`} />
    );
  };

  return (
    <div className="max-w-7xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={Settings} title="Fee Settings" subtitle="Set up fees once, then give each course or batch its amount."
        actions={<Button icon={Plus} onClick={() => setEdit({ ...EMPTY })}>New fee</Button>} />

      <div className="grid md:grid-cols-3 gap-3 mb-5">
        {Object.entries(KIND_HELP).map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-gray-200 bg-white p-4"><p className="font-semibold text-gray-900">{k}</p><p className="text-sm text-gray-500 mt-1">{v}</p></div>
        ))}
      </div>

      <Card padded={false} title="Fees" className="mb-6">
        <ErrorBox error={cats.error} onRetry={cats.reload} />
        {cats.loading ? <Spinner /> : (
          <Table rows={cats.data || []} empty={<Empty title="No fees yet" text="Start with Admission Fee (One Time) and Monthly Fee (Monthly)." />}
            columns={[
              { key: "name", label: "Fee", render: (c) => <div><p className="font-semibold">{c.name}</p><p className="text-xs text-gray-400 font-mono">{c.code}</p></div> },
              { key: "feeType", label: "Kind", render: (c) => <Badge color={c.feeType === "Monthly" ? "indigo" : c.feeType === "One Time" ? "green" : "purple"}>{c.feeType}</Badge> },
              { key: "scope", label: "Applies to", render: (c) => c.feeType === "Specific" ? "Chosen students" : c.scope },
              { key: "defaultAmount", label: "Default", render: (c) => c.feeType === "Specific" || c.scope === "Selected Courses" ? "—" : money(c.defaultAmount) },
              { key: "flags", label: "", render: (c) => <div className="flex flex-wrap gap-1">{!c.isActive && <Badge>Off</Badge>}{c.requiredForAdmitCard && <Badge color="amber">Admit card</Badge>}{!c.allowDiscount && <Badge color="red">No discount</Badge>}</div> },
              { key: "a", label: "", className: "text-right", render: (c) => <div className="flex justify-end gap-1"><Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEdit({ ...EMPTY, ...c })} />{isAdmin && <Button size="sm" variant="ghost" icon={Trash2} className="text-red-500" onClick={() => remove(c)} />}</div> },
            ]} />
        )}
      </Card>

      <Card title={<span className="inline-flex items-center gap-2"><Layers className="w-4 h-4" /> Amounts by course and batch</span>}>
        <p className="text-sm text-gray-500 mb-4">Pick a course. The course amount applies to all its batches; fill a batch column only when that batch pays differently. Empty means the default amount. Changes save when you leave the box.</p>
        <div className="max-w-sm mb-5"><Select value={course} onChange={(e) => { setCourse(e.target.value); setAmounts({}); }} placeholder="Choose a course" options={(courses.data || []).map((c) => ({ value: c._id, label: c.name }))} /></div>
        {course && (settings.loading ? <Spinner /> : nonSpecific.length === 0 ? <p className="text-sm text-gray-500">Add One Time or Monthly fees first.</p> : (
          <div className="overflow-x-auto">
            <table className="text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500 uppercase">
                  <th className="px-3 py-2">Fee</th>
                  <th className="px-3 py-2">Whole course</th>
                  {courseBatches.map((b) => <th key={b._id} className="px-3 py-2 whitespace-nowrap">{b.name}<span className="block font-mono normal-case text-gray-400">{b.code}</span></th>)}
                </tr>
              </thead>
              <tbody>
                {nonSpecific.map((cat) => (
                  <tr key={cat._id} className="border-t border-gray-100">
                    <td className="px-3 py-2.5 font-semibold whitespace-nowrap">{cat.name} <span className="text-xs text-gray-400 font-normal">{cat.feeType === "Monthly" ? "/month" : "once"}</span></td>
                    <td className="px-3 py-2.5">{amountInput(cat, null)}</td>
                    {courseBatches.map((b) => <td key={b._id} className="px-3 py-2.5">{amountInput(cat, b._id)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </Card>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?._id ? "Edit fee" : "New fee"}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button icon={Save} loading={busy} onClick={save}>Save</Button></>}>
        {edit && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Fee name" required><Input value={edit.name} onChange={(e) => setEdit((x) => ({ ...x, name: e.target.value }))} placeholder="Monthly Fee" /></Field>
              <Field label="Code" hint="Optional"><Input value={edit.code} onChange={(e) => setEdit((x) => ({ ...x, code: e.target.value }))} placeholder="MONTHLY" /></Field>
            </div>
            <Field label="Kind" hint={KIND_HELP[edit.feeType]}>
              <div className="grid grid-cols-3 gap-2">
                {Object.keys(KIND_HELP).map((k) => (
                  <button type="button" key={k} onClick={() => setEdit((x) => ({ ...x, feeType: k }))} className={`px-3 py-2 rounded-xl text-sm font-semibold border ${edit.feeType === k ? "bg-indigo-600 text-white border-indigo-600" : "bg-white border-gray-200 text-gray-600"}`}>{k}</button>
                ))}
              </div>
            </Field>
            {edit.feeType !== "Specific" && (
              <div className="grid grid-cols-2 gap-3">
                <Field label="Applies to"><Select value={edit.scope} onChange={(e) => setEdit((x) => ({ ...x, scope: e.target.value }))} options={[{ value: "All Courses", label: "All courses" }, { value: "Selected Courses", label: "Only courses I set an amount for" }]} /></Field>
                <Field label="Default amount (৳)" hint="Used when a course has no amount"><Input type="number" min="0" value={edit.defaultAmount} onChange={(e) => setEdit((x) => ({ ...x, defaultAmount: e.target.value }))} disabled={edit.scope === "Selected Courses"} /></Field>
              </div>
            )}
            <Field label="Description"><Textarea rows={2} value={edit.description} onChange={(e) => setEdit((x) => ({ ...x, description: e.target.value }))} /></Field>
            <div className="grid sm:grid-cols-3 gap-2 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" className="accent-indigo-600" checked={edit.allowDiscount} onChange={(e) => setEdit((x) => ({ ...x, allowDiscount: e.target.checked }))} /> Discount allowed</label>
              <label className="flex items-center gap-2"><input type="checkbox" className="accent-indigo-600" checked={edit.requiredForAdmitCard} onChange={(e) => setEdit((x) => ({ ...x, requiredForAdmitCard: e.target.checked }))} /> Needed for admit card</label>
              <label className="flex items-center gap-2"><input type="checkbox" className="accent-indigo-600" checked={edit.isActive} onChange={(e) => setEdit((x) => ({ ...x, isActive: e.target.checked }))} /> Active</label>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
