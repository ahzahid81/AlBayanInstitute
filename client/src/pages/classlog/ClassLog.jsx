import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BookOpen, Save, Trash2, Pencil, AlertCircle } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Field, Select, Input, Textarea, Spinner, Empty, Badge, Modal, useFetch, todayStr, fmtDate, errMsg, currentUser } from "../../components/ui";

export default function ClassLog() {
  const [params] = useSearchParams();
  const me = currentUser();
  const [form, setForm] = useState({ batch: params.get("batch") || "", date: todayStr(), subject: "", classWork: "", homeWork: "", takenBy: "" });
  const [filter, setFilter] = useState({ batch: params.get("batch") || "", from: "", to: "" });
  const [saving, setSaving] = useState(false);
  const [edit, setEdit] = useState(null);
  const [toast, setToast] = useState(null);
  const batches = useFetch("/batches?status=Running,Upcoming", { initial: [] });
  const batch = useFetch(form.batch ? `/batches/${form.batch}` : null);
  const teachers = useFetch("/teachers", { initial: [] });
  const pending = useFetch("/reports/pending-summary");
  const qs = new URLSearchParams(Object.entries(filter).filter(([, v]) => v));
  const logs = useFetch(`/reports/all?${qs}`, { initial: [] });
  const subjects = batch.data?.course?.subjects?.length ? batch.data.course.subjects : batch.data ? [batch.data.course?.name || "Class"] : [];
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.batch || !form.subject) return setToast({ message: "Choose batch and subject", type: "error" });
    setSaving(true);
    try {
      await api.post("/reports/create", form);
      setToast({ message: "Class log saved", type: "success" });
      setForm((f) => ({ ...f, subject: "", classWork: "", homeWork: "", takenBy: "" }));
      logs.reload();
      pending.reload();
    } catch (err) {
      setToast({ message: errMsg(err), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const saveEdit = async () => {
    try {
      await api.put(`/reports/${edit.reportId}/${edit._id}`, { subject: edit.subject, classWork: edit.classWork, homeWork: edit.homeWork });
      setEdit(null);
      logs.reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    }
  };

  const remove = async (report, entry) => {
    if (!window.confirm("Delete this entry?")) return;
    try { await api.delete(`/reports/${report._id}/${entry._id}`); logs.reload(); pending.reload(); } catch (e) { setToast({ message: errMsg(e), type: "error" }); }
  };

  const canEdit = (entry) => me.role === "admin" || (entry.teacherId?._id || entry.teacherId) === me._id;

  return (
    <div className="max-w-6xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={BookOpen} title="Class Log" subtitle="What was taught in each class, and the homework." />
      {pending.data?.pending?.length > 0 && (
        <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="font-semibold text-amber-900 flex items-center gap-2"><AlertCircle className="w-4 h-4" /> Not logged yet today</p>
          <div className="flex flex-wrap gap-2 mt-2">
            {pending.data.pending.map((p) => (
              <button key={p.batch._id} onClick={() => setForm((f) => ({ ...f, batch: p.batch._id, subject: p.missing[0], date: todayStr() }))} className="text-sm px-3 py-1.5 rounded-xl bg-white border border-amber-200 hover:border-amber-400">
                {p.batch.course} · {p.batch.name}: <b>{p.missing.join(", ")}</b>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="grid lg:grid-cols-5 gap-5">
        <Card title="Write a log" className="lg:col-span-2 h-fit">
          <form onSubmit={save} className="space-y-4">
            <Field label="Batch" required><Select value={form.batch} onChange={(e) => setForm((f) => ({ ...f, batch: e.target.value, subject: "" }))} placeholder="Choose batch" options={(batches.data || []).map((b) => ({ value: b._id, label: `${b.course?.name} — ${b.name}` }))} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date"><Input type="date" max={todayStr()} value={form.date} onChange={set("date")} /></Field>
              <Field label="Subject / book" required>
                {subjects.length ? <Select value={form.subject} onChange={set("subject")} placeholder="Choose" options={subjects} /> : <Input value={form.subject} onChange={set("subject")} />}
              </Field>
            </div>
            <Field label="Class work"><Textarea rows={3} value={form.classWork} onChange={set("classWork")} placeholder="Lesson, pages, topic covered" /></Field>
            <Field label="Homework"><Textarea rows={2} value={form.homeWork} onChange={set("homeWork")} /></Field>
            <Field label="Taken by (if someone else took the class)"><Select value={form.takenBy} onChange={set("takenBy")} placeholder="Me" options={(teachers.data || []).filter((t) => t._id !== me._id).map((t) => ({ value: t._id, label: t.name }))} /></Field>
            <Button type="submit" icon={Save} loading={saving} className="w-full">Save log</Button>
          </form>
        </Card>
        <div className="lg:col-span-3 space-y-4">
          <Card>
            <div className="grid sm:grid-cols-4 gap-3">
              <Select className="sm:col-span-2" value={filter.batch} onChange={(e) => setFilter((f) => ({ ...f, batch: e.target.value }))} placeholder="All my batches" options={(batches.data || []).map((b) => ({ value: b._id, label: `${b.course?.name} — ${b.name}` }))} />
              <Input type="date" value={filter.from} onChange={(e) => setFilter((f) => ({ ...f, from: e.target.value }))} />
              <Input type="date" value={filter.to} onChange={(e) => setFilter((f) => ({ ...f, to: e.target.value }))} />
            </div>
          </Card>
          {logs.loading ? <Spinner /> : !(logs.data || []).length ? <Card><Empty icon={BookOpen} title="No class logs yet" /></Card> : (logs.data || []).map((r) => (
            <Card key={r._id} title={<span>{fmtDate(r.date)} <span className="text-gray-400 font-normal">· {r.course?.name} · {r.batch?.name}</span></span>}>
              <div className="space-y-3">
                {r.entries.map((e) => (
                  <div key={e._id} className="flex gap-3">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2"><Badge color="indigo">{e.subject}</Badge><span className="text-xs text-gray-500">{e.takenBy?.name ? `${e.takenBy.name} (for ${e.teacherId?.name})` : e.teacherId?.name}</span></div>
                      {e.classWork && <p className="text-sm text-gray-800 mt-1 whitespace-pre-line">{e.classWork}</p>}
                      {e.homeWork && <p className="text-sm text-emerald-800 mt-1 whitespace-pre-line"><b>Homework:</b> {e.homeWork}</p>}
                    </div>
                    {canEdit(e) && <div className="flex gap-1"><Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEdit({ ...e, reportId: r._id })} /><Button size="sm" variant="ghost" icon={Trash2} className="text-red-500" onClick={() => remove(r, e)} /></div>}
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Edit entry" footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button icon={Save} onClick={saveEdit}>Save</Button></>}>
        {edit && <div className="space-y-3">
          <Field label="Subject"><Input value={edit.subject} onChange={(e) => setEdit((x) => ({ ...x, subject: e.target.value }))} /></Field>
          <Field label="Class work"><Textarea value={edit.classWork || ""} onChange={(e) => setEdit((x) => ({ ...x, classWork: e.target.value }))} /></Field>
          <Field label="Homework"><Textarea value={edit.homeWork || ""} onChange={(e) => setEdit((x) => ({ ...x, homeWork: e.target.value }))} /></Field>
        </div>}
      </Modal>
    </div>
  );
}
