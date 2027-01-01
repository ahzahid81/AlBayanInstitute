import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, Camera, Link2, UserPlus, Clock, Copy, LogIn, Eye, EyeOff } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { Card, Field, Input, Select, Textarea, Button, Spinner, ErrorBox, errMsg, fileUrl } from "../../components/ui";
import { bdYear } from "../../utils/bdTime";
import Bi from "../../components/Bi";
const logo = "/AlBayanLogo.png";

// Same sections and fields as the office's New Admission form, filled in by the student.
const EMPTY = {
  name: "", nameBn: "", mobile: "", email: "", gender: "", dateOfBirth: "", bloodGroup: "",
  occupation: "", education: "", fatherName: "", motherName: "", guardianName: "", guardianRelation: "", guardianMobile: "",
  emergencyContact: "", presentAddress: "", permanentAddress: "", remarks: "",
  courseStatus: "", password: "", confirm: "",
};
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function CoursePicture({ course, className }) {
  return course.thumbnail
    ? <img src={fileUrl(course.thumbnail)} alt="" className={`${className} object-cover`} />
    : <div className={`${className} bg-indigo-50 text-indigo-600 flex items-center justify-center`}><BookOpen className="w-7 h-7" /></div>;
}

// The ID of the student signed in on this device, if any.
function savedStudentId() {
  try { return JSON.parse(localStorage.getItem("student"))?.studentId || ""; } catch { return ""; }
}

