import { useState } from "react";
import { X, CheckCircle2, Send } from "lucide-react";
import api from "../services/api";
import Bi from "./Bi";
import { LEVELS, enrollQuestions } from "../lib/enrollQuestions";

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
  const [f, setF] = useState({ name: me?.name || "", mobile: me?.mobile || "", email: me?.email || "", gender: me?.gender || "", age: "", address: "", course: course?._id || "", batch: course?.batches?.[0]?._id || "", quranTilawat: "", arabicLevel: "" });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const selected = courses.find((c) => c._id === f.course) || course;
  const batches = selected?.batches || [];
  const ask = enrollQuestions(selected);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value, ...(k === "course" ? { batch: (courses.find((c) => c._id === e.target.value)?.batches || [])[0]?._id || "" } : {}) }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (f.name.trim().length < 2) return setError("Please write your name. / আপনার নাম লিখুন।");
    if (f.mobile.replace(/\D/g, "").length < 10) return setError("Please write a valid mobile number. / সঠিক মোবাইল নম্বর লিখুন।");
    if (ask.quran && !f.quranTilawat) return setError("Please choose how your Quran tilawat is. / আপনার কুরআন তিলাওয়াত কেমন, বাছাই করুন।");
    if (ask.arabic && !f.arabicLevel) return setError("Please choose how your Arabic is. / আপনার আরবি কেমন, বাছাই করুন।");
    setSending(true);
    try {
      const token = me ? localStorage.getItem("studentToken") : null;
      await api.post("/public/apply", { ...f, batch: f.batch || undefined, quranTilawat: ask.quran ? f.quranTilawat : "", arabicLevel: ask.arabic ? f.arabicLevel : "" }, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.message || "Could not send. Please call us instead. / পাঠানো যায়নি। অনুগ্রহ করে আমাদের কল করুন।");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div><p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider"><Bi en="Enrollment request" bn="ভর্তির আবেদন" /></p><h2 className="font-bold text-lg text-gray-900">{selected?.name}</h2>{selected?.nameBn && <p className="text-sm text-gray-500">{selected.nameBn}</p>}</div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100"><X className="w-5 h-5" /></button>
        </div>
        {done ? (
          <div className="p-10 text-center">
            <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
            <h3 className="text-xl font-bold mt-4">JazakAllahu khairan!</h3>
            <p className="text-gray-600 mt-2">Your request has been received. After the admin approves it, we will call you on {f.mobile}, in sha Allah.</p>
            <p className="text-gray-600 mt-1">আপনার আবেদন পাওয়া গেছে। অ্যাডমিন অনুমোদন করার পর আমরা {f.mobile} নম্বরে আপনাকে কল করব, ইন শা আল্লাহ।</p>
            {me && <p className="text-sm text-gray-500 mt-2">You can see your request in the student portal. / আপনার আবেদনটি স্টুডেন্ট পোর্টালে দেখতে পাবেন।</p>}
            <button onClick={onClose} className="mt-6 px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold"><Bi en="Close" bn="বন্ধ করুন" /></button>
          </div>
        ) : (
          <form onSubmit={submit} className="p-6 space-y-4">
            {me && <p className="text-sm text-emerald-800 bg-emerald-50 rounded-xl px-4 py-2">Signed in as <b>{me.name}</b>{me.studentId ? ` (${me.studentId})` : ""}. Check your mobile number so we can call you.<br />আপনি লগইন করা আছেন। আমরা যেন কল করতে পারি, তাই মোবাইল নম্বরটি দেখে নিন।</p>}
            {courses.length > 1 && (
              <Labeled en="Course" bn="কোর্স">
                <select className={input} value={f.course} onChange={set("course")}>{courses.map((c) => <option key={c._id} value={c._id}>{c.name}{c.nameBn ? ` / ${c.nameBn}` : ""}</option>)}</select>
              </Labeled>
            )}
            {batches.length > 1 && (
              <Labeled en="Batch" bn="ব্যাচ">
                <select className={input} value={f.batch} onChange={set("batch")}>
                  {batches.map((b) => <option key={b._id} value={b._id}>{b.name}{b.startDate ? ` (starts ${new Date(b.startDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })})` : ""}</option>)}
                  <option value="">Any batch / যেকোনো ব্যাচ</option>
                </select>
              </Labeled>
            )}
            <Labeled en="Full name" bn="পূর্ণ নাম" required>
              <input className={input} value={f.name} onChange={set("name")} />
            </Labeled>
            <div className="grid grid-cols-2 gap-3">
              <Labeled en="Mobile" bn="মোবাইল" required>
                <input className={input} placeholder="01XXXXXXXXX" inputMode="tel" value={f.mobile} onChange={set("mobile")} />
              </Labeled>
              <Labeled en="Age" bn="বয়স">
                <input className={input} inputMode="numeric" value={f.age} onChange={set("age")} />
              </Labeled>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Labeled en="Gender" bn="লিঙ্গ">
                <select className={input} value={f.gender} onChange={set("gender")}><option value="">Choose / বাছাই করুন</option><option value="Male">Male / পুরুষ</option><option value="Female">Female / মহিলা</option></select>
              </Labeled>
              <Labeled en="Email" bn="ইমেইল">
                <input className={input} type="email" value={f.email} onChange={set("email")} />
              </Labeled>
            </div>
            <Labeled en="Address" bn="ঠিকানা">
              <input className={input} value={f.address} onChange={set("address")} />
            </Labeled>
            {(ask.quran || ask.arabic) && (
              <div className={`grid gap-3 ${ask.quran && ask.arabic ? "grid-cols-2" : "grid-cols-1"}`}>
                {ask.quran && (
                  <Labeled en="How is your Quran tilawat?" bn="আপনার কুরআন তিলাওয়াত কেমন?" required>
                    <LevelSelect value={f.quranTilawat} onChange={set("quranTilawat")} />
                  </Labeled>
                )}
                {ask.arabic && (
                  <Labeled en="How is your Arabic?" bn="আপনার আরবি কেমন?" required>
                    <LevelSelect value={f.arabicLevel} onChange={set("arabicLevel")} />
                  </Labeled>
                )}
              </div>
            )}
            {error && <p className="text-sm text-red-700 bg-red-50 rounded-xl px-4 py-2">{error}</p>}
            <button disabled={sending} className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 disabled:opacity-60"><Send className="w-4 h-4" />{sending ? "Sending... / পাঠানো হচ্ছে..." : <Bi en="Send enrollment request" bn="আবেদন পাঠান" />}</button>
            <p className="text-xs text-center text-gray-400">Or call / WhatsApp 01733-235384 · অথবা কল / হোয়াটসঅ্যাপ করুন</p>
          </form>
        )}
      </div>
    </div>
  );
}

function Labeled({ en, bn, required, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-gray-600 mb-1.5">
        <Bi en={en} bn={bn} /> {required && <span className="text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}

function LevelSelect({ value, onChange }) {
  return (
    <select className={input} value={value} onChange={onChange}>
      <option value="">Choose / বাছাই করুন</option>
      {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.value} / {l.bn}</option>)}
    </select>
  );
}
