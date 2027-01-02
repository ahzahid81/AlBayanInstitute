import { useCallback, useEffect, useRef, useState } from "react";
import { ClipboardCheck, Play, Send, RotateCcw, CheckCircle2, XCircle, Loader2, Lock, Clock, ChevronRight, AlertTriangle } from "lucide-react";
import studentApi from "../services/studentApi";
import { cx, errMsg } from "./ui";
import { bn, bnNum } from "../lib/bangla";
import { bnTime, bnWindow, phaseOf } from "../lib/quizTime";

const LETTERS = ["ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ"];

// Time for one question: the quiz's time shared equally (0 = no timer).
const perQuestionMs = (quiz, attempt) => (quiz.timeLimit > 0 && attempt?.questions?.length ? (quiz.timeLimit * 60000) / attempt.questions.length : 0);

// The quiz of one lesson video, shown under the video in the student's
// video library. The student answers here, sees the score and the right
// answers, and may try again if the admin allows it. No certificate.
// A quiz with a fixed time opens and closes by itself. Leaving the quiz
// (another browser tab or app, another portal page or lesson) cancels it: no
// points, and the one try is used.
export default function LessonQuiz({ quiz }) {
  const base = `/student-portal/lesson-quizzes/${quiz._id}`;
  const [state, setState] = useState({ loading: true, error: "", enrolled: quiz.my?.enrolled, attempt: null, result: null, window: null });
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const storageKey = `lesson-quiz-${quiz._id}`;
  const leftKey = `${storageKey}-left`; // "left" = went away, "unload" = page closed or refreshed
  const [left, setLeft] = useState(false); // the student left, so the quiz is over
  const [skew, setSkew] = useState(0); // server time minus this device's time
  const [now, setNow] = useState(() => Date.now());
  const sending = useRef(false);
  const [step, setStep] = useState({ index: 0, ends: 0 }); // the question on screen and when its time ends

  const load = useCallback((isLive = () => true) => {
    studentApi.get(base)
      .then((r) => {
        if (!isLive()) return;
        setSkew(new Date(r.data.serverTime).getTime() - Date.now());
        setState({ loading: false, error: "", enrolled: r.data.enrolled, attempt: r.data.attempt, result: r.data.lastResult, window: r.data.window });
        if (r.data.attempt) {
          // Left earlier and the answers did not reach the server: send them now.
          // A plain refresh is not leaving, so the quiz goes on.
          const mark = localStorage.getItem(leftKey);
          const refreshed = performance.getEntriesByType("navigation")[0]?.type === "reload";
          if (mark === "left" || (mark === "unload" && !refreshed)) setLeft(true);
          else localStorage.removeItem(leftKey);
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
      localStorage.removeItem(leftKey);
      setLeft(document.hidden); // went away while the quiz was opening
      setStep({ index: 0, ends: Date.now() + perQuestionMs(quiz, r.data.attempt) });
      setState((s) => ({ ...s, attempt: r.data.attempt }));
    } catch (e) {
      setActionError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = async (auto = false, gone = left) => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setActionError("");
    try {
      const r = await studentApi.post(`${base}/submit`, { answers, left: gone }, { adapter: "fetch", fetchOptions: { keepalive: true } }); // keepalive: still sent if the page is closing
      localStorage.removeItem(leftKey);
      localStorage.removeItem(storageKey);
      localStorage.removeItem(`${storageKey}-step`);
      setState((s) => ({ ...s, attempt: null, result: r.data.result }));
    } catch (e) {
      setActionError(errMsg(e));
      if (auto && e.response) load(); // time is over: show what the server kept
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  // Leaving the quiz ends it. Phones look the same to a website when a call
  // covers the screen or the screen locks, so those end it too.
  const leaveRef = useRef(null);
  useEffect(() => {
    leaveRef.current = () => {
      if (!state.attempt || left) return;
      localStorage.setItem(leftKey, "left");
      setLeft(true);
      submit(true, true);
    };
  });
  useEffect(() => {
    let unloading = false; // closing or refreshing also hides the page
    const onUnload = () => { unloading = true; if (state.attempt && !left) localStorage.setItem(leftKey, "unload"); };
    const onHide = () => { if (document.hidden && !unloading) leaveRef.current?.(); };
    const onBack = (e) => { unloading = false; if (e.persisted) leaveRef.current?.(); };
    window.addEventListener("pagehide", onUnload);
    window.addEventListener("pageshow", onBack);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", onUnload);
      window.removeEventListener("pageshow", onBack);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [state.attempt, left, leftKey]);
  useEffect(() => () => leaveRef.current?.(), []); // opened another lesson or portal page

  // That the student left is sent again until it arrives.
  const retryRef = useRef(null);
  useEffect(() => { retryRef.current = () => submit(true); });
  useEffect(() => {
    if (!left || !state.attempt) return undefined;
    retryRef.current();
    const t = setInterval(() => retryRef.current(), 5000);
    return () => clearInterval(t);
  }, [left, state.attempt]);

  // Keep the phone's screen on during the quiz, so it does not lock by itself.
  useEffect(() => {
    if (!state.attempt || left || !navigator.wakeLock) return undefined;
    let lock = null;
    let over = false;
    navigator.wakeLock.request("screen").then((l) => { if (over) l.release(); else lock = l; }).catch(() => {});
    return () => { over = true; lock?.release(); };
  }, [state.attempt, left]);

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
    if (!state.attempt || left || (!perQ && !deadline)) return undefined;
    const t = setInterval(() => {
      const at = Date.now();
      setNow(at);
      tickRef.current?.(at);
    }, 1000);
    return () => clearInterval(t);
  }, [state.attempt, left, perQ, deadline]);
  // Before the quiz: watch the clock, so it opens and closes on the page by itself.
  const waiting = Boolean(state.window?.closesAt) && !state.attempt && !state.result;
  useEffect(() => {
    if (!waiting) return undefined;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, [waiting]);
  const phase = phaseOf(state.window, now + skew);
  const timeLeft = perQ ? Math.max(0, Math.min(step.ends, deadline ? deadline - skew : Infinity) - now) : deadline ? Math.max(0, deadline - (now + skew)) : null;
  const clock = timeLeft === null ? "" : bnNum(`${Math.floor(timeLeft / 60000)}:${String(Math.floor((timeLeft % 60000) / 1000)).padStart(2, "0")}`);

  const { attempt, result } = state;

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 flex items-start gap-3">
        <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0"><ClipboardCheck className="w-5 h-5" /></span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-emerald-700">পাঠের কুইজ</p>
          <h3 className="font-bold text-gray-900 leading-snug">{quiz.titleBn || bn(quiz.title)}</h3>
        </div>
      </div>

      <div className="p-4">
        {state.loading ? (
          <p className="text-sm text-gray-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />কুইজ লোড হচ্ছে…</p>
        ) : state.error ? (
          <p className="text-sm text-red-600">{state.error}</p>
        ) : !state.enrolled ? (
          <p className="text-sm text-gray-600 flex items-start gap-2"><Lock className="w-4 h-4 mt-0.5 text-gray-400 flex-shrink-0" /><span>শুধু অফিস থেকে এই কোর্সে ভর্তি হওয়া শিক্ষার্থীরা এই কুইজ দিতে পারবে।</span></p>
        ) : attempt && left ? (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-red-700 flex items-start gap-2"><AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" /><span>আপনি কুইজ ছেড়ে অন্য জায়গায় গিয়েছিলেন, তাই কুইজ বাতিল হয়ে গেছে।</span></p>
            <p className="text-sm text-gray-600 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />অফিসে জানানো হচ্ছে…</p>
          </div>
        ) : attempt ? (() => {
          const q = attempt.questions[Math.min(step.index, attempt.questions.length - 1)];
          const last = step.index >= attempt.questions.length - 1;
          return (
            <div className="space-y-4">
              <p className="text-xs font-semibold text-red-700 flex items-start gap-1.5"><AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />অন্য ট্যাব, অ্যাপ বা পাতায় একবার গেলেই কুইজ সঙ্গে সঙ্গে বাতিল হয়ে যাবে।</p>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-sm font-semibold text-gray-700">{bnNum(attempt.questions.length)}টির মধ্যে {bnNum(step.index + 1)} নম্বর প্রশ্ন</p>
                {clock && (
                  <span className={cx("inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-semibold", timeLeft < 15000 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800")}>
                    <Clock className="w-4 h-4" />{perQ ? "এই প্রশ্নের সময়" : "বাকি সময়"} <span className="text-lg tabular-nums">{clock}</span>
                  </span>
                )}
              </div>
              <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${(step.index / attempt.questions.length) * 100}%` }} /></div>
              <div key={q._id}>
                <p className="font-semibold text-gray-900">{bnNum(step.index + 1)}. {q.textBn || bn(q.text)}</p>
                <div className="mt-3 grid gap-2">
                  {q.options.map((o, oi) => {
                    const picked = answers[q._id] === oi;
                    return (
                      <button key={oi} type="button" onClick={() => setAnswers((x) => ({ ...x, [q._id]: oi }))}
                        className={cx("flex items-start gap-2 text-left px-3 py-2 rounded-xl border text-sm transition", picked ? "bg-indigo-50 border-indigo-400 text-indigo-900" : "bg-white border-gray-200 hover:border-indigo-300 text-gray-800")}>
                        <span className={cx("w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0", picked ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-600")}>{LETTERS[oi]}</span>
                        <span className="pt-0.5">{bn(o)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {actionError && <p className="text-sm text-red-600">{actionError}</p>}
              <div className="flex items-center justify-between gap-3 flex-wrap border-t border-gray-100 pt-4">
                <p className="text-xs text-gray-500">আগের প্রশ্নে ফিরে যাওয়া যাবে না।</p>
                <button type="button" onClick={next} disabled={busy} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-60">
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : last ? <Send className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}{last ? "জমা দিন" : "পরবর্তী"}
                </button>
              </div>
            </div>
          );
        })() : result?.cancelled ? (
          <div className="rounded-xl bg-red-50 px-4 py-3 space-y-1.5">
            <p className="font-bold text-red-700 flex items-start gap-2"><XCircle className="w-5 h-5 mt-0.5 flex-shrink-0" /><span>আপনার কুইজ বাতিল হয়েছে</span></p>
            <p className="text-sm text-red-900">কুইজ চলার সময় আপনি অন্য ট্যাব, অ্যাপ বা পাতায় গিয়েছিলেন। এই কুইজে কোনো পয়েন্ট নেই এবং এটি আবার দেওয়া যাবে না।</p>
            <p className="text-sm text-red-900">ভুলবশত হয়ে থাকলে অফিসে জানান। অফিস চাইলে আরেকবার সুযোগ দিতে পারে।</p>
          </div>
        ) : result ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-indigo-50 px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
              <p className="text-sm text-indigo-900">আপনার পয়েন্ট: <span className="text-xl font-bold">{bnNum(result.score)}</span> / {bnNum(result.totalMarks)}</p>
              {quiz.allowRetake && (
                <button type="button" onClick={start} disabled={busy} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white ring-1 ring-indigo-200 text-indigo-700 text-sm font-bold hover:bg-indigo-100 disabled:opacity-60">
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}আবার চেষ্টা করুন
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
                      <span>{bnNum(i + 1)}. {q.textBn || bn(q.text)}</span>
                    </p>
                    <ul className="mt-1.5 ml-6 space-y-1 text-sm">
                      {q.options.map((o, oi) => (
                        <li key={oi} className={cx("px-2 py-1 rounded-lg", oi === q.correct ? "bg-emerald-50 text-emerald-800 font-semibold" : oi === q.chosen ? "bg-red-50 text-red-700 line-through" : "text-gray-500")}>
                          {LETTERS[oi]}. {bn(o)}
                        </li>
                      ))}
                      {q.chosen === -1 && <li className="text-xs text-gray-400">উত্তর দেওয়া হয়নি</li>}
                    </ul>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : phase === "closed" ? (
          <p className="text-sm text-gray-600 flex items-start gap-2"><Lock className="w-4 h-4 mt-0.5 text-gray-400 flex-shrink-0" /><span>এই কুইজের সময় শেষ হয়ে গেছে। সময় ছিল {bnWindow(state.window)}।</span></p>
        ) : (
          <div className="space-y-3">
            {state.window?.closesAt && (
              <p className={cx("rounded-xl px-3 py-2 text-sm font-semibold flex items-start gap-2", phase === "soon" ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800")}>
                <Clock className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{phase === "soon" ? `কুইজের সময়: ${bnWindow(state.window)}। সময় হলে কুইজ নিজে থেকেই খুলে যাবে।` : `কুইজ এখন চলছে। ${bnTime(state.window.closesAt)} টায় বন্ধ হবে, তখন চলমান কুইজও নিজে থেকেই জমা হয়ে যাবে।`}</span>
              </p>
            )}
            {quiz.description && <p className="text-sm text-gray-600">{bn(quiz.description)}</p>}
            <p className="text-sm text-gray-500">{bnNum(quiz.questionCount)}টি প্রশ্ন · প্রতিটিতে ১ পয়েন্ট{quiz.timeLimit ? ` · ${bnNum(quiz.timeLimit)} মিনিট` : ""} · একবারই দেওয়া যাবে</p>
            {quiz.timeLimit > 0 && <p className="text-xs text-gray-500">একবারে একটি প্রশ্ন, প্রতিটির জন্য {bnNum(Math.round((quiz.timeLimit * 60) / Math.max(1, quiz.questionCount)))} সেকেন্ড। সময় শেষ হলে পরের প্রশ্ন চলে আসবে, শেষ প্রশ্নের পর উত্তর নিজে থেকেই জমা হবে।</p>}
            <p className="text-sm font-semibold text-red-700 flex items-start gap-2"><AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" /><span>কুইজ চলার সময় অন্য ট্যাব, অ্যাপ বা পাতায় একবার গেলেই, কল ধরলে বা ফোনের স্ক্রিন বন্ধ হলে কুইজ বাতিল হয়ে যাবে। কোনো পয়েন্ট পাবেন না, আবার দেওয়াও যাবে না।</span></p>
            {actionError && <p className="text-sm text-red-600">{actionError}</p>}
            {phase === "open" && (
              <button type="button" onClick={start} disabled={busy} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-60">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}কুইজ শুরু করুন
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