function CourseStatus({ value: chosen, onChange }) {
  return (
    <Card title={<Bi en="About this course" bn="এই কোর্স সম্পর্কে" />}>
      <div className="grid grid-cols-2 gap-2 max-w-xl">
        {[["Studying", "I study it now", "এখন পড়ছি"], ["Want to study", "I want to study it", "পড়তে চাই"]].map(([value, text, bn]) => (
          <button key={value} type="button" onClick={() => onChange(value)}
            className={`py-2.5 px-2 rounded-xl text-sm font-semibold border transition ${chosen === value ? "bg-indigo-50 border-indigo-400 text-indigo-700" : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"}`}>
            {text}<span className="block text-xs font-normal opacity-70">{bn}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}

const ADDED = {
  sent: ["Request sent", "আবেদন পাঠানো হয়েছে", "The office will approve this course. Keep using the same Student ID and password.", "অফিস এই কোর্স অনুমোদন করবে। আগের স্টুডেন্ট আইডি ও পাসওয়ার্ডই ব্যবহার করবেন।"],
  waiting: ["Already requested", "আগেই আবেদন করেছেন", "Your request for this course is waiting for the office.", "এই কোর্সের আবেদন অফিসের অনুমোদনের অপেক্ষায় আছে।"],
  enrolled: ["You are already in this course", "আপনি এই কোর্সে আছেন", "Sign in with your Student ID to see it.", "দেখতে স্টুডেন্ট আইডি দিয়ে লগইন করুন।"],
};

// A student who already has an account adds this course to it. One login for all courses.
function AddCourse({ course, setToast }) {
  const [studentId, setStudentId] = useState(savedStudentId);
  const [password, setPassword] = useState("");
  const [courseStatus, setCourseStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    const error = (message) => setToast({ message, type: "error" });
    if (!courseStatus) return error("Please say if you study this course now or want to study it. / এখন পড়ছেন নাকি পড়তে চান, তা বাছাই করুন।");
    if (!studentId.trim() || !password) return error("Write your Student ID and password. / স্টুডেন্ট আইডি ও পাসওয়ার্ড লিখুন।");
    setSaving(true);
    try {
      const res = await api.post("/auth/student-add-course", { studentId: studentId.trim(), password, course: course._id, courseStatus });
      setToast(null);
      setState(res.data.state);
    } catch (err) {
      error(errMsg(err, "Could not send your request. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  if (ADDED[state]) {
    const [en, bn, textEn, textBn] = ADDED[state];
    return (
      <Card>
        <div className="text-center py-4">
          <Clock className="w-12 h-12 text-amber-500 mx-auto" />
          <h2 className="text-xl font-bold text-gray-900 mt-3"><Bi en={en} bn={bn} /></h2>
          <p className="text-gray-600 mt-2">{textEn}</p>
          <p className="text-gray-600 mt-1">{textBn}</p>
          <div className="mt-6"><Link to="/student-login"><Button icon={LogIn}><Bi en="Go to Student Login" bn="স্টুডেন্ট লগইনে যান" /></Button></Link></div>
        </div>
      </Card>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <CourseStatus value={courseStatus} onChange={setCourseStatus} />
      <Card title={<Bi en="Your account" bn="আপনার অ্যাকাউন্ট" />}>
        <p className="text-sm text-gray-500 mb-4">This course is added to the account you already have. You do not need a new one. / এই কোর্স আপনার আগের অ্যাকাউন্টেই যোগ হবে। নতুন অ্যাকাউন্ট লাগবে না।</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={<Bi en="Student ID" bn="স্টুডেন্ট আইডি" />} required><Input value={studentId} onChange={(e) => setStudentId(e.target.value)} placeholder="AB270001" autoComplete="username" /></Field>
          <Field label={<Bi en="Password" bn="পাসওয়ার্ড" />} required><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></Field>
        </div>
        <p className="text-xs text-gray-500 mt-3">Forgot your ID or password? Contact the office. / আইডি বা পাসওয়ার্ড ভুলে গেলে অফিসে যোগাযোগ করুন।</p>
      </Card>
      <Button type="submit" icon={UserPlus} loading={saving}><Bi en="Add this course" bn="এই কোর্স যোগ করুন" /></Button>
    </form>
  );
}

// Every course has its own sign-up page: /student-register/<course id>.
// Only admins give these links out, so /student-register alone (the older shared link)
// never lists the courses: it says to ask the office for the course link.
export default function StudentRegister() {
  const { courseId } = useParams();
  // The key gives each course a fresh, empty form.
  return <RegisterPage key={courseId || "none"} courseId={courseId} />;
}

function RegisterPage({ courseId }) {
  const [form, setForm] = useState(EMPTY);
  const [hasId, setHasId] = useState(Boolean(savedStudentId()));
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState("");
  const [courses, setCourses] = useState({ loading: true, list: [], error: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [done, setDone] = useState(null);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    api.get("/courses")
      .then((r) => setCourses({ loading: false, list: Array.isArray(r.data) ? r.data : [], error: "" }))
      .catch((e) => setCourses({ loading: false, list: [], error: errMsg(e, "Could not load the courses. Please try again. / কোর্স লোড হয়নি। আবার চেষ্টা করুন।") }));
  }, []);
  const course = courseId ? courses.list.find((c) => c._id === courseId) : null;

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pickPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return setToast({ message: "Photo must be a JPG, PNG or WEBP picture. / ছবি JPG, PNG বা WEBP হতে হবে।", type: "error" });
    if (file.size > 5 * 1024 * 1024) return setToast({ message: "Photo is too large. Please choose one under 5 MB. / ছবিটি অনেক বড়। ৫ MB-এর কম ছবি দিন।", type: "error" });
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = async (e) => {
    e.preventDefault();
    const error = (message) => setToast({ message, type: "error" });
    if (!form.courseStatus) return error("Please say if you study this course now or want to study it. / এখন পড়ছেন নাকি পড়তে চান, তা বাছাই করুন।");
    if (!form.gender) return error("Please choose your gender. / লিঙ্গ বাছাই করুন।");
    if (!photo && form.gender !== "Female") return error("Please upload your photo. Girls do not need one. / আপনার ছবি দিন। মেয়েদের ছবি লাগবে না।");
    if (!form.name.trim()) return error("Please write your full name. / আপনার পূর্ণ নাম লিখুন।");
    if (!form.mobile.trim()) return error("Mobile number is required. / মোবাইল নম্বর দিতে হবে।");
    if (form.password.length < 6) return error("Password must be at least 6 characters. / পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
    if (form.password !== form.confirm) return error("The two passwords do not match. / দুটি পাসওয়ার্ড মেলেনি।");
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (k !== "confirm") fd.append(k, v ?? ""); });
      fd.append("course", course._id);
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
            <ArrowLeft className="w-4 h-4" /> <Bi en="Back to Student Login" bn="স্টুডেন্ট লগইনে ফিরুন" />
          </Link>
          <Link to="/" className="text-sm text-gray-500 hover:text-gray-800 transition">Website</Link>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <div className="w-14 h-14 rounded-2xl bg-white shadow ring-1 ring-gray-100 flex items-center justify-center shrink-0">
            <img src={logo} alt="Al Bayan Institute" className="w-10 h-10 object-contain" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{done ? <Bi en="Request sent" bn="আবেদন পাঠানো হয়েছে" /> : <Bi en="Create an account" bn="অ্যাকাউন্ট খুলুন" />}</h1>
            <p className="text-sm text-gray-500">
              {done ? "Waiting for admin approval / অ্যাডমিনের অনুমোদনের অপেক্ষায়" : "Fill in your details. The office will approve your account. / আপনার তথ্য দিন। অফিস আপনার অ্যাকাউন্ট অনুমোদন করবে।"}
            </p>
          </div>
        </div>

        {done ? (
          <div className="max-w-xl mx-auto">
            <Card>
              <div className="text-center py-4">
                <Clock className="w-14 h-14 text-amber-500 mx-auto" />
                <h2 className="text-2xl font-bold text-gray-900 mt-3">Assalamu alaikum, {done.name}</h2>
                {course && <p className="font-semibold text-indigo-700 mt-1">{course.nameBn ? `${course.name} / ${course.nameBn}` : course.name}</p>}
                <p className="text-gray-600 mt-2">Your account request has been sent. You can sign in after the admin approves it.</p>
                <p className="text-gray-600 mt-1">আপনার অ্যাকাউন্টের আবেদন পাঠানো হয়েছে। অ্যাডমিন অনুমোদন করলে লগইন করতে পারবেন।</p>
                <div className="rounded-xl bg-indigo-50 p-4 mt-6 inline-flex items-center gap-4">
                  <div className="text-left">
                    <p className="text-xs text-indigo-600 font-semibold"><Bi en="Your Student ID" bn="আপনার স্টুডেন্ট আইডি" /></p>
                    <p className="text-2xl font-bold font-mono">{done.studentId}</p>
                  </div>
                  <button type="button" onClick={copyId} className="text-indigo-400 hover:text-indigo-700" title="Copy ID"><Copy className="w-5 h-5" /></button>
                </div>
                <p className="text-sm text-gray-500 mt-3">
                  {copied ? "Copied! / কপি হয়েছে!" : "Write it down or take a screenshot. After approval you will sign in with this ID and your password. / এটি লিখে রাখুন বা স্ক্রিনশট নিন। অনুমোদনের পর এই আইডি ও পাসওয়ার্ড দিয়ে লগইন করবেন।"}
                </p>
                <div className="mt-6">
                  <Link to="/student-login"><Button icon={LogIn}><Bi en="Go to Student Login" bn="স্টুডেন্ট লগইনে যান" /></Button></Link>
                </div>
              </div>
            </Card>
          </div>
        ) : courses.loading ? (
          <Spinner />
        ) : courses.error ? (
          <ErrorBox error={courses.error} onRetry={() => window.location.reload()} />
        ) : !course ? (
          <div className="max-w-xl mx-auto">
            <Card>
              <div className="text-center py-4">
                <Link2 className="w-12 h-12 text-indigo-500 mx-auto" />
                <h2 className="text-xl font-bold text-gray-900 mt-3"><Bi en="Please use your course link" bn="আপনার কোর্সের লিংক ব্যবহার করুন" /></h2>
                <p className="text-gray-600 mt-2">This link does not open a course. Ask the office for the sign-up link of your course.</p>
                <p className="text-gray-600 mt-1">এই লিংকে কোনো কোর্স খোলা নেই। অফিস থেকে আপনার কোর্সের অ্যাকাউন্ট খোলার লিংক নিন।</p>
              </div>
            </Card>
          </div>
        ) : (
          <div className="space-y-5">
            <Card>
              <div className="flex items-center gap-4">
                <CoursePicture course={course} className="w-28 h-20 rounded-xl shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-indigo-600"><Bi en="Account for this course" bn="এই কোর্সের অ্যাকাউন্ট" /></p>
                  <h2 className="text-xl font-bold text-gray-900">{course.name}</h2>
                  {course.nameBn && <p className="text-gray-500">{course.nameBn}</p>}
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-2 gap-2">
              {[[false, "I am new", "আমি নতুন"], [true, "I have a Student ID", "আমার স্টুডেন্ট আইডি আছে"]].map(([value, text, bn]) => (
                <button key={text} type="button" aria-pressed={hasId === value} onClick={() => setHasId(value)}
                  className={`py-3 px-2 rounded-xl text-sm font-bold border transition ${hasId === value ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-gray-200 text-gray-700 hover:border-gray-300"}`}>
                  {text}<span className="block text-xs font-normal opacity-80">{bn}</span>
                </button>
              ))}
            </div>

          {hasId ? <AddCourse course={course} setToast={setToast} /> : (
          <form onSubmit={submit} className="space-y-5">
            <CourseStatus value={form.courseStatus} onChange={(courseStatus) => setForm((f) => ({ ...f, courseStatus }))} />

            <Card title={<Bi en="Student" bn="শিক্ষার্থী" />}>
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex flex-col items-center gap-2">
                  <button type="button" onClick={() => fileRef.current?.click()} className="w-32 h-32 rounded-2xl border-2 border-dashed border-gray-200 overflow-hidden flex items-center justify-center text-gray-400 hover:border-indigo-300">
                    {preview ? <img src={preview} alt="" className="w-full h-full object-cover" /> : <Camera className="w-8 h-8" />}
                  </button>
                  <span className="text-xs text-gray-500"><Bi en="Photo" bn="ছবি" /> {form.gender !== "Female" && <span className="text-red-500">*</span>}</span>
                  <span className="text-xs text-center font-semibold text-emerald-700 max-w-40">Girls do not need to give a photo<span className="block">মেয়েদের ছবি দিতে হবে না</span></span>
                  <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pickPhoto} />
                </div>
                <div className="flex-1 grid sm:grid-cols-2 gap-4">
                  <Field label={<Bi en="Full name (English)" bn="পূর্ণ নাম (ইংরেজিতে)" />} required><Input value={form.name} onChange={set("name")} /></Field>
                  <Field label={<Bi en="Name (Bangla)" bn="নাম (বাংলায়)" />}><Input value={form.nameBn} onChange={set("nameBn")} /></Field>
                  <Field label={<Bi en="Mobile" bn="মোবাইল" />} required><Input type="tel" value={form.mobile} onChange={set("mobile")} placeholder="01XXXXXXXXX" /></Field>
                  <Field label={<Bi en="Gender" bn="লিঙ্গ" />} required><Select value={form.gender} onChange={set("gender")} placeholder="Choose / বাছাই করুন" options={[{ value: "Male", label: "Male / পুরুষ" }, { value: "Female", label: "Female / মহিলা" }]} /></Field>
                  <Field label={<Bi en="Email" bn="ইমেইল" />}><Input type="email" value={form.email} onChange={set("email")} /></Field>
                  <Field label={<Bi en="Date of birth" bn="জন্ম তারিখ" />}><Input type="date" value={form.dateOfBirth} onChange={set("dateOfBirth")} /></Field>
                  <Field label={<Bi en="Occupation" bn="পেশা" />}><Input value={form.occupation} onChange={set("occupation")} placeholder="Student, job holder, imam... / ছাত্র, চাকরিজীবী, ইমাম..." /></Field>
                  <Field label={<Bi en="Education" bn="শিক্ষাগত যোগ্যতা" />}><Input value={form.education} onChange={set("education")} placeholder="Alim, HSC, Honors... / আলিম, এইচএসসি, অনার্স..." /></Field>
                  <Field label={<Bi en="Blood group" bn="রক্তের গ্রুপ" />}><Select value={form.bloodGroup} onChange={set("bloodGroup")} placeholder="—" options={["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]} /></Field>
                </div>
              </div>
            </Card>

            <Card title={<Bi en="Family and address" bn="পরিবার ও ঠিকানা" />}>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <Field label={<Bi en="Father's name" bn="পিতার নাম" />}><Input value={form.fatherName} onChange={set("fatherName")} /></Field>
                <Field label={<Bi en="Mother's name" bn="মাতার নাম" />}><Input value={form.motherName} onChange={set("motherName")} /></Field>
                <Field label={<Bi en="Guardian's name" bn="অভিভাবকের নাম" />}><Input value={form.guardianName} onChange={set("guardianName")} /></Field>
                <Field label={<Bi en="Guardian relation" bn="অভিভাবকের সম্পর্ক" />}><Input value={form.guardianRelation} onChange={set("guardianRelation")} /></Field>
                <Field label={<Bi en="Guardian mobile" bn="অভিভাবকের মোবাইল" />}><Input type="tel" value={form.guardianMobile} onChange={set("guardianMobile")} /></Field>
                <Field label={<Bi en="Emergency contact" bn="জরুরি যোগাযোগ" />}><Input value={form.emergencyContact} onChange={set("emergencyContact")} /></Field>
                <Field label={<Bi en="Present address" bn="বর্তমান ঠিকানা" />} className="lg:col-span-3 sm:col-span-2"><Input value={form.presentAddress} onChange={set("presentAddress")} /></Field>
                <Field label={<Bi en="Permanent address" bn="স্থায়ী ঠিকানা" />} className="lg:col-span-3 sm:col-span-2"><Input value={form.permanentAddress} onChange={set("permanentAddress")} /></Field>
              </div>
            </Card>

            <Card title={<Bi en="Other" bn="অন্যান্য" />}>
              <Field label={<Bi en="Remarks" bn="মন্তব্য" />}><Textarea rows={2} value={form.remarks} onChange={set("remarks")} /></Field>
            </Card>

            <Card title={<Bi en="Account password" bn="অ্যাকাউন্টের পাসওয়ার্ড" />}>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label={<Bi en="Password" bn="পাসওয়ার্ড" />} required hint="At least 6 characters / কমপক্ষে ৬ অক্ষর">
                  <div className="relative">
                    <Input type={showPassword ? "text" : "password"} value={form.password} onChange={set("password")} autoComplete="new-password" className="pr-10" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </Field>
                <Field label={<Bi en="Confirm password" bn="পাসওয়ার্ড আবার লিখুন" />} required>
                  <Input type={showPassword ? "text" : "password"} value={form.confirm} onChange={set("confirm")} autoComplete="new-password" />
                </Field>
              </div>
            </Card>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" icon={UserPlus} loading={saving}><Bi en="Create account" bn="অ্যাকাউন্ট খুলুন" /></Button>
              <Link to="/student-login"><Button type="button" variant="secondary"><Bi en="Cancel" bn="বাতিল" /></Button></Link>
              <span className="text-sm text-gray-500">Already have a Student ID? / স্টুডেন্ট আইডি আছে? <Link to="/student-login" className="font-semibold text-indigo-600 hover:underline">Sign in / লগইন</Link></span>
            </div>
          </form>
          )}
          </div>
        )}

        <p className="text-center text-xs text-gray-400 mt-10">&copy; {bdYear()} Al Bayan Institute</p>
      </div>
    </div>
  );
}
