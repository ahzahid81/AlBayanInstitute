import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { ImagePlus, Loader2, ArrowLeft, Save, X } from "lucide-react";
import { COURSE_TYPES, FEE_TYPES } from "../../lib/courseOptions";

const EMPTY = {
  name: "",
  instructor: "",
  courseType: "",
  feeType: "",
  duration: "",
  feeAmount: "",
};

const inputClass =
  "w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition";

function Field({ label, required, hint, children }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}{" "}
        {hint && <span className="text-gray-400 font-normal">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

function OptionPicker({ options, value, onChange }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition ${
            value === o.value
              ? "bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-200"
              : "bg-gray-50 border-gray-200 text-gray-700 hover:border-indigo-300"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function CourseForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState(EMPTY);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [existingThumbnail, setExistingThumbnail] = useState("");
  const [removeThumbnail, setRemoveThumbnail] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const thumbInputRef = useRef(null);

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/courses/${id}`)
      .then((res) => {
        const c = res.data;
        setForm({
          name: c.name || "",
          instructor: c.instructor || "",
          courseType: c.courseType || "",
          feeType: c.feeType || "",
          duration: c.duration || "",
          feeAmount: c.feeAmount ?? "",
        });
        setExistingThumbnail(c.thumbnail || "");
      })
      .catch((error) =>
        setToast({ message: error.response?.data?.message || "Failed to load course", type: "error" })
      )
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const validate = () => {
    if (!form.name.trim()) return "Course name is required";
    if (!form.instructor.trim()) return "Course instructor is required";
    if (!form.courseType) return "Choose a course type";
    if (!form.feeType) return "Choose a fee type";
    const amount = Number(form.feeAmount);
    if (String(form.feeAmount).trim() === "" || !Number.isFinite(amount) || amount < 0) {
      return "Enter a valid fee amount";
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setToast({ message: problem, type: "error" });
      return;
    }

    setSaving(true);
    try {
      const data = new FormData();
      data.append("name", form.name.trim());
      data.append("instructor", form.instructor.trim());
      data.append("courseType", form.courseType);
      data.append("feeType", form.feeType);
      data.append("duration", form.duration.trim());
      data.append("feeAmount", String(form.feeAmount).trim());
      if (thumbnailFile) data.append("thumbnail", thumbnailFile);
      else if (isEdit && removeThumbnail) data.append("removeThumbnail", "true");

      const config = { headers: { "Content-Type": "multipart/form-data" } };
      if (isEdit) await api.put(`/courses/${id}`, data, config);
      else await api.post("/courses", data, config);

      setToast({ message: isEdit ? "Course updated" : "Course created", type: "success" });
      setTimeout(() => navigate("/admin/courses"), 700);
    } catch (error) {
      setToast({ message: error.response?.data?.message || "Failed to save", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const previewSrc = thumbnailFile ? URL.createObjectURL(thumbnailFile) : existingThumbnail;

  return (
    <div className="max-w-3xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />

      <div className="flex items-center justify-between gap-4 mb-6">
        <button
          onClick={() => navigate("/admin/courses")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-gray-900 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Courses
        </button>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{isEdit ? "Edit Course" : "New Course"}</h1>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
          <p className="text-sm text-gray-400 mt-4">Loading course...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6 bg-white rounded-2xl border border-gray-200 p-6 sm:p-8">
          <Field label="Course Name" required>
            <input
              type="text"
              value={form.name}
              onChange={(e) => set("name")(e.target.value)}
              placeholder="e.g. Arabic Language Foundation"
              className={inputClass}
            />
          </Field>

          <Field label="Course Instructor" required>
            <input
              type="text"
              value={form.instructor}
              onChange={(e) => set("instructor")(e.target.value)}
              placeholder="e.g. Ustadh Abdullah"
              className={inputClass}
            />
          </Field>

          <Field label="Course Type" required>
            <OptionPicker options={COURSE_TYPES} value={form.courseType} onChange={set("courseType")} />
          </Field>

          <Field label="Course Fee Type" required>
            <OptionPicker options={FEE_TYPES} value={form.feeType} onChange={set("feeType")} />
          </Field>

          <div className="grid sm:grid-cols-2 gap-6">
            <Field label="Course Duration" hint="(e.g. 6 months)">
              <input
                type="text"
                value={form.duration}
                onChange={(e) => set("duration")(e.target.value)}
                placeholder="e.g. 6 months"
                className={inputClass}
              />
            </Field>

            <Field label="Course Fee Amount (৳)" required>
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={form.feeAmount}
                onChange={(e) => set("feeAmount")(e.target.value)}
                placeholder="e.g. 1500"
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Course Thumbnail" hint="(optional — JPG, PNG, WEBP, max 5 MB)">
            <input
              ref={thumbInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setThumbnailFile(file);
                setRemoveThumbnail(false);
              }}
            />
            {previewSrc ? (
              <div className="relative">
                <img src={previewSrc} alt="Thumbnail preview" className="w-full max-h-64 object-cover rounded-xl border border-gray-200" />
                <button
                  type="button"
                  onClick={() => {
                    setThumbnailFile(null);
                    setExistingThumbnail("");
                    setRemoveThumbnail(true);
                    if (thumbInputRef.current) thumbInputRef.current.value = "";
                  }}
                  className="absolute top-3 right-3 p-2 rounded-lg bg-white shadow-md text-gray-500 hover:text-red-500 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => thumbInputRef.current?.click()}
                className="w-full border-2 border-dashed border-gray-200 rounded-xl p-8 flex flex-col items-center justify-center gap-2 text-gray-400 hover:border-indigo-300 hover:text-indigo-500 transition"
              >
                <ImagePlus className="w-8 h-8" />
                <span className="text-sm font-medium">Click to choose the course thumbnail</span>
              </button>
            )}
          </Field>

          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition shadow-lg shadow-indigo-200 disabled:opacity-60 w-full sm:w-auto justify-center"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isEdit ? "Save Changes" : "Create Course"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin/courses")}
              className="inline-flex items-center gap-2 px-6 py-3 bg-gray-100 text-gray-700 rounded-xl text-sm font-semibold hover:bg-gray-200 transition w-full sm:w-auto justify-center"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
