import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Award, Clock, ListChecks, Target, Play, Send, CheckCircle2, XCircle, AlertTriangle, Loader2 } from "lucide-react";
import studentApi from "../../services/studentApi";
import SEO from "../../components/SEO";
import Bi from "../../components/Bi";
import { Spinner, ErrorBox, errMsg } from "../../components/ui";
import QuizShell from "./QuizShell";
import { studentSignedIn } from "../../lib/studentSession";
import SignInPrompt from "./SignInPrompt";

const BACK = { to: "/quiz", en: "All quizzes", bn: "সব কুইজ" };

// /quiz/:id: start, answer and submit a quiz (signed-in students only).
export default function QuizTake() {
  const { id } = useParams();
  const signedIn = studentSignedIn();
  const [page, setPage] = useState({ loading: signedIn, data: null, error: "" });
  const [attempt, setAttempt] = useState(null); // running attempt with questions
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [skew, setSkew] = useState(0); // server time minus this device's time

  const storageKey = `quiz-answers-${id}`;

  const load = useCallback(() => {
    studentApi.get(`/student-portal/quizzes/${id}`)
      .then((r) => {
        setSkew(new Date(r.data.serverTime).getTime() - Date.now());
        setPage({ loading: false, data: r.data, error: "" });
        if (r.data.attempt) {
          setAttempt(r.data.attempt);
          try { setAnswers(JSON.parse(localStorage.getItem(storageKey)) || {}); } catch { setAnswers({}); }
        }
      })
      .catch((e) => setPage({ loading: false, data: null, error: errMsg(e) }));
  }, [id, storageKey]);

  useEffect(() => { if (signedIn) load(); }, [signedIn, load]);

  // Keep answers on this device, so a refresh does not lose them.
  useEffect(() => { if (attempt) localStorage.setItem(storageKey, JSON.stringify(answers)); }, [answers, attempt, storageKey]);

  const start = async () => {
    setBusy(true);
    setActionError("");
    try {
      const r = await studentApi.post(`/student-portal/quizzes/${id}/start`);
      setSkew(new Date(r.data.serverTime).getTime() - Date.now());
      setAttempt(r.data.attempt);
      setAnswers({});
      window.scrollTo({ top: 0 });
    } catch (e) {
      setActionError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = useCallback(async (auto = false) => {
    if (!attempt) return;
    if (!auto) {
      const left = attempt.questions.length - Object.keys(answers).length;
      const msg = left > 0
        ? `${left} question(s) are not answered. Submit anyway?\n${left}টি প্রশ্নের উত্তর দেওয়া হয়নি। তবুও জমা দেবেন?`
        : "Submit your answers?\nউত্তর জমা দেবেন?";
      if (!window.confirm(msg)) return;
    }
    setBusy(true);
    setActionError("");
    try {
      const r = await studentApi.post(`/student-portal/quizzes/${id}/submit`, { answers });
      localStorage.removeItem(storageKey);
      setResult(r.data.result);
      setAttempt(null);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setActionError(errMsg(e));
      if (e.response?.status === 400) { setAttempt(null); load(); }
    } finally {
      setBusy(false);
    }
  }, [attempt, answers, id, storageKey, load]);

  if (!signedIn) {
    return <QuizShell back={BACK}><SEO title="Quiz" noindex /><div className="mt-10"><SignInPrompt next={`/quiz/${id}`} /></div></QuizShell>;
  }
  if (page.loading) return <QuizShell back={BACK}><Spinner /></QuizShell>;
  if (page.error) return <QuizShell back={BACK}><div className="mt-8"><ErrorBox error={page.error} /></div></QuizShell>;

  const { quiz, my } = page.data;

  return (
    <QuizShell back={attempt ? null : BACK}>
      <SEO title={`${quiz.title} — Quiz`} noindex />
      {result ? (
        <Result quiz={quiz} result={result} />
      ) : attempt ? (
        <Running quiz={quiz} attempt={attempt} answers={answers} setAnswers={setAnswers} onSubmit={submit} busy={busy} error={actionError} skew={skew} />
      ) : (
        <Intro quiz={quiz} my={my} last={page.data.lastResult} onStart={start} busy={busy} error={actionError} />
      )}
    </QuizShell>
  );
}

function Title({ quiz }) {
  return (
    <div className="mt-6">
      {quiz.course && <p className="text-xs font-bold uppercase tracking-[0.12em] text-indigo-600">{quiz.course.name}{quiz.course.nameBn ? ` / ${quiz.course.nameBn}` : ""}</p>}
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{quiz.title}</h1>
      {quiz.titleBn && <p className="text-lg font-semibold text-gray-600">{quiz.titleBn}</p>}
    </div>
  );
}

function Intro({ quiz, my, last, onStart, busy, error }) {
  const canStart = my.enrolled && !my.passed && (my.attempts === 0 || quiz.allowRetake);
  const facts = [
    { icon: ListChecks, en: "Questions", bn: "প্রশ্ন", v: quiz.questionCount },
    { icon: Target, en: "Total marks", bn: "মোট নম্বর", v: quiz.totalMarks },
    { icon: Award, en: "Marks for certificate", bn: "সনদের জন্য নম্বর", v: `${quiz.passMark}+` },
    { icon: Clock, en: "Time", bn: "সময়", v: quiz.timeLimit ? `${quiz.timeLimit} min` : "No limit / সীমা নেই" },
  ];
  return (
    <>
      <Title quiz={quiz} />
      {quiz.description && <p className="mt-3 text-gray-600 whitespace-pre-line">{quiz.description}</p>}
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {facts.map((f) => (
          <div key={f.en} className="bg-white rounded-2xl border border-gray-200 p-4">
            <f.icon className="w-5 h-5 text-indigo-500" />
            <p className="mt-2 text-xl font-bold text-gray-900">{f.v}</p>
            <p className="text-xs text-gray-500"><Bi en={f.en} bn={f.bn} /></p>
          </div>
        ))}
      </div>

      <div className="mt-6 bg-white rounded-2xl border border-gray-200 p-6">
        <h2 className="font-bold text-gray-900"><Bi en="Before you start" bn="শুরু করার আগে" /></h2>
        <ul className="mt-3 space-y-2 text-sm text-gray-600 list-disc pl-5">
          <li>Choose one answer for each question. / প্রতিটি প্রশ্নের একটি উত্তর বেছে নিন।</li>
          {quiz.bankSize > quiz.questionCount && <li>Your {quiz.questionCount} questions are picked at random, so every student gets different questions. / আপনার {quiz.questionCount}টি প্রশ্ন এলোমেলোভাবে বাছাই করা হবে, তাই প্রত্যেকে ভিন্ন প্রশ্ন পাবে।</li>}
          <li>Only students who get at least {quiz.passMark} marks receive a certificate. / কমপক্ষে {quiz.passMark} নম্বর পেলে সনদপত্র পাবেন।</li>
          {quiz.timeLimit > 0 && <li>The timer starts when you press Start, and the quiz is submitted when time is up. / স্টার্ট চাপলেই সময় শুরু হবে, সময় শেষ হলে উত্তর জমা হয়ে যাবে।</li>}
          <li>{quiz.allowRetake ? "If you do not pass, you can try again. / পাস না করলে আবার চেষ্টা করতে পারবেন।" : "You can take this quiz only once. / এই কুইজ একবারই দেওয়া যাবে।"}</li>
        </ul>

        {last && (
          <p className="mt-5 text-sm text-gray-700"><Bi en="Your last score" bn="আপনার শেষ নম্বর" />: <span className="font-bold">{last.score} / {last.totalMarks}</span></p>
        )}
        {error && <p className="mt-4 text-sm text-red-600 flex items-start gap-2"><AlertTriangle className="w-4 h-4 mt-0.5" />{error}</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          {my.passed ? (
            <Link to={`/certificate/${my.certificateId}`} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 text-white font-bold hover:bg-amber-600"><Award className="w-5 h-5" /><Bi en="View my certificate" bn="আমার সনদ দেখুন" /></Link>
          ) : !my.enrolled ? (
            <p className="text-sm text-gray-600">Only students enrolled in this course by the office can take this quiz. / শুধু অফিস থেকে এই কোর্সে ভর্তি করা শিক্ষার্থীরা এই কুইজ দিতে পারবে।</p>
          ) : canStart ? (
            <button onClick={onStart} disabled={busy} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 disabled:opacity-60">
              {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}<Bi en={my.attempts ? "Try again" : "Start the quiz"} bn={my.attempts ? "আবার চেষ্টা করুন" : "কুইজ শুরু করুন"} />
            </button>
          ) : (
            <p className="text-sm text-gray-600">You have already taken this quiz. / আপনি এই কুইজ আগেই দিয়েছেন।</p>
          )}
        </div>
      </div>
    </>
  );
}

function Countdown({ deadline, skew, onEnd }) {
  const end = new Date(deadline).getTime();
  const [left, setLeft] = useState(() => end - (Date.now() + skew));
  const fired = useRef(false);
  useEffect(() => {
    const t = setInterval(() => {
      const ms = end - (Date.now() + skew);
      setLeft(ms);
      if (ms <= 0 && !fired.current) { fired.current = true; onEnd(); }
    }, 500);
    return () => clearInterval(t);
  }, [end, skew, onEnd]);
  const s = Math.max(0, Math.ceil(left / 1000));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono font-bold ${s <= 60 ? "bg-red-50 text-red-600" : "bg-indigo-50 text-indigo-700"}`}><Clock className="w-4 h-4" />{mm}:{ss}</span>;
}

function Running({ quiz, attempt, answers, setAnswers, onSubmit, busy, error, skew }) {
  const done = Object.keys(answers).length;
  const total = attempt.questions.length;
  const autoSubmit = useCallback(() => onSubmit(true), [onSubmit]);
  return (
    <>
      <div className="sticky top-[69px] z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-gray-50/95 backdrop-blur border-b border-gray-200 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold text-gray-900 truncate">{quiz.title}</p>
          <p className="text-xs text-gray-500">{done} / {total} <Bi en="answered" bn="উত্তর দেওয়া হয়েছে" /></p>
        </div>
        {attempt.deadline && <Countdown deadline={attempt.deadline} skew={skew} onEnd={autoSubmit} />}
      </div>

      <ol className="mt-6 space-y-4">
        {attempt.questions.map((q, i) => (
          <li key={q._id} className="bg-white rounded-2xl border border-gray-200 p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold text-gray-900"><span className="text-indigo-600 mr-1">{i + 1}.</span> {q.text}</p>
              <span className="text-xs text-gray-400 whitespace-nowrap">{q.marks} <Bi en={q.marks === 1 ? "mark" : "marks"} bn="নম্বর" /></span>
            </div>
            {q.textBn && <p className="mt-1 text-gray-700">{q.textBn}</p>}
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {q.options.map((opt, oi) => {
                const on = answers[q._id] === oi;
                return (
                  <label key={oi} className={`flex items-start gap-3 px-4 py-3 rounded-xl border cursor-pointer transition ${on ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500" : "border-gray-200 hover:border-indigo-300 hover:bg-gray-50"}`}>
                    <input type="radio" name={q._id} checked={on} onChange={() => setAnswers((a) => ({ ...a, [q._id]: oi }))} className="mt-1 accent-indigo-600" />
                    <span className="text-sm text-gray-800"><span className="font-semibold text-gray-500 mr-1">{String.fromCharCode(65 + oi)}.</span>{opt}</span>
                  </label>
                );
              })}
            </div>
          </li>
        ))}
      </ol>

      {error && <p className="mt-4 text-sm text-red-600 flex items-start gap-2"><AlertTriangle className="w-4 h-4 mt-0.5" />{error}</p>}
      <div className="mt-6 flex justify-end">
        <button onClick={() => onSubmit(false)} disabled={busy} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 disabled:opacity-60">
          {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}<Bi en="Submit answers" bn="উত্তর জমা দিন" />
        </button>
      </div>
    </>
  );
}

