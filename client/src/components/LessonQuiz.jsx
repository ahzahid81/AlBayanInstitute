import { useEffect, useState } from "react";
import { ClipboardCheck, Play, Send, RotateCcw, CheckCircle2, XCircle, Loader2, Lock } from "lucide-react";
import studentApi from "../services/studentApi";
import { cx, errMsg } from "./ui";

const LETTERS = ["ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ"];

// The quiz of one lesson video, shown under the video in the student's
// video library. The student answers here, sees the score and the right
// answers, and may try again if the admin allows it. No certificate.
export default function LessonQuiz({ quiz }) {
  const base = `/student-portal/lesson-quizzes/${quiz._id}`;
  const [state, setState] = useState({ loading: true, error: "", enrolled: quiz.my?.enrolled, attempt: null, result: null });
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const storageKey = `lesson-quiz-${quiz._id}`;

  useEffect(() => {
    let live = true;
    studentApi.get(base)
      .then((r) => {
        if (!live) return;
        setState({ loading: false, error: "", enrolled: r.data.enrolled, attempt: r.data.attempt, result: r.data.lastResult });
        if (r.data.attempt) {
          try { setAnswers(JSON.parse(localStorage.getItem(storageKey)) || {}); } catch { setAnswers({}); }
        }
      })
      .catch((e) => live && setState((s) => ({ ...s, loading: false, error: errMsg(e) })));
    return () => { live = false; };
  }, [base, storageKey]);

  // Keep answers on this device, so a refresh does not lose them.
  useEffect(() => { if (state.attempt) localStorage.setItem(storageKey, JSON.stringify(answers)); }, [answers, state.attempt, storageKey]);

  const start = async () => {
    setBusy(true);
    setActionError("");
    try {
      const r = await studentApi.post(`${base}/start`);
      setAnswers({});
      setState((s) => ({ ...s, attempt: r.data.attempt }));
    } catch (e) {
      setActionError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    const left = state.attempt.questions.filter((q) => answers[q._id] === undefined).length;
    if (left && !window.confirm(`${left} question${left > 1 ? "s are" : " is"} not answered. Submit anyway?\n${left}টি প্রশ্নের উত্তর দেওয়া হয়নি। তবুও জমা দেবেন?`)) return;
    setBusy(true);
    setActionError("");
    try {
      const r = await studentApi.post(`${base}/submit`, { answers });
      localStorage.removeItem(storageKey);
      setState((s) => ({ ...s, attempt: null, result: r.data.result }));
    } catch (e) {
      setActionError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const { attempt, result } = state;
  const answered = attempt ? attempt.questions.filter((q) => answers[q._id] !== undefined).length : 0;

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 flex items-start gap-3">
        <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0"><ClipboardCheck className="w-5 h-5" /></span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-emerald-700">Lesson quiz / পাঠের কুইজ</p>
          <h3 className="font-bold text-gray-900 leading-snug">{quiz.titleBn || quiz.title}</h3>
          {quiz.titleBn && <p className="text-xs text-gray-500">{quiz.title}</p>}
        </div>
      </div>

      <div className="p-4">
        {state.loading ? (
          <p className="text-sm text-gray-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Loading the quiz… / কুইজ লোড হচ্ছে…</p>
        ) : state.error ? (
          <p className="text-sm text-red-600">{state.error}</p>
        ) : !state.enrolled ? (
          <p className="text-sm text-gray-600 flex items-start gap-2"><Lock className="w-4 h-4 mt-0.5 text-gray-400 flex-shrink-0" /><span>Only students enrolled in this course by the office can take this quiz.<br />শুধু অফিস থেকে এই কোর্সে ভর্তি হওয়া শিক্ষার্থীরা এই কুইজ দিতে পারবে।</span></p>
        ) : attempt ? (
          <div className="space-y-5">
            <ol className="space-y-5">
              {attempt.questions.map((q, i) => (
                <li key={q._id}>
                  <p className="font-semibold text-gray-900">{i + 1}. {q.textBn || q.text}</p>
                  {q.textBn && q.text && <p className="text-xs text-gray-500 mt-0.5">{q.text}</p>}
                  <div className="mt-2 grid gap-2">
                    {q.options.map((o, oi) => {
                      const picked = answers[q._id] === oi;
                      return (
                        <button key={oi} type="button" onClick={() => setAnswers((a) => ({ ...a, [q._id]: oi }))}
                          className={cx("flex items-start gap-2 text-left px-3 py-2 rounded-xl border text-sm transition", picked ? "bg-indigo-50 border-indigo-400 text-indigo-900" : "bg-white border-gray-200 hover:border-indigo-300 text-gray-800")}>
                          <span className={cx("w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0", picked ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-600")}>{LETTERS[oi]}</span>
                          <span className="pt-0.5">{o}</span>
                        </button>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ol>
            {actionError && <p className="text-sm text-red-600">{actionError}</p>}
            <div className="flex items-center justify-between gap-3 flex-wrap border-t border-gray-100 pt-4">
              <p className="text-sm text-gray-500">{answered} of {attempt.questions.length} answered / {attempt.questions.length}টির মধ্যে {answered}টির উত্তর দেওয়া হয়েছে</p>
              <button type="button" onClick={submit} disabled={busy} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-60">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}Submit answers / উত্তর জমা দিন
              </button>
            </div>
          </div>
        ) : result ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-indigo-50 px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
              <p className="text-sm text-indigo-900">Your score / আপনার নম্বর: <span className="text-xl font-bold">{result.score}</span> / {result.totalMarks}</p>
              {quiz.allowRetake && (
                <button type="button" onClick={start} disabled={busy} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white ring-1 ring-indigo-200 text-indigo-700 text-sm font-bold hover:bg-indigo-100 disabled:opacity-60">
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}Try again / আবার চেষ্টা করুন
                </button>
              )}
            </div>
            {actionError && <p className="text-sm text-red-600">{actionError}</p>}
            <ol className="space-y-4">
              {(result.review || []).map((q, i) => {
                const right = q.chosen === q.correct;
                return (
                  <li key={q._id}>
                    <p className="font-semibold text-gray-900 flex items-start gap-1.5">
                      {right ? <CheckCircle2 className="w-4 h-4 mt-1 text-emerald-600 flex-shrink-0" /> : <XCircle className="w-4 h-4 mt-1 text-red-500 flex-shrink-0" />}
                      <span>{i + 1}. {q.textBn || q.text}</span>
                    </p>
                    <ul className="mt-1.5 ml-6 space-y-1 text-sm">
                      {q.options.map((o, oi) => (
                        <li key={oi} className={cx("px-2 py-1 rounded-lg", oi === q.correct ? "bg-emerald-50 text-emerald-800 font-semibold" : oi === q.chosen ? "bg-red-50 text-red-700 line-through" : "text-gray-500")}>
                          {LETTERS[oi]}. {o}
                        </li>
                      ))}
                      {q.chosen === -1 && <li className="text-xs text-gray-400">Not answered / উত্তর দেওয়া হয়নি</li>}
                    </ul>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          <div className="space-y-3">
            {quiz.description && <p className="text-sm text-gray-600">{quiz.description}</p>}
            <p className="text-sm text-gray-500">{quiz.questionCount} questions · {quiz.totalMarks} marks{quiz.timeLimit ? ` · ${quiz.timeLimit} minutes` : ""} / {quiz.questionCount}টি প্রশ্ন · {quiz.totalMarks} নম্বর{quiz.timeLimit ? ` · ${quiz.timeLimit} মিনিট` : ""}</p>
            {actionError && <p className="text-sm text-red-600">{actionError}</p>}
            <button type="button" onClick={start} disabled={busy} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-60">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}Start the quiz / কুইজ শুরু করুন
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
