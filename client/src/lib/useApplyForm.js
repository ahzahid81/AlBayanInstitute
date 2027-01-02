import { useState } from "react";
import api from "../services/api";
import { enrollQuestions } from "./enrollQuestions";

// The signed-in student (website portal), if any.
const signedInStudent = () => {
  try {
    if (!localStorage.getItem("studentToken")) return null;
    return JSON.parse(localStorage.getItem("student")) || null;
  } catch {
    return null;
  }
};

// The enrollment request behind the Enroll window and the course admission forms.
export default function useApplyForm(course, courses = []) {
  const [me] = useState(signedInStudent);
  const [f, setF] = useState({ name: me?.name || "", mobile: me?.mobile || "", email: me?.email || "", gender: me?.gender || "", age: "", address: "", course: course?._id || "", batch: course?.batches?.[0]?._id || "", quranTilawat: "", arabicLevel: "" });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [errorField, setErrorField] = useState(""); // the question the error is about, if any
  const [done, setDone] = useState(false);
  const [already, setAlready] = useState(false); // the office already has this number's request
  const selected = courses.find((c) => c._id === f.course) || course;
  const batches = selected?.batches || [];
  const ask = enrollQuestions(selected);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value, ...(k === "course" ? { batch: (courses.find((c) => c._id === e.target.value)?.batches || [])[0]?._id || "" } : {}) }));

  const submit = async (e) => {
    e.preventDefault();
    const wrong = (field, message) => { setErrorField(field); setError(message); };
    wrong("", "");
    if (f.name.trim().length < 2) return wrong("name", "Please write your name. / আপনার নাম লিখুন।");
    if (f.mobile.replace(/\D/g, "").length < 10) return wrong("mobile", "Please write a valid mobile number. / সঠিক মোবাইল নম্বর লিখুন।");
    if (ask.quran && !f.quranTilawat) return wrong("quranTilawat", "Please choose how your Quran tilawat is. / আপনার কুরআন তিলাওয়াত কেমন, বাছাই করুন।");
    if (ask.arabic && !f.arabicLevel) return wrong("arabicLevel", "Please choose how your Arabic is. / আপনার আরবি কেমন, বাছাই করুন।");
    setSending(true);
    try {
      const token = me ? localStorage.getItem("studentToken") : null;
      const res = await api.post("/public/apply", { ...f, batch: f.batch || undefined, quranTilawat: ask.quran ? f.quranTilawat : "", arabicLevel: ask.arabic ? f.arabicLevel : "" }, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
      setAlready(res.status === 200);
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.message || "Could not send. Please call us instead. / পাঠানো যায়নি। অনুগ্রহ করে আমাদের কল করুন।");
    } finally {
      setSending(false);
    }
  };

  return { me, f, set, selected, batches, ask, sending, error, errorField, done, already, submit };
}
