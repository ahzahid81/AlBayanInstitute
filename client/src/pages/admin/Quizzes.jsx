import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2, Eye, EyeOff, ClipboardCheck, BarChart3, Sparkles, Clock } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Button, Badge, Spinner, Empty, ErrorBox, Modal, Field, Input, Select, useFetch, errMsg } from "../../components/ui";
import QuizTimeFields from "../../components/QuizTimeFields";
import { enWindow, phaseOf, toFields, toWindow } from "../../lib/quizTime";

const PHASE = { soon: ["blue", "Scheduled"], open: ["green", "Open now"], closed: ["gray", "Closed"] };

// Admin: the website quizzes. A lesson quiz (linked to a course video) is
// shown to enrolled students under that video once published. Other quizzes
// are hidden from the website for now.
export default function Quizzes() {
  const navigate = useNavigate();
  const [toast, setToast] = useState(null);
  const { data, loading, error, reload } = useFetch("/quizzes", { initial: [] });
  const quizzes = data || [];
  const [ready, setReady] = useState(null); // { template, course, video, timeLimit } while the modal is open
  const [adding, setAdding] = useState(false);
  const [timing, setTiming] = useState(null); // { quiz, fields } while the time modal is open
  const [savingTime, setSavingTime] = useState(false);
  const templates = useFetch("/quizzes/templates", { initial: [] });
  const courses = useFetch("/courses?all=1", { initial: [] });
  const readyTemplate = ready && (templates.data || []).find((x) => x.key === ready.template);
  const lessonVideos = useFetch(readyTemplate?.lesson && ready?.course ? `/course-videos?course=${ready.course}` : null, { initial: [], deps: [readyTemplate?.lesson, ready?.course] });
  const videoChoices = readyTemplate?.lesson && ready?.course ? lessonVideos.data || [] : [];
  // The video the quiz goes under: the one picked, or else the video with the lesson's number.
  const chosenVideo = ready?.video || videoChoices[(readyTemplate?.lesson || 1) - 1]?._id || "";

  // Guess the course for a ready-made quiz from the course names.
  const openReady = (key) => {
    const t = (templates.data || []).find((x) => x.key === key) || (templates.data || [])[0];
    if (!t) return;
    const re = new RegExp(t.match, "i");
    const course = (courses.data || []).find((c) => re.test(`${c.name} ${c.nameBn || ""}`));
    setReady({ template: t.key, course: course?._id || "", video: "", timeLimit: t.timeLimit ?? 10 });
  };

  const addReady = async () => {
    setAdding(true);
    try {
      const r = await api.post("/quizzes/from-template", { ...ready, video: chosenVideo || undefined });
      setReady(null);
      navigate(`/admin/quizzes/${r.data.quiz._id}/edit`);
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    } finally {
      setAdding(false);
    }
  };

  const openTime = (quiz) => setTiming({ quiz, fields: phaseOf(quiz) === "closed" ? { ...toFields(quiz), date: "" } : toFields(quiz) });
  const saveTime = async () => {
    setSavingTime(true);
    try {
      await api.patch(`/quizzes/${timing.quiz._id}/schedule`, toWindow(timing.fields));
      setTiming(null);
      setToast({ message: "Quiz time saved. It opens and closes by itself.", type: "success" });
      reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    } finally {
      setSavingTime(false);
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
        subtitle="A lesson quiz (linked to a course video) shows under that video for enrolled students once you publish it. Other quizzes are hidden from the website for now. Questions and past results are kept here."
        actions={<>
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
            return (
              <li key={q._id} className="p-4 flex flex-col sm:flex-row gap-4 sm:items-center">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2 flex-wrap">
                    {q.title}
                    {q.isPublished ? <Badge color="green"><Eye className="w-3 h-3" /> On website</Badge> : <Badge color="amber"><EyeOff className="w-3 h-3" /> Hidden</Badge>}
                    {q.isPublished && q.closesAt && <Badge color={PHASE[phaseOf(q)][0]}>{PHASE[phaseOf(q)][1]}</Badge>}
                  </h3>
                  {q.titleBn && <p className="text-sm text-gray-500">{q.titleBn}</p>}
                  <p className="text-xs text-indigo-600 font-semibold mt-0.5">{q.course ? q.course.name : "No course (general)"}{q.video ? ` · Video: ${q.video.title || "removed"}` : ""}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {q.bankSize > q.questionCount ? `${q.questionCount} random of ${q.bankSize} questions` : `${q.questionCount} questions`} · {q.totalMarks} marks{q.video ? " · lesson quiz" : ""}{q.autoUpdate ? " · updates itself from the question bank" : ""} · {q.timeLimit ? `${q.timeLimit} min` : "no time limit"} · one try
                  </p>
                  <p className={`text-xs mt-1 font-semibold flex items-center gap-1 ${q.closesAt ? "text-gray-700" : "text-amber-700"}`}><Clock className="w-3.5 h-3.5" />{q.closesAt ? enWindow(q) : q.isPublished ? "No time set, so it is open all the time" : "No time set yet"}</p>
                  <p className="text-xs text-gray-500 mt-1">{q.attempts} taken</p>
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  <Button size="sm" variant={q.closesAt ? "ghost" : "soft"} icon={Clock} onClick={() => openTime(q)}>Set time</Button>
                  <Button size="sm" variant="soft" icon={BarChart3} onClick={() => navigate(`/admin/quizzes/${q._id}/results`)}>Results</Button>
                  <Button size="sm" variant="ghost" icon={Pencil} onClick={() => navigate(`/admin/quizzes/${q._id}/edit`)}>Edit</Button>
                  <Button size="sm" variant="ghost" icon={q.isPublished ? EyeOff : Eye} onClick={() => (!q.isPublished && !q.closesAt ? openTime(q) : run(() => api.patch(`/quizzes/${q._id}/publish`, { isPublished: !q.isPublished }), q.isPublished ? "Hidden from the website" : q.video ? "Shown under the video" : "Shown on the website"))}>{q.isPublished ? "Hide" : "Publish"}</Button>
                  <Button size="sm" variant="ghost" icon={Trash2} className="text-red-600" onClick={() => remove(q)} aria-label="Delete" />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={Boolean(timing)}
        onClose={() => setTiming(null)}
        title="Set quiz time"
        footer={<><Button variant="secondary" onClick={() => setTiming(null)}>Cancel</Button><Button icon={Clock} loading={savingTime} onClick={saveTime}>Save and publish</Button></>}
      >
        {timing && (
          <div className="space-y-4">
            <p className="text-sm font-semibold text-gray-900">{timing.quiz.titleBn || timing.quiz.title}</p>
            <QuizTimeFields value={timing.fields} onChange={(fields) => setTiming((t) => ({ ...t, fields }))} />
            <p className="text-sm text-gray-500">Students see the time beforehand, but can start only between these times. A quiz still running at the closing time is sent in with the answers given so far.</p>
          </div>
        )}
      </Modal>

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
                setReady((r) => ({ ...r, template: e.target.value, course: course?._id || r.course, video: "", timeLimit: t?.timeLimit ?? r.timeLimit }));
              }} options={(templates.data || []).map((t) => ({ value: t.key, label: `${t.label} · ${t.questionCount} questions` }))} />
            </Field>
            <Field label="Course" hint="The quiz is shown under this course on the Quiz page.">
              <Select value={ready.course} onChange={(e) => setReady((r) => ({ ...r, course: e.target.value, video: "" }))} placeholder="No course (general quiz)" options={(courses.data || []).map((c) => ({ value: c._id, label: c.nameBn ? `${c.name} / ${c.nameBn}` : c.name }))} />
            </Field>
            <Field label="Time (minutes)" hint={readyTemplate?.lesson ? `Each question gets an equal share of this time (10 minutes for 10 questions = 1 minute each). 0 means no time limit.` : "0 means no time limit."}>
              <Input type="number" min="0" max="600" value={ready.timeLimit} onChange={(e) => setReady((r) => ({ ...r, timeLimit: e.target.value }))} />
            </Field>
            {readyTemplate?.lesson ? (
              <>
                {ready.course && (
                  <Field label="Video" hint="Students see the quiz under this video. Videos are numbered in the order of the course's Videos page.">
                    {videoChoices.length ? (
                      <Select value={chosenVideo} onChange={(e) => setReady((r) => ({ ...r, video: e.target.value }))} options={videoChoices.map((v, i) => ({ value: v._id, label: `Video ${i + 1}: ${v.title}` }))} />
                    ) : (
                      <p className="text-sm text-gray-500">{lessonVideos.loading ? "Loading videos…" : "This course has no videos yet."}</p>
                    )}
                  </Field>
                )}
                <p className="text-sm text-gray-500">The quiz is added hidden, with 1 mark per question. Each student gets 10 of the {readyTemplate.questionCount} questions, picked at random and in random order, has {Number(ready.timeLimit) > 0 ? `${ready.timeLimit} minutes` : "no time limit"}, and can take it only once. Check the questions, then publish it to show it under the video.</p>
              </>
            ) : (
              <p className="text-sm text-gray-500">The quiz is added hidden, with 1 mark per question. Each student gets 30 questions picked at random (30 marks). Check the questions, change anything you like, then publish it.</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
