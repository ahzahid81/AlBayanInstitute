import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Save, Camera, UserPlus, CheckCircle2, Wallet, User } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Field, Input, Select, Textarea, Button, Spinner, useCoursesAndBatches, errMsg, toInputDate, todayStr, fileUrl } from "../../components/ui";

const EMPTY = {
  name: "", nameBn: "", mobile: "", email: "", gender: "", dateOfBirth: "", bloodGroup: "", nationality: "Bangladeshi",
  occupation: "", education: "", fatherName: "", motherName: "", guardianName: "", guardianRelation: "", guardianMobile: "",
  emergencyContact: "", presentAddress: "", permanentAddress: "", admissionDate: todayStr(), status: "Active", remarks: "",
};

export default function StudentForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [course, setCourse] = useState("");
  const [batch, setBatch] = useState(params.get("batch") || "");
  const [roll, setRoll] = useState("");
  const [photo, setPhoto] = useState(null);
  const [existingPhoto, setExistingPhoto] = useState("");
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [done, setDone] = useState(null);
  const fileRef = useRef(null);
  const { courses, batches } = useCoursesAndBatches();
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    const b = batches.find((x) => x._id === batch);
    if (b && !course) setCourse(b.course?._id || "");
  }, [batches, batch, course]);

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/students/${id}`)
      .then(({ data: s }) => {
        setForm(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, ["dateOfBirth", "admissionDate"].includes(k) ? toInputDate(s[k]) : s[k] ?? ""])));
        setExistingPhoto(s.photo || "");
      })
      .catch((e) => setToast({ message: errMsg(e), type: "error" }))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setToast({ message: "Student name is required", type: "error" });
    if (!form.mobile.trim()) return setToast({ message: "Mobile number is required", type: "error" });
    if (!form.gender) return setToast({ message: "Please choose gender", type: "error" });
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v ?? ""));
      if (photo) fd.append("photo", photo);
      if (!isEdit && batch) { fd.append("batch", batch); fd.append("roll", roll); }
      const cfg = { headers: { "Content-Type": "multipart/form-data" } };
      if (isEdit) {
        await api.put(`/students/${id}`, fd, cfg);
        navigate(`/students/${id}`);
      } else {
        const res = await api.post("/students/create", fd, cfg);
        setDone(res.data);
      }
    } catch (err) {
      setToast({ message: errMsg(err, "Failed to save"), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    const s = done.student;
    return (
      <div className="max-w-xl mx-auto">
        <Card>
          <div className="text-center py-4">
            <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
            <h2 className="text-2xl font-bold text-gray-900 mt-3">Admission complete</h2>
            <p className="text-gray-500 mt-1">{s.name}</p>
            <div className="grid grid-cols-2 gap-3 mt-6 text-left">
              <div className="rounded-xl bg-indigo-50 p-4"><p className="text-xs text-indigo-600 font-semibold">Student ID</p><p className="text-xl font-bold font-mono">{s.studentId}</p></div>
              <div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs text-emerald-600 font-semibold">Portal password</p><p className="text-xl font-bold font-mono">{done.password || s.mobile}</p></div>
            </div>
            {done.enrollment && <p className="text-sm text-gray-600 mt-4">Enrolled with roll {done.enrollment.roll}.</p>}
            {done.warning && <p className="text-sm text-red-600 mt-4">Not enrolled: {done.warning}</p>}
            <div className="flex flex-wrap justify-center gap-2 mt-6">
              <Button icon={Wallet} onClick={() => navigate(`/finance/collect?student=${s._id}`)}>Collect admission fee</Button>
              <Button variant="secondary" icon={User} onClick={() => navigate(`/students/${s._id}`)}>Open profile</Button>
              <Button variant="ghost" icon={UserPlus} onClick={() => { setDone(null); setForm(EMPTY); setPhoto(null); setRoll(""); }}>Admit another</Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const courseBatches = batches.filter((b) => (!course || b.course?._id === course) && ["Upcoming", "Running"].includes(b.status));
  const preview = photo ? URL.createObjectURL(photo) : fileUrl(existingPhoto);

  return (
    <div className="max-w-5xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={UserPlus} title={isEdit ? "Edit Student" : "New Admission"} subtitle={isEdit ? "" : "Create the student profile and enroll them in a course batch. One student can join more courses later."}
        actions={<Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(-1)}>Back</Button>} />
      {loading ? <Spinner /> : (
        <form onSubmit={submit} className="space-y-5">
          {!isEdit && (
            <Card title="Course and batch">
              <div className="grid sm:grid-cols-3 gap-4">
                <Field label="Course"><Select value={course} onChange={(e) => { setCourse(e.target.value); setBatch(""); }} placeholder="Choose course" options={courses.filter((c) => c.status !== "Archived").map((c) => ({ value: c._id, label: c.name }))} /></Field>
                <Field label="Batch" hint="Can be added later from the profile"><Select value={batch} onChange={(e) => setBatch(e.target.value)} placeholder="Choose batch" options={courseBatches.map((b) => ({ value: b._id, label: `${b.name} (${b.code})${b.capacity ? ` · ${b.enrolled}/${b.capacity}` : ""}` }))} /></Field>
                <Field label="Roll" hint="Empty = next number"><Input value={roll} onChange={(e) => setRoll(e.target.value)} /></Field>
              </div>
            </Card>
          )}
          <Card title="Student">
            <div className="flex flex-col md:flex-row gap-6">
              <div className="flex flex-col items-center gap-2">
                <button type="button" onClick={() => fileRef.current?.click()} className="w-32 h-32 rounded-2xl border-2 border-dashed border-gray-200 overflow-hidden flex items-center justify-center text-gray-400 hover:border-indigo-300">
                  {preview ? <img src={preview} alt="" className="w-full h-full object-cover" /> : <Camera className="w-8 h-8" />}
                </button>
                <span className="text-xs text-gray-400">Photo (optional)</span>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && setPhoto(e.target.files[0])} />
              </div>
              <div className="flex-1 grid sm:grid-cols-2 gap-4">
                <Field label="Full name (English)" required><Input value={form.name} onChange={set("name")} /></Field>
                <Field label="Name (Bangla)"><Input value={form.nameBn} onChange={set("nameBn")} /></Field>
                <Field label="Mobile" required ><Input value={form.mobile} onChange={set("mobile")} placeholder="01XXXXXXXXX" /></Field>
                <Field label="Gender" required><Select value={form.gender} onChange={set("gender")} placeholder="Choose" options={["Male", "Female"]} /></Field>
                <Field label="Email"><Input type="email" value={form.email} onChange={set("email")} /></Field>
                <Field label="Date of birth"><Input type="date" value={form.dateOfBirth} onChange={set("dateOfBirth")} /></Field>
                <Field label="Occupation"><Input value={form.occupation} onChange={set("occupation")} placeholder="Student, job holder, imam..." /></Field>
                <Field label="Education"><Input value={form.education} onChange={set("education")} placeholder="Alim, HSC, Honours..." /></Field>
                <Field label="Blood group"><Select value={form.bloodGroup} onChange={set("bloodGroup")} placeholder="—" options={["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]} /></Field>
                <Field label="Admission date"><Input type="date" value={form.admissionDate} onChange={set("admissionDate")} /></Field>
              </div>
            </div>
          </Card>
          <Card title="Family and address">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Field label="Father's name"><Input value={form.fatherName} onChange={set("fatherName")} /></Field>
              <Field label="Mother's name"><Input value={form.motherName} onChange={set("motherName")} /></Field>
              <Field label="Guardian's name"><Input value={form.guardianName} onChange={set("guardianName")} /></Field>
              <Field label="Guardian relation"><Input value={form.guardianRelation} onChange={set("guardianRelation")} /></Field>
              <Field label="Guardian mobile"><Input value={form.guardianMobile} onChange={set("guardianMobile")} /></Field>
              <Field label="Emergency contact"><Input value={form.emergencyContact} onChange={set("emergencyContact")} /></Field>
              <Field label="Present address" className="lg:col-span-3 sm:col-span-2"><Input value={form.presentAddress} onChange={set("presentAddress")} /></Field>
              <Field label="Permanent address" className="lg:col-span-3 sm:col-span-2"><Input value={form.permanentAddress} onChange={set("permanentAddress")} /></Field>
            </div>
          </Card>
          <Card title="Other">
            <div className="grid sm:grid-cols-3 gap-4">
              {isEdit && <Field label="Status"><Select value={form.status} onChange={set("status")} options={["Active", "Inactive", "Alumni"]} /></Field>}
              <Field label="Remarks" className={isEdit ? "sm:col-span-2" : "sm:col-span-3"}><Textarea rows={2} value={form.remarks} onChange={set("remarks")} /></Field>
            </div>
          </Card>
          <div className="flex gap-3">
            <Button type="submit" icon={Save} loading={saving}>{isEdit ? "Save changes" : "Admit student"}</Button>
            <Link to="/students"><Button type="button" variant="secondary">Cancel</Button></Link>
          </div>
        </form>
      )}
    </div>
  );
}
