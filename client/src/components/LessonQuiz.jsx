import { useCallback, useEffect, useRef, useState } from "react";
import { ClipboardCheck, Play, Send, RotateCcw, CheckCircle2, XCircle, Loader2, Lock, Clock, ChevronRight } from "lucide-react";
import studentApi from "../services/studentApi";
import { cx, errMsg } from "./ui";

const LETTERS = ["ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ"];

// Time for one question: the quiz's time shared equally (0 = no timer).
const perQuestionMs = (quiz, attempt) => (quiz.timeLimit > 0 && attempt?.questions?.length ? (quiz.timeLimit * 60000) / attempt.questions.length : 0);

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
  const [skew, setSkew] = useState(0); // server time minus this device's time
  const [now, setNow] = useState(() => Date.now());
  const sending = useRef(false);
  const [step, setStep] = useState({ index: 0, ends: 0 }); // the question on screen and when its time ends

  const load = useCallback((isLive = () => true) => {
    studentApi.get(base)
      .then((r) => {
        if (!isLive()) return;
        setSkew(new Date(r.data.serverTime).getTime() - Date.now());
        setState({ loading: false, error: "", enrolled: r.data.enrolled, attempt: r.data.attempt, result: r.data.lastResult });
        if (r.data.attempt) {
          try { setAnswers(JSON.parse(localStorage.getItem(storageKey)) || {}); } catch { setAnswers({}); }
          let saved;
          try { saved = JSON.parse(localStorage.getItem(`${storageKey}-step`)); } catch { saved = null; }
          setStep(saved && Number.isInteger(saved.index) ? saved : { index: 0, ends: Date.now() + perQuestionMs(quiz, r.data.attempt) });
        }
      })
      .catch((e) => isLive() && setState((s) => ({ ...s, loading: false, error: errMsg(e) })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, storageKey]);

  useEffect(() => {
    let live = true;
    load(() => live);
    return () => { live = false; };
  }, [load]);

  // Keep answers on this device, so a refresh does not lose them.
  useEffect(() => { if (state.attempt) localStorage.setItem(storageKey, JSON.stringify(answers)); }, [answers, state.attempt, storageKey]);
  useEffect(() => { if (state.attempt) localStorage.setItem(`${storageKey}-step`, JSON.stringify(step)); }, [step, state.attempt, storageKey]);

  const start = async () => {
    setBusy(true);
    setActionError("");
    try {
      const r = await studentApi.post(`${base}/start`);
      setSkew(new Date(r.data.serverTime).getTime() - Date.now());
      setNow(Date.now());
      setAnswers({});
      setStep({ index: 0, ends: Date.now() + perQuestionMs(quiz, r.data.attempt) });
      setState((s) => ({ ...s, attempt: r.data.attempt }));
    } catch (e) {
      setActionError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = async (auto = false) => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setActionError("");
    try {
      const r = await studentApi.post(`${base}/submit`, { answers });
      localStorage.removeItem(storageKey);
      localStorage.removeItem(`${storageKey}-step`);
      setState((s) => ({ ...s, attempt: null, result: r.data.result }));
    } catch (e) {
      setActionError(errMsg(e));
      if (auto) load(); // time is over: show what the server kept
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  // Each question has its own share of the time (10 minutes for 10 questions
  // = 1 minute each). When a question's time ends, the next one comes; after
  // the last, the answers are sent. The server keeps the whole quiz's deadline.
  const perQ = state.attempt ? perQuestionMs(quiz, state.attempt) : 0;
  const deadline = state.attempt?.deadline ? new Date(state.attempt.deadline).getTime() : null;
  const count = state.attempt?.questions.length || 0;
  const next = () => {
    if (step.index < count - 1) setStep({ index: step.index + 1, ends: Date.now() + perQ });
    else submit(true);
  };
  const tickRef = useRef(null);
  useEffect(() => {
    tickRef.current = (at) => {
      if (perQ && step.ends && at >= step.ends) next();
      else if (deadline && deadline - (at + skew) <= 0) submit(true);
    };
  });
  useEffect(() => {
    if (!state.attempt || (!perQ && !deadline)) return undefined;
    const t = setInterval(() => {
      const at = Date.now();
      setNow(at);
      tickRef.current?.(at);
    }, 1000);
    return () => clearInterval(t);
  }, [state.attempt, perQ, deadline]);
  const left = perQ ? Math.max(0, step.ends - now) : deadline ? Math.max(0, deadline - (now + skew)) : null;
  const clock = left === null ? "" : `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}`;

  const { attempt, result } = state;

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
        ) : attempt ? (() => {
          const q = attempt.questions[Math.min(step.index, attempt.questions.length - 1)];
          const last = step.index >= attempt.questions.length - 1;
          return (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-sm font-semibold text-gray-700">Question {step.index + 1} of {attempt.questions.length} / {attempt.questions.length}টির মধ্যে {step.index + 1} নম্বর প্রশ্ন</p>
                {clock && (
                  <span className={cx("inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-semibold", left < 15000 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800")}>
                    <Clock className="w-4 h-4" />{perQ ? "Time for this question / এই প্রশ্নের সময়" : "Time left / বাকি সময়"} <span className="text-lg tabular-nums">{clock}</span>
                  </span>
                )}
              </div>
              <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${(step.index / attempt.questions.length) * 100}%` }} /></div>
              <div key={q._id}>
                <p className="font-semibold text-gray-900">{step.index + 1}. {q.textBn || q.text}</p>
                {q.textBn && q.text && <p className="text-xs text-gray-500 mt-0.5">{q.text}</p>}
                <div className="mt-3 grid gap-2">
                  {q.options.map((o, oi) => {
                    const picked = answers[q._id] === oi;
                    return (
                      <button key={oi} type="button" onClick={() => setAnswers((x) => ({ ...x, [q._id]: oi }))}
                        className={cx("flex items-start gap-2 text-left px-3 py-2 rounded-xl border text-sm transition", picked ? "bg-indigo-50 border-indigo-400 text-indigo-900" : "bg-white border-gray-200 hover:border-indigo-300 text-gray-800")}>
                        <span className={cx("w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0", picked ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-600")}>{LETTERS[oi]}</span>
                        <span className="pt-0.5">{o}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {actionError && <p className="text-sm text-red-600">{actionError}</p>}
              <div className="flex items-center justify-between gap-3 flex-wrap border-t border-gray-100 pt-4">
                <p className="text-xs text-gray-500">You cannot go back to a question. / আগের প্রশ্নে ফিরে যাওয়া যাবে না।</p>
                <button type="button" onClick={next} disabled={busy} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-60">
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : last ? <Send className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}{last ? "Submit / জমা দিন" : "Next / পরবর্তী"}
                </button>
              </div>
            </div>
          );
        })() : result ? (

          <div className="space-y-4">
            <div className="rounded-xl bg-indigo-50 px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
              <p className="text-sm text-indigo-900">Your points / আপনার পয়েন্ট: <span className="text-xl font-bold">{result.score}</span> / {result.totalMarks}</p>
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
            <p className="text-sm text-gray-500">{quiz.questionCount} questions · 1 point each{quiz.timeLimit ? ` · ${quiz.timeLimit} minutes` : ""}{quiz.allowRetake ? "" : " · one try"} / {quiz.questionCount}টি প্রশ্ন · প্রতিটিতে ১ পয়েন্ট{quiz.timeLimit ? ` · ${quiz.timeLimit} মিনিট` : ""}{quiz.allowRetake ? "" : " · একবারই দেওয়া যাবে"}</p>
            {quiz.timeLimit > 0 && <p className="text-xs text-gray-500">One question at a time, {Math.round((quiz.timeLimit * 60) / Math.max(1, quiz.questionCount))} seconds each. When a question's time ends, the next one comes, and after the last one your answers are sent by themselves. Your points count toward your final exam marks (100 points = 1 mark). / একবারে একটি প্রশ্ন, প্রতিটির জন্য {Math.round((quiz.timeLimit * 60) / Math.max(1, quiz.questionCount))} সেকেন্ড। সময় শেষ হলে পরের প্রশ্ন চলে আসবে, শেষ প্রশ্নের পর উত্তর নিজে থেকেই জমা হবে। এই পয়েন্ট আপনার ফাইনাল পরীক্ষার নম্বরে যোগ হবে (১০০ পয়েন্ট = ১ নম্বর)।</p>}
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