function Result({ quiz, result }) {
  const passed = result.passed;
  return (
    <div className="mt-10 max-w-lg mx-auto bg-white rounded-3xl border border-gray-200 shadow-sm p-8 text-center">
      <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center ${passed ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"}`}>
        {passed ? <CheckCircle2 className="w-9 h-9" /> : <XCircle className="w-9 h-9" />}
      </div>
      <p className="mt-4 text-sm text-gray-500">{quiz.title}</p>
      <p className="mt-1 text-4xl font-bold text-gray-900">{result.score} <span className="text-xl text-gray-400">/ {result.totalMarks}</span></p>
      <p className="text-sm text-gray-500"><Bi en="Your score" bn="আপনার নম্বর" /></p>
      {passed ? (
        <>
          <h2 className="mt-5 text-xl font-bold text-emerald-700">Congratulations! You passed.</h2>
          <p className="font-semibold text-emerald-700">অভিনন্দন! আপনি পাস করেছেন।</p>
          <Link to={`/certificate/${result._id}`} className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 text-white font-bold hover:bg-amber-600"><Award className="w-5 h-5" /><Bi en="Get my certificate" bn="আমার সনদ নিন" /></Link>
        </>
      ) : (
        <>
          <h2 className="mt-5 text-lg font-bold text-gray-800">You need {result.passMark} marks for a certificate.</h2>
          <p className="font-semibold text-gray-700">সনদের জন্য {result.passMark} নম্বর লাগবে।</p>
          {quiz.allowRetake && <p className="mt-3 text-sm text-gray-500">You can try again. / আবার চেষ্টা করতে পারবেন।</p>}
          <Link to="/quiz" className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700"><Bi en="Back to quizzes" bn="কুইজে ফিরুন" /></Link>
        </>
      )}
    </div>
  );
}
