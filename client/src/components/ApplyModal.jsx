import { useState } from "react";
import { X, CheckCircle2, Send } from "lucide-react";
import api from "../services/api";

const input = "w-full px-4 py-3 rounded-xl border-[1.5px] border-gray-200 text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none";

// The signed-in student (website portal), if any.
const signedInStudent = () => {
  try {
    if (!localStorage.getItem("studentToken")) return null;
    return JSON.parse(localStorage.getItem("student")) || null;
  } catch {
    return null;
  }
};

// Public enrollment request form: the admin approves the request and calls the person.
export default function ApplyModal({ course, courses = [], onClose }) {
  const [me] = useState(signedInStudent);
  const [f, setF] = useState({ name: me?.name || "", mobile: me?.mobile || "", email: me?.email || "", gender: me?.gender || "", age: "", address: "", course: course?._id || "", batch: course?.batches?.[0]?._id || "", message: "" });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const selected = courses.find((c) => c._id === f.course) || course;
  const batches = selected?.batches || [];
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value, ...(k === "course" ? { batch: (courses.find((c) => c._id === e.target.value)?.batches || [])[0]?._id || "" } : {}) }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (f.name.trim().length < 2) return setError("Please write your name.");
    if (f.mobile.replace(/\D/g, "").length < 10) return setError("Please write a valid mobile number.");
    setSending(true);
    try {
      const token = me ? localStorage.getItem("studentToken") : null;
      await api.post("/public/apply", { ...f, batch: f.batch || undefined }, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.message || "Could not send. Please call us instead.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div><p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">Enrollment request</p><h2 className="font-bold text-lg text-gray-900">{selected?.name}</h2></div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100"><X className="w-5 h-5" /></button>
        </div>
        {done ? (
          <div className="p-10 text-center">
            <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
            <h3 className="text-xl font-bold mt-4">JazakAllahu khairan!</h3>
            <p className="text-gray-600 mt-2">Your request has been received. After the admin approves it, we will call you on {f.mobile}, in sha Allah.</p>
            {me && <p className="text-sm text-gray-500 mt-2">You can see your request in the student portal.</p>}
            <button onClick={onClose} className="mt-6 px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold">Close</button>
          </div>
        ) : (
          <form onSubmit={submit} className="p-6 space-y-4">
            {me && <p className="text-sm text-emerald-800 bg-emerald-50 rounded-xl px-4 py-2">Signed in as <b>{me.name}</b>{me.studentId ? ` (${me.studentId})` : ""}. Check your mobile number so we can call you.</p>}
            {courses.length > 1 && (
              <select className={input} value={f.course} onChange={set("course")}>{courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
            )}
            {batches.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-1.5">Batch</p>
                <select className={input} value={f.batch} onChange={set("batch")}>
                  {batches.map((b) => <option key={b._id} value={b._id}>{b.name}{b.startDate ? ` (starts ${new Date(b.startDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })})` : ""}</option>)}
                  <option value="">Any batch / not sure</option>
                </select>
              </div>
            )}
            <input className={input} placeholder="Full name *" value={f.name} onChange={set("name")} />
            <div className="grid grid-cols-2 gap-3">
              <input className={input} placeholder="Mobile *" inputMode="tel" value={f.mobile} onChange={set("mobile")} />
              <input className={input} placeholder="Age" inputMode="numeric" value={f.age} onChange={set("age")} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select className={input} value={f.gender} onChange={set("gender")}><option value="">Gender</option><option>Male</option><option>Female</option></select>
              <input className={input} placeholder="Email" type="email" value={f.email} onChange={set("email")} />
            </div>
            <input className={input} placeholder="Address" value={f.address} onChange={set("address")} />
            <textarea className={input} rows={3} placeholder="Anything we should know? (optional)" value={f.message} onChange={set("message")} />
            {error && <p className="text-sm text-red-700 bg-red-50 rounded-xl px-4 py-2">{error}</p>}
            <button disabled={sending} className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 disabled:opacity-60"><Send className="w-4 h-4" />{sending ? "Sending..." : "Send enrollment request"}</button>
            <p className="text-xs text-center text-gray-400">Or call / WhatsApp 01733-235384</p>
          </form>
        )}
      </div>
    </div>
  );
}
