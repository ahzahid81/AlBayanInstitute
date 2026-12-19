import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Camera, UserPlus, Clock, Copy, LogIn, Eye, EyeOff } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { Card, Field, Input, Select, Textarea, Button, errMsg } from "../../components/ui";
import { bdYear } from "../../utils/bdTime";
const logo = "/AlBayanLogo.png";

// Same sections and fields as the office's New Admission form, filled in by the student.
const EMPTY = {
  name: "", nameBn: "", mobile: "", email: "", gender: "", dateOfBirth: "", bloodGroup: "",
  occupation: "", education: "", fatherName: "", motherName: "", guardianName: "", guardianRelation: "", guardianMobile: "",
  emergencyContact: "", presentAddress: "", permanentAddress: "", remarks: "",
  course: "", courseStatus: "", password: "", confirm: "",
};
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function StudentRegister() {
  const [form, setForm] = useState(EMPTY);
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState("");
  const [courses, setCourses] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [done, setDone] = useState(null);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    api.get("/courses").then((r) => setCourses(Array.isArray(r.data) ? r.data : [])).catch(() => setCourses([]));
  }, []);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pickPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return setToast({ message: "Photo must be a JPG, PNG or WEBP picture.", type: "error" });
    if (file.size > 5 * 1024 * 1024) return setToast({ message: "Photo is too large. Please choose one under 5 MB.", type: "error" });
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = async (e) => {
    e.preventDefault();
    const error = (message) => setToast({ message, type: "error" });
    if (!form.course) return error("Please choose your course.");
    if (!form.courseStatus) return error("Please say if you study this course now or want to study it.");
    if (!photo && form.gender !== "Female") return error("Please upload your photo.");
    if (!form.name.trim()) return error("Please write your full name.");
    if (!form.mobile.trim()) return error("Mobile number is required.");
    if (!form.gender) return error("Please choose your gender.");
    if (form.password.length < 6) return error("Password must be at least 6 characters.");
    if (form.password !== form.confirm) return error("The two passwords do not match.");
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (k !== "confirm") fd.append(k, v ?? ""); });
      if (photo) fd.append("photo", photo);
      const res = await api.post("/auth/student-register", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setDone(res.data.student);
      window.scrollTo(0, 0);
    } catch (err) {
      error(errMsg(err, "Could not create your account. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(done.studentId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard not available: the ID is on screen to write down */
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link to="/student-login" className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 transition">
            <ArrowLeft className="w-4 h-4" /> Back to Student Login
          </Link>
          <Link to="/" className="text-sm text-gray-500 hover:text-gray-800 transition">Website</Link>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <div className="w-14 h-14 rounded-2xl bg-white shadow ring-1 ring-gray-100 flex items-center justify-center shrink-0">
            <img src={logo} alt="Al Bayan Institute" className="w-10 h-10 object-contain" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{done ? "Request sent" : "Create an account"}</h1>
            <p className="text-sm text-gray-500">
              {done ? "Waiting for admin approval" : "Fill in your details. The office will approve your account."}
            </p>
          </div>
        </div>

        {done ? (
          <div className="max-w-xl mx-auto">
            <Card>
              <div className="text-center py-4">
                <Clock className="w-14 h-14 text-amber-500 mx-auto" />
                <h2 className="text-2xl font-bold text-gray-900 mt-3">Assalamu alaikum, {done.name}</h2>
                <p className="text-gray-600 mt-2">Your account request has been sent. You can sign in after the admin approves it.</p>
                <div className="rounded-xl bg-indigo-50 p-4 mt-6 inline-flex items-center gap-4">
                  <div className="text-left">
                    <p className="text-xs text-indigo-600 font-semibold">Your Student ID</p>
                    <p className="text-2xl font-bold font-mono">{done.studentId}</p>
                  </div>
                  <button type="button" onClick={copyId} className="text-indigo-400 hover:text-indigo-700" title="Copy ID"><Copy className="w-5 h-5" /></button>
                </div>
                <p className="text-sm text-gray-500 mt-3">
                  {copied ? "Copied!" : "Write it down or take a screenshot. After approval you will sign in with this ID and your password."}
                </p>
                <div className="mt-6">
                  <Link to="/student-login"><Button icon={LogIn}>Go to Student Login</Button></Link>
                </div>
              </div>
            </Card>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <Card title="Course">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Course" required>
                  <Select value={form.course} onChange={set("course")} placeholder={courses.length ? "Choose course" : "Loading courses..."}
                    options={courses.map((c) => ({ value: c._id, label: c.name }))} />
                </Field>
                <div>
                  <span className="block text-xs font-semibold text-gray-700 mb-1.5">About this course <span className="text-red-500">*</span></span>
                  <div className="grid grid-cols-2 gap-2">
                    {[["Studying", "I study it now"], ["Want to study", "I want to study it"]].map(([value, text]) => (
                      <button key={value} type="button" onClick={() => setForm((f) => ({ ...f, courseStatus: value }))}
                        className={`py-2.5 px-2 rounded-xl text-sm font-semibold border transition ${form.courseStatus === value ? "bg-indigo-50 border-indigo-400 text-indigo-700" : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"}`}>
                        {text}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            <Card title="Student">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex flex-col items-center gap-2">
                  <button type="button" onClick={() => fileRef.current?.click()} className="w-32 h-32 rounded-2xl border-2 border-dashed border-gray-200 overflow-hidden flex items-center justify-center text-gray-400 hover:border-indigo-300">
                    {preview ? <img src={preview} alt="" className="w-full h-full object-cover" /> : <Camera className="w-8 h-8" />}
                  </button>
                  <span className="text-xs text-gray-500">Photo {form.gender === "Female" ? "(optional)" : <span className="text-red-500">*</span>}</span>
                  <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pickPhoto} />
                </div>
                <div className="flex-1 grid sm:grid-cols-2 gap-4">
                  <Field label="Full name (English)" required><Input value={form.name} onChange={set("name")} /></Field>
                  <Field label="Name (Bangla)"><Input value={form.nameBn} onChange={set("nameBn")} /></Field>
                  <Field label="Mobile" required><Input type="tel" value={form.mobile} onChange={set("mobile")} placeholder="01XXXXXXXXX" /></Field>
                  <Field label="Gender" required><Select value={form.gender} onChange={set("gender")} placeholder="Choose" options={["Male", "Female"]} /></Field>
                  <Field label="Email"><Input type="email" value={form.email} onChange={set("email")} /></Field>
                  <Field label="Date of birth"><Input type="date" value={form.dateOfBirth} onChange={set("dateOfBirth")} /></Field>
                  <Field label="Occupation"><Input value={form.occupation} onChange={set("occupation")} placeholder="Student, job holder, imam..." /></Field>
                  <Field label="Education"><Input value={form.education} onChange={set("education")} placeholder="Alim, HSC, Honours..." /></Field>
                  <Field label="Blood group"><Select value={form.bloodGroup} onChange={set("bloodGroup")} placeholder="—" options={["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]} /></Field>
                </div>
              </div>
            </Card>

            <Card title="Family and address">
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <Field label="Father's name"><Input value={form.fatherName} onChange={set("fatherName")} /></Field>
                <Field label="Mother's name"><Input value={form.motherName} onChange={set("motherName")} /></Field>
                <Field label="Guardian's name"><Input value={form.guardianName} onChange={set("guardianName")} /></Field>
                <Field label="Guardian relation"><Input value={form.guardianRelation} onChange={set("guardianRelation")} /></Field>
                <Field label="Guardian mobile"><Input type="tel" value={form.guardianMobile} onChange={set("guardianMobile")} /></Field>
                <Field label="Emergency contact"><Input value={form.emergencyContact} onChange={set("emergencyContact")} /></Field>
                <Field label="Present address" className="lg:col-span-3 sm:col-span-2"><Input value={form.presentAddress} onChange={set("presentAddress")} /></Field>
                <Field label="Permanent address" className="lg:col-span-3 sm:col-span-2"><Input value={form.permanentAddress} onChange={set("permanentAddress")} /></Field>
              </div>
            </Card>

            <Card title="Other">
              <Field label="Remarks"><Textarea rows={2} value={form.remarks} onChange={set("remarks")} /></Field>
            </Card>

            <Card title="Account password">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Password" required hint="At least 6 characters">
                  <div className="relative">
                    <Input type={showPassword ? "text" : "password"} value={form.password} onChange={set("password")} autoComplete="new-password" className="pr-10" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </Field>
                <Field label="Confirm password" required>
                  <Input type={showPassword ? "text" : "password"} value={form.confirm} onChange={set("confirm")} autoComplete="new-password" />
                </Field>
              </div>
            </Card>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" icon={UserPlus} loading={saving}>Create account</Button>
              <Link to="/student-login"><Button type="button" variant="secondary">Cancel</Button></Link>
              <span className="text-sm text-gray-500">Already have a Student ID? <Link to="/student-login" className="font-semibold text-indigo-600 hover:underline">Sign in</Link></span>
            </div>
          </form>
        )}

        <p className="text-center text-xs text-gray-400 mt-10">&copy; {bdYear()} Al Bayan Institute</p>
      </div>
    </div>
  );
}
