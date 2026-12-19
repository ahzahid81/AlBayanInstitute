import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2, Eye, EyeOff, ClipboardCheck, BarChart3, ExternalLink, Sparkles } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Button, Badge, Spinner, Empty, ErrorBox, Modal, Field, Select, useFetch, errMsg } from "../../components/ui";

// Admin: the website quizzes. Students take them at /quiz; a score at or
// above the pass mark gives them a certificate.
export default function Quizzes() {
  const navigate = useNavigate();
  const [toast, setToast] = useState(null);
  const { data, loading, error, reload } = useFetch("/quizzes", { initial: [] });
  const quizzes = data || [];
  const [ready, setReady] = useState(null); // { template, course } while the modal is open
  const [adding, setAdding] = useState(false);
  const templates = useFetch("/quizzes/templates", { initial: [] });
  const courses = useFetch("/courses?all=1", { initial: [] });

  // Guess the course for a ready-made quiz from the course names.
  const openReady = (key) => {
    const t = (templates.data || []).find((x) => x.key === key) || (templates.data || [])[0];
    if (!t) return;
    const re = new RegExp(t.match, "i");
    const course = (courses.data || []).find((c) => re.test(`${c.name} ${c.nameBn || ""}`));
    setReady({ template: t.key, course: course?._id || "" });
  };

  const addReady = async () => {
    setAdding(true);
    try {
      const r = await api.post("/quizzes/from-template", ready);
      setReady(null);
      navigate(`/admin/quizzes/${r.data.quiz._id}/edit`);
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    } finally {
      setAdding(false);
    }
  };

  const run = async (fn, message) => {
    try {
      await fn();
      if (message) setToast({ message, type: "success" });
      reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    }
  };

  const remove = (q) => {
    if (!window.confirm(`Delete quiz "${q.title}" and its results?`)) return;
    run(() => api.delete(`/quizzes/${q._id}`), "Quiz deleted");
  };

  return (
    <div className="max-w-5xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader
        icon={ClipboardCheck}
        title="Quizzes"
        subtitle="Quizzes on the website's Quiz page. Only signed-in students with an approved account can take them. Students who reach the pass mark get a certificate."
        actions={<>
          <a href="/quiz" target="_blank" rel="noreferrer"><Button variant="secondary" icon={ExternalLink}>Open Quiz page</Button></a>
          <Button variant="soft" icon={Sparkles} onClick={() => openReady()}>Add ready-made quiz</Button>
          <Button icon={Plus} onClick={() => navigate("/admin/quizzes/new")}>New quiz</Button>
        </>}
      />
      <ErrorBox error={error} onRetry={reload} />
      {loading ? (
        <Spinner />
      ) : quizzes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200">
          <Empty icon={ClipboardCheck} title="No quizzes yet" text="Create a quiz, add questions, then publish it." action={<Button icon={Plus} onClick={() => navigate("/admin/quizzes/new")}>New quiz</Button>} />
        </div>
      ) : (
        <ul className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100">
          {quizzes.map((q) => {
            const impossible = q.totalMarks < q.passMark;
            return (
              <li key={q._id} className="p-4 flex flex-col sm:flex-row gap-4 sm:items-center">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2 flex-wrap">
                    {q.title}
                    {q.isPublished ? <Badge color="green"><Eye className="w-3 h-3" /> On website</Badge> : <Badge color="amber"><EyeOff className="w-3 h-3" /> Hidden</Badge>}
                  </h3>
                  {q.titleBn && <p className="text-sm text-gray-500">{q.titleBn}</p>}
                  <p className="text-xs text-indigo-600 font-semibold mt-0.5">{q.course ? q.course.name : "No course (general)"}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {q.bankSize > q.questionCount ? `${q.questionCount} random of ${q.bankSize} questions` : `${q.questionCount} questions`} · {q.totalMarks} marks · certificate at {q.passMark}+ · {q.timeLimit ? `${q.timeLimit} min` : "no time limit"} · {q.allowRetake ? "retakes allowed" : "one try"}
                  </p>
                  {impossible && <p className="text-xs text-red-600 mt-1">Total marks are below the pass mark, so nobody can get a certificate yet.</p>}
                  <p className="text-xs text-gray-500 mt-1">{q.attempts} taken · <span className="text-emerald-700 font-semibold">{q.passed} certificates</span></p>
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  <Button size="sm" variant="soft" icon={BarChart3} onClick={() => navigate(`/admin/quizzes/${q._id}/results`)}>Results</Button>
                  <Button size="sm" variant="ghost" icon={Pencil} onClick={() => navigate(`/admin/quizzes/${q._id}/edit`)}>Edit</Button>
                  <Button size="sm" variant="ghost" icon={q.isPublished ? EyeOff : Eye} onClick={() => run(() => api.patch(`/quizzes/${q._id}/publish`, { isPublished: !q.isPublished }), q.isPublished ? "Hidden from the website" : "Shown on the website")}>{q.isPublished ? "Hide" : "Publish"}</Button>
                  <Button size="sm" variant="ghost" icon={Trash2} className="text-red-600" onClick={() => remove(q)} aria-label="Delete" />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={Boolean(ready)}
        onClose={() => setReady(null)}
        title="Add ready-made quiz"
        footer={<><Button variant="secondary" onClick={() => setReady(null)}>Cancel</Button><Button loading={adding} onClick={addReady}>Add quiz</Button></>}
      >
        {ready && (
          <div className="space-y-4">
            <Field label="Quiz">
              <Select value={ready.template} onChange={(e) => {
                const t = (templates.data || []).find((x) => x.key === e.target.value);
                const re = t ? new RegExp(t.match, "i") : null;
                const course = re && (courses.data || []).find((c) => re.test(`${c.name} ${c.nameBn || ""}`));
                setReady({ template: e.target.value, course: course?._id || ready.course });
              }} options={(templates.data || []).map((t) => ({ value: t.key, label: `${t.label} · ${t.questionCount} questions` }))} />
            </Field>
            <Field label="Course" hint="The quiz is shown under this course on the Quiz page.">
              <Select value={ready.course} onChange={(e) => setReady((r) => ({ ...r, course: e.target.value }))} placeholder="No course (general quiz)" options={(courses.data || []).map((c) => ({ value: c._id, label: c.nameBn ? `${c.name} / ${c.nameBn}` : c.name }))} />
            </Field>
            <p className="text-sm text-gray-500">The quiz is added hidden, with 1 mark per question. Each student gets 30 questions picked at random (30 marks), and a certificate needs 25. Check the questions, change anything you like, then publish it.</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
