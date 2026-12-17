import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, ImagePlus, X, Library } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { Card, Button, Field, Input, Textarea, Select, Spinner, PageHeader, COURSE_CATEGORIES, errMsg, fileUrl } from "../../components/ui";
import { COURSE_TYPES } from "../../lib/courseOptions";

const EMPTY = {
  name: "", nameBn: "", code: "", category: "Arabic Language", description: "", instructor: "",
  duration: "", durationMonths: "", courseType: "monthly", feeAmount: "", subjects: "",
  isPublic: true, status: "Active", order: 0,
};

export default function CourseForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [existing, setExisting] = useState("");
  const [removeThumb, setRemoveThumb] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const fileRef = useRef(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? (e.target.type === "checkbox" ? e.target.checked : e.target.value) : e }));

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/courses/${id}`)
      .then(({ data: c }) => {
        setForm({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, c[k] ?? EMPTY[k]])), subjects: (c.subjects || []).join("\n"), durationMonths: c.durationMonths || "", feeAmount: c.feeAmount || "" });
        setExisting(c.thumbnail || "");
      })
      .catch((e) => setToast({ message: errMsg(e), type: "error" }))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setToast({ message: "Course name is required", type: "error" });
    setSaving(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => data.append(k, typeof v === "boolean" ? String(v) : String(v ?? "")));
      if (file) data.append("thumbnail", file);
      else if (isEdit && removeThumb) data.append("removeThumbnail", "true");
      const cfg = { headers: { "Content-Type": "multipart/form-data" } };
      if (isEdit) await api.put(`/courses/${id}`, data, cfg);
      else await api.post("/courses", data, cfg);
      setToast({ message: isEdit ? "Course updated" : "Course created", type: "success" });
      setTimeout(() => navigate("/academics/courses"), 600);
    } catch (err) {
      setToast({ message: errMsg(err, "Failed to save"), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const preview = file ? URL.createObjectURL(file) : fileUrl(existing);

  return (
    <div className="max-w-4xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={Library} title={isEdit ? "Edit Course" : "New Course"} subtitle="Fees are set in Fee Settings. The price here is only what the website shows." actions={<Button variant="secondary" icon={ArrowLeft} onClick={() => navigate("/academics/courses")}>Courses</Button>} />
      {loading ? <Spinner /> : (
        <form onSubmit={submit} className="space-y-5">
          <Card title="Course">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Course name (English)" required><Input value={form.name} onChange={set("name")} placeholder="e.g. Arabic Language Course" /></Field>
              <Field label="Course name (Bangla)"><Input value={form.nameBn} onChange={set("nameBn")} placeholder="যেমন: আরবি ভাষা কোর্স" /></Field>
              <Field label="Short code" hint="Used in batch codes, e.g. ALC → ALC-26-01"><Input value={form.code} onChange={set("code")} placeholder="ALC" maxLength={8} /></Field>
              <Field label="Category"><Select value={form.category} onChange={set("category")} options={COURSE_CATEGORIES} /></Field>
              <Field label="Instructor / teacher (shown on website)"><Input value={form.instructor} onChange={set("instructor")} /></Field>
              <Field label="Display order" hint="Smaller numbers show first"><Input type="number" value={form.order} onChange={set("order")} /></Field>
              <Field label="Description" className="sm:col-span-2"><Textarea rows={4} value={form.description} onChange={set("description")} placeholder="What students learn, who it is for..." /></Field>
            </div>
          </Card>
          <Card title="Duration and subjects">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Duration in months" hint="Used to bill monthly fees when a batch has no end date"><Input type="number" min="0" value={form.durationMonths} onChange={set("durationMonths")} /></Field>
              <Field label="Duration text (website)" hint="e.g. 6 months, 1 year"><Input value={form.duration} onChange={set("duration")} /></Field>
              <Field label="Subjects / books" hint="One per line. Exams start with these subjects." className="sm:col-span-2"><Textarea rows={4} value={form.subjects} onChange={set("subjects")} placeholder={"Nahw\nSarf\nQiraah"} /></Field>
            </div>
          </Card>
          <Card title="Website">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Price shown on website (৳)"><Input type="number" min="0" value={form.feeAmount} onChange={set("feeAmount")} /></Field>
              <Field label="Price is per"><Select value={form.courseType} onChange={set("courseType")} options={COURSE_TYPES} /></Field>
              <Field label="Status"><Select value={form.status} onChange={set("status")} options={["Active", "Archived"]} /></Field>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mt-6">
                <input type="checkbox" checked={form.isPublic} onChange={set("isPublic")} className="w-4 h-4 rounded accent-indigo-600" /> Show on the public website
              </label>
              <div className="sm:col-span-2">
                <span className="block text-xs font-semibold text-gray-600 mb-1.5">Thumbnail</span>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFile(f); setRemoveThumb(false); } }} />
                {preview ? (
                  <div className="relative">
                    <img src={preview} alt="" className="w-full max-h-56 object-cover rounded-xl border border-gray-200" />
                    <button type="button" onClick={() => { setFile(null); setExisting(""); setRemoveThumb(true); if (fileRef.current) fileRef.current.value = ""; }} className="absolute top-3 right-3 p-2 rounded-lg bg-white shadow text-gray-500 hover:text-red-500"><X className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <button type="button" onClick={() => fileRef.current?.click()} className="w-full border-2 border-dashed border-gray-200 rounded-xl p-8 flex flex-col items-center gap-2 text-gray-400 hover:border-indigo-300 hover:text-indigo-500">
                    <ImagePlus className="w-8 h-8" /><span className="text-sm font-medium">Choose an image</span>
                  </button>
                )}
              </div>
            </div>
          </Card>
          <div className="flex gap-3">
            <Button type="submit" icon={Save} loading={saving}>{isEdit ? "Save changes" : "Create course"}</Button>
            <Button type="button" variant="secondary" onClick={() => navigate("/academics/courses")}>Cancel</Button>
          </div>
        </form>
      )}
    </div>
  );
}
