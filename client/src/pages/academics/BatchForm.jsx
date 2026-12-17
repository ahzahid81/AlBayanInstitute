import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Save, Layers } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Field, Input, Select, Textarea, Button, Spinner, useFetch, errMsg, toInputDate, WEEK_DAYS, BATCH_STATUSES, cx } from "../../components/ui";

const EMPTY = { course: "", name: "", code: "", startDate: "", endDate: "", days: [], startTime: "", endTime: "", mode: "Offline", venue: "", capacity: "", teachers: [], status: "Upcoming", admissionOpen: true, remarks: "" };

export default function BatchForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ ...EMPTY, course: params.get("course") || "" });
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const courses = useFetch("/courses?all=1", { initial: [] });
  const teachers = useFetch("/teachers", { initial: [] });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? (e.target.type === "checkbox" ? e.target.checked : e.target.value) : e }));
  const toggle = (k, v) => setForm((f) => ({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] }));

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/batches/${id}`)
      .then(({ data: b }) => setForm({
        ...EMPTY, ...b, course: b.course?._id || b.course, startDate: toInputDate(b.startDate), endDate: toInputDate(b.endDate),
        teachers: (b.teachers || []).map((t) => t._id || t), capacity: b.capacity || "", days: b.days || [],
      }))
      .catch((e) => setToast({ message: errMsg(e), type: "error" }))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.course) return setToast({ message: "Please choose a course", type: "error" });
    if (!form.name.trim()) return setToast({ message: "Batch name is required", type: "error" });
    setSaving(true);
    try {
      const body = { course: form.course, name: form.name, code: form.code, startDate: form.startDate, endDate: form.endDate, days: form.days, startTime: form.startTime, endTime: form.endTime, mode: form.mode, venue: form.venue, capacity: form.capacity, teachers: form.teachers, status: form.status, admissionOpen: form.admissionOpen, remarks: form.remarks };
      const res = isEdit ? await api.put(`/batches/${id}`, body) : await api.post("/batches", body);
      navigate(`/academics/batches/${res.data.batch._id}`);
    } catch (err) {
      setToast({ message: errMsg(err, "Failed to save"), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const teacherList = (teachers.data || []).filter((t) => t.role !== "account-manager");

  return (
    <div className="max-w-4xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={Layers} title={isEdit ? "Edit Batch" : "New Batch"} actions={<Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(-1)}>Back</Button>} />
      {loading ? <Spinner /> : (
        <form onSubmit={submit} className="space-y-5">
          <Card title="Batch">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Course" required><Select value={form.course} onChange={set("course")} placeholder="Choose course" options={(courses.data || []).map((c) => ({ value: c._id, label: c.name }))} disabled={isEdit} /></Field>
              <Field label="Batch name" required><Input value={form.name} onChange={set("name")} placeholder="e.g. Batch 5 (Evening)" /></Field>
              <Field label="Batch code" hint={isEdit ? "" : "Leave empty to create one automatically"}><Input value={form.code} onChange={set("code")} placeholder="ALC-26-01" /></Field>
              <Field label="Status"><Select value={form.status} onChange={set("status")} options={BATCH_STATUSES} /></Field>
              <Field label="Start date"><Input type="date" value={form.startDate} onChange={set("startDate")} /></Field>
              <Field label="End date" hint="Monthly fees are billed up to this month"><Input type="date" value={form.endDate} onChange={set("endDate")} /></Field>
              <Field label="Seats" hint="0 or empty means no limit"><Input type="number" min="0" value={form.capacity} onChange={set("capacity")} /></Field>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mt-6">
                <input type="checkbox" checked={form.admissionOpen} onChange={set("admissionOpen")} className="w-4 h-4 accent-indigo-600" /> Admission open (shown on the website)
              </label>
            </div>
          </Card>
          <Card title="Schedule">
            <div className="space-y-4">
              <Field label="Class days">
                <div className="flex flex-wrap gap-2">
                  {WEEK_DAYS.map((d) => (
                    <button type="button" key={d} onClick={() => toggle("days", d)} className={cx("px-3.5 py-2 rounded-xl text-sm font-semibold border", form.days.includes(d) ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-gray-600 border-gray-200")}>{d}</button>
                  ))}
                </div>
              </Field>
              <div className="grid sm:grid-cols-4 gap-4">
                <Field label="Start time"><Input type="time" value={form.startTime} onChange={set("startTime")} /></Field>
                <Field label="End time"><Input type="time" value={form.endTime} onChange={set("endTime")} /></Field>
                <Field label="Mode"><Select value={form.mode} onChange={set("mode")} options={["Offline", "Online", "Hybrid"]} /></Field>
                <Field label="Venue / room / link"><Input value={form.venue} onChange={set("venue")} /></Field>
              </div>
            </div>
          </Card>
          <Card title="Teachers">
            {teacherList.length === 0 ? <p className="text-sm text-gray-500">No teachers yet. Add them under Teachers.</p> : (
              <div className="flex flex-wrap gap-2">
                {teacherList.map((t) => (
                  <button type="button" key={t._id} onClick={() => toggle("teachers", t._id)} className={cx("px-3.5 py-2 rounded-xl text-sm font-medium border", form.teachers.includes(t._id) ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-gray-600 border-gray-200")}>{t.name}</button>
                ))}
              </div>
            )}
            <Field label="Remarks" className="mt-4"><Textarea value={form.remarks} onChange={set("remarks")} /></Field>
          </Card>
          <div className="flex gap-3">
            <Button type="submit" icon={Save} loading={saving}>{isEdit ? "Save changes" : "Create batch"}</Button>
            <Button type="button" variant="secondary" onClick={() => navigate(-1)}>Cancel</Button>
          </div>
        </form>
      )}
    </div>
  );
}
