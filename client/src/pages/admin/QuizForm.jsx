import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, ArrowUp, ArrowDown, ClipboardCheck, Save, Check, X } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Field, Input, Textarea, Select, Spinner, ErrorBox, useFetch, errMsg } from "../../components/ui";

const blankQuestion = () => ({ key: Math.random().toString(36).slice(2), text: "", textBn: "", options: ["", "", "", ""], correct: 0, marks: 1 });
const BLANK = { course: "", video: "", title: "", titleBn: "", description: "", passMark: 25, timeLimit: 0, questionsPerAttempt: 0, allowRetake: false, isPublished: false, questions: [] };

// Admin: create or edit a quiz and its multiple-choice questions.
export default function QuizForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(id ? null : { ...BLANK, questions: [blankQuestion()] });
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const courses = useFetch("/courses?all=1", { initial: [] });
  const courseId = form?.course || "";
  const videos = useFetch(courseId ? `/course-videos?course=${courseId}` : null, { initial: [], deps: [courseId] });

  useEffect(() => {
    if (!id) return;
    api.get(`/quizzes/${id}`)
      .then((r) => setForm({ ...BLANK, ...r.data, course: r.data.course || "", video: r.data.video || "", questions: (r.data.questions || []).map((q) => ({ ...q, key: q._id })) }))
      .catch((e) => setLoadError(errMsg(e)));
  }, [id]);

  if (loadError) return <ErrorBox error={loadError} />;
  if (!form) return <Spinner />;

  const bankTotal = form.questions.reduce((s, q) => s + (Number(q.marks) || 0), 0);
  const per = Number(form.questionsPerAttempt) > 0 ? Math.min(Number(form.questionsPerAttempt), form.questions.length) : form.questions.length;
  // Marks one student can get (a random draw assumes the average mark).
  const total = form.questions.length ? Math.round((bankTotal / form.questions.length) * per * 100) / 100 : 0;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const setQ = (i, patch) => setForm((f) => ({ ...f, questions: f.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)) }));
  const setOption = (i, oi, value) => setQ(i, { options: form.questions[i].options.map((o, j) => (j === oi ? value : o)) });
  const addOption = (i) => setQ(i, { options: [...form.questions[i].options, ""] });
  const removeOption = (i, oi) => {
    const q = form.questions[i];
    const options = q.options.filter((_, j) => j !== oi);
    const correct = q.correct === oi ? 0 : q.correct > oi ? q.correct - 1 : q.correct;
    setQ(i, { options, correct });
  };
  const moveQ = (i, step) => setForm((f) => {
    const qs = [...f.questions];
    [qs[i], qs[i + step]] = [qs[i + step], qs[i]];
    return { ...f, questions: qs };
  });
  const removeQ = (i) => {
    if (!window.confirm(`Remove question ${i + 1}?`)) return;
    setForm((f) => ({ ...f, questions: f.questions.filter((_, j) => j !== i) }));
  };

  const save = async () => {
    setSaving(true);
    try {
      const body = { ...form, video: form.course ? form.video || null : null, questions: form.questions.map((q) => { const out = { ...q }; delete out.key; return out; }) };
      if (id) await api.put(`/quizzes/${id}`, body);
      else await api.post("/quizzes", body);
      navigate("/admin/quizzes");
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-24">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <button onClick={() => navigate("/admin/quizzes")} className="mb-3 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800"><ArrowLeft className="w-4 h-4" />Quizzes</button>
      <PageHeader icon={ClipboardCheck} title={id ? "Edit quiz" : "New quiz"} subtitle="Multiple-choice questions. Students who score at least the pass mark get a certificate with their name." />

      <Card title="Quiz details">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Course" className="sm:col-span-2" hint="The Quiz page shows quizzes under their course.">
            <Select value={form.course || ""} onChange={(e) => setForm((f) => ({ ...f, course: e.target.value, video: "" }))} placeholder="No course (general quiz)" options={(courses.data || []).map((c) => ({ value: c._id, label: c.nameBn ? `${c.name} / ${c.nameBn}` : c.name }))} />
          </Field>
          {form.course && (
            <Field label="Lesson video" className="sm:col-span-2" hint="Choose a video to make this a lesson quiz: enrolled students see it under that video once published. It uses the lesson format: 10 random MCQs, 1 minute each, 1 point each, one try, no certificate.">
              <Select value={form.video || ""} onChange={(e) => {
                const video = e.target.value;
                // A video quiz uses the lesson quiz format: 10 random MCQs, 1 minute each, one try, 1 point each.
                setForm((f) => ({ ...f, video, ...(video && !f.video ? { timeLimit: 10, questionsPerAttempt: 10, allowRetake: false, passMark: 0 } : {}) }));
              }} placeholder="No video (website quiz)" options={(videos.data || []).map((v, i) => ({ value: v._id, label: `Lesson ${i + 1}: ${v.title}` }))} />
            </Field>
          )}
          <Field label="Title (English)" required><Input value={form.title} onChange={set("title")} placeholder="Ramadan Quiz 2027" /></Field>
          <Field label="Title (Bangla)"><Input value={form.titleBn} onChange={set("titleBn")} placeholder="রমজান কুইজ ২০২৭" /></Field>
          <Field label="Description" className="sm:col-span-2"><Textarea value={form.description} onChange={set("description")} placeholder="What the quiz is about (optional)" /></Field>
          <Field label="Pass mark (needed for a certificate)" required hint={`Each student's total right now: ${total} marks`}>
            <Input type="number" min="0" value={form.passMark} onChange={set("passMark")} />
          </Field>
          <Field label="Questions per student" hint={`0 = all ${form.questions.length}. Otherwise each student gets this many, picked at random, so the questions change.`}><Input type="number" min="0" value={form.questionsPerAttempt} onChange={set("questionsPerAttempt")} /></Field>
          <Field label="Time limit (minutes)" hint="0 means no time limit"><Input type="number" min="0" max="600" value={form.timeLimit} onChange={set("timeLimit")} /></Field>
        </div>
        {total < Number(form.passMark || 0) && (
          <p className="mt-3 text-sm text-red-600">Each student's total ({total}) is below the pass mark ({form.passMark}). Add questions or marks, or nobody can get a certificate.</p>
        )}
        <div className="mt-4 flex flex-col gap-2 text-sm text-gray-700">
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.allowRetake} onChange={set("allowRetake")} className="rounded" />Students who fail can try again</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.isPublished} onChange={set("isPublished")} className="rounded" />Show on the website now</label>
        </div>
      </Card>

      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">Questions <span className="text-sm font-normal text-gray-500">({form.questions.length} in the bank · {bankTotal} marks)</span></h2>
      </div>

      <div className="mt-3 space-y-4">
        {form.questions.map((q, i) => (
          <Card key={q.key} title={`Question ${i + 1}`} actions={<>
            <Button size="sm" variant="ghost" icon={ArrowUp} disabled={i === 0} onClick={() => moveQ(i, -1)} aria-label="Move up" />
            <Button size="sm" variant="ghost" icon={ArrowDown} disabled={i === form.questions.length - 1} onClick={() => moveQ(i, 1)} aria-label="Move down" />
            <Button size="sm" variant="ghost" icon={Trash2} className="text-red-600" onClick={() => removeQ(i)} aria-label="Remove" />
          </>}>
            <div className="grid sm:grid-cols-[1fr_1fr_90px] gap-4">
              <Field label="Question (English)" required><Textarea rows={2} value={q.text} onChange={(e) => setQ(i, { text: e.target.value })} /></Field>
              <Field label="Question (Bangla)"><Textarea rows={2} value={q.textBn} onChange={(e) => setQ(i, { textBn: e.target.value })} /></Field>
              <Field label="Marks"><Input type="number" min="0" value={q.marks} onChange={(e) => setQ(i, { marks: e.target.value })} /></Field>
            </div>
            <p className="mt-4 text-xs font-semibold text-gray-700">Options <span className="font-normal text-gray-400">(tick the right answer)</span></p>
            <div className="mt-2 space-y-2">
              {q.options.map((opt, oi) => (
                <div key={oi} className="flex items-center gap-2">
                  <button type="button" onClick={() => setQ(i, { correct: oi })} title="Right answer" className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 border ${q.correct === oi ? "bg-emerald-600 border-emerald-600 text-white" : "border-gray-300 text-gray-300 hover:border-emerald-400"}`}><Check className="w-4 h-4" /></button>
                  <span className="text-sm font-semibold text-gray-500 w-4">{String.fromCharCode(65 + oi)}</span>
                  <Input value={opt} onChange={(e) => setOption(i, oi, e.target.value)} placeholder={`Option ${String.fromCharCode(65 + oi)}`} />
                  <Button size="sm" variant="ghost" icon={X} disabled={q.options.length <= 2} onClick={() => removeOption(i, oi)} aria-label="Remove option" />
                </div>
              ))}
            </div>
            {q.options.length < 8 && <Button size="sm" variant="ghost" icon={Plus} className="mt-2" onClick={() => addOption(i)}>Add option</Button>}
          </Card>
        ))}
      </div>
      <Button variant="soft" icon={Plus} className="mt-4" onClick={() => setForm((f) => ({ ...f, questions: [...f.questions, blankQuestion()] }))}>Add question</Button>

      <div className="fixed bottom-0 left-0 right-0 md:left-64 bg-white/95 backdrop-blur border-t border-gray-200 px-4 py-3 flex justify-end gap-2 z-30">
        <Button variant="secondary" onClick={() => navigate("/admin/quizzes")}>Cancel</Button>
        <Button icon={Save} loading={saving} onClick={save}>Save quiz</Button>
      </div>
    </div>
  );
}
