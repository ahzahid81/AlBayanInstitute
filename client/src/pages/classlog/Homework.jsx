import { useState } from "react";
import { NotebookPen, Save, Pencil, Trash2 } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Field, Select, Input, Textarea, Spinner, Empty, Badge, Modal, useFetch, todayStr, fmtDate, errMsg, currentUser } from "../../components/ui";

// Homework for the teacher's own batches (all batches for admin). Homework is
// the homeWork field of a Class Log entry, so giving homework here writes to the
// same log: it fills in the day's entry for that subject, or starts one.
export default function Homework() {
  const me = currentUser();
  const [form, setForm] = useState({ batch: "", date: todayStr(), subject: "", homeWork: "" });
  const [filter, setFilter] = useState({ batch: "", from: "", to: "" });
  const [saving, setSaving] = useState(false);
  const [edit, setEdit] = useState(null);
  const [toast, setToast] = useState(null);
  const batches = useFetch("/batches?status=Running,Upcoming", { initial: [] });
  const batch = useFetch(form.batch ? `/batches/${form.batch}` : null);
  const qs = new URLSearchParams(Object.entries(filter).filter(([, v]) => v));
  const logs = useFetch(`/reports/all?${qs}`, { initial: [] });
  const subjects = batch.data?.course?.subjects?.length ? batch.data.course.subjects : batch.data ? [batch.data.course?.name || "Class"] : [];
  const batchOptions = (batches.data || []).map((b) => ({ value: b._id, label: `${b.course?.name} — ${b.name}` }));
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const rows = (logs.data || []).flatMap((r) => r.entries.filter((e) => e.homeWork?.trim()).map((e) => ({ ...e, report: r })));

  const save = async (e) => {
    e.preventDefault();
    if (!form.batch || !form.subject || !form.homeWork.trim()) return setToast({ message: "Choose batch and subject, and write the homework", type: "error" });
    setSaving(true);
    try {
      const { data: same } = await api.get(`/reports/all?batch=${form.batch}&from=${form.date}&to=${form.date}`);
      const report = (same || []).find((r) => r.date === form.date);
      const entry = report?.entries.find((x) => x.subject === form.subject);
      if (entry) await api.put(`/reports/${report._id}/${entry._id}`, { homeWork: form.homeWork });
      else await api.post("/reports/create", { batch: form.batch, date: form.date, subject: form.subject, homeWork: form.homeWork });
      setToast({ message: "Homework saved", type: "success" });
      setForm((f) => ({ ...f, subject: "", homeWork: "" }));
      logs.reload();
    } catch (err) {
      setToast({ message: errMsg(err), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const saveEdit = async () => {
    try {
      await api.put(`/reports/${edit.report._id}/${edit._id}`, { homeWork: edit.homeWork });
      setEdit(null);
      logs.reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    }
  };

  const clear = async (row) => {
    if (!window.confirm("Remove this homework? The class log entry stays.")) return;
    try { await api.put(`/reports/${row.report._id}/${row._id}`, { homeWork: "" }); logs.reload(); } catch (e) { setToast({ message: errMsg(e), type: "error" }); }
  };

  const canEdit = (entry) => me.role === "admin" || (entry.teacherId?._id || entry.teacherId) === me._id;

  return (
    <div className="max-w-6xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={NotebookPen} title="Homework" subtitle="Give homework to your batches and see what each batch has to do." />
      <div className="grid lg:grid-cols-5 gap-5">
        <Card title="Give homework" className="lg:col-span-2 h-fit">
          <form onSubmit={save} className="space-y-4">
            <Field label="Batch" required><Select value={form.batch} onChange={(e) => setForm((f) => ({ ...f, batch: e.target.value, subject: "" }))} placeholder="Choose batch" options={batchOptions} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date"><Input type="date" max={todayStr()} value={form.date} onChange={set("date")} /></Field>
              <Field label="Subject / book" required>
                {subjects.length ? <Select value={form.subject} onChange={set("subject")} placeholder="Choose" options={subjects} /> : <Input value={form.subject} onChange={set("subject")} />}
              </Field>
            </div>
            <Field label="Homework" required><Textarea rows={4} value={form.homeWork} onChange={set("homeWork")} placeholder="What students must do before the next class" /></Field>
            <p className="text-xs text-gray-500">This is saved in the Class Log for that day, so students see it in their portal.</p>
            <Button type="submit" icon={Save} loading={saving} className="w-full">Save homework</Button>
          </form>
        </Card>
        <div className="lg:col-span-3 space-y-4">
          <Card>
            <div className="grid sm:grid-cols-4 gap-3">
              <Select className="sm:col-span-2" value={filter.batch} onChange={(e) => setFilter((f) => ({ ...f, batch: e.target.value }))} placeholder={me.role === "admin" ? "All batches" : "All my batches"} options={batchOptions} />
              <Input type="date" value={filter.from} onChange={(e) => setFilter((f) => ({ ...f, from: e.target.value }))} />
              <Input type="date" value={filter.to} onChange={(e) => setFilter((f) => ({ ...f, to: e.target.value }))} />
            </div>
          </Card>
          {logs.loading ? <Spinner /> : !rows.length ? <Card><Empty icon={NotebookPen} title="No homework yet" text="Homework you give here or in the Class Log shows up in this list." /></Card> : (
            <div className="space-y-3">
              {rows.map((e) => (
                <div key={e._id} className="group relative overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all">
                  <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-indigo-500 to-emerald-500" />
                  <div className="pl-5 pr-4 py-4 flex gap-4">
                    <div className="hidden sm:flex w-14 flex-shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-indigo-50 to-emerald-50 text-indigo-700 py-2">
                      <span className="text-xl font-bold leading-none">{e.report.date?.slice(8, 10)}</span>
                      <span className="text-[10px] font-semibold uppercase tracking-wide mt-1">{new Date(e.report.date).toLocaleString("en", { month: "short" })}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge color="indigo">{e.subject}</Badge>
                        <span className="text-xs text-gray-500">{e.report.course?.name} · {e.report.batch?.name}</span>
                        <span className="sm:hidden text-xs text-gray-400">· {fmtDate(e.report.date)}</span>
                      </div>
                      <p className="mt-2 text-[15px] leading-relaxed text-gray-800 whitespace-pre-line">{e.homeWork}</p>
                      <p className="mt-2 text-xs text-gray-400">Given by {e.takenBy?.name || e.teacherId?.name || "—"}</p>
                    </div>
                    {canEdit(e) && <div className="flex flex-col sm:flex-row gap-1"><Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEdit({ ...e })} /><Button size="sm" variant="ghost" icon={Trash2} className="text-red-500" onClick={() => clear(e)} /></div>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Edit homework" footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button icon={Save} onClick={saveEdit}>Save</Button></>}>
        {edit && <Field label={`${edit.subject} · ${fmtDate(edit.report.date)}`}><Textarea rows={4} value={edit.homeWork || ""} onChange={(e) => setEdit((x) => ({ ...x, homeWork: e.target.value }))} /></Field>}
      </Modal>
    </div>
  );
}
