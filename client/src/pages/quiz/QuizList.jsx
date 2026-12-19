import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardCheck, GraduationCap, Award, Clock, ListChecks, Target, ChevronRight, CheckCircle2, RotateCcw } from "lucide-react";
import api from "../../services/api";
import studentApi from "../../services/studentApi";
import SEO from "../../components/SEO";
import Bi from "../../components/Bi";
import { Spinner, ErrorBox, errMsg } from "../../components/ui";
import QuizShell from "./QuizShell";
import { studentSignedIn } from "../../lib/studentSession";
import SignInPrompt from "./SignInPrompt";

// /quiz: the published quizzes. Visitors see them and are asked to sign in;
// signed-in students see their own result and certificate on each.
export default function QuizList() {
  const signedIn = studentSignedIn();
  const [state, setState] = useState({ loading: true, data: [], error: "" });

  useEffect(() => {
    const req = signedIn ? studentApi.get("/student-portal/quizzes") : api.get("/public/quizzes");
    req.then((r) => setState({ loading: false, data: r.data || [], error: "" }))
      .catch((e) => setState({ loading: false, data: [], error: errMsg(e) }));
  }, [signedIn]);

  return (
    <QuizShell>
      <SEO title="Quiz — Al Bayan Institute" description="Online quizzes for Al Bayan Institute students. Pass and get a certificate with your name." />
      <div className="text-center my-10">
        <h3 className="inline-flex items-center gap-2 text-xs font-bold text-indigo-600 uppercase tracking-[0.16em]"><ClipboardCheck className="w-4 h-4" />Quiz / কুইজ</h3>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mt-3">Test your knowledge</h1>
        <p className="text-lg font-semibold text-gray-700 mt-1">নিজের জ্ঞান যাচাই করুন</p>
        <p className="text-gray-500 mt-3 max-w-2xl mx-auto text-sm leading-relaxed">
          Get the pass mark and receive a certificate with your name. / পাস মার্ক পেলে নিজের নামে সনদপত্র পাবেন।
        </p>
      </div>

      {!signedIn && <div className="mb-8"><SignInPrompt next="/quiz" /></div>}

      {state.loading ? (
        <Spinner />
      ) : state.error ? (
        <ErrorBox error={state.error} />
      ) : state.data.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-14 text-center">
          <ClipboardCheck className="w-10 h-10 text-gray-300 mx-auto" />
          <p className="text-base font-semibold text-gray-700 mt-4"><Bi en="No quiz right now" bn="এখন কোনো কুইজ নেই" /></p>
          <p className="text-sm text-gray-400 mt-1">Check back soon. / শীঘ্রই আবার দেখুন।</p>
        </div>
      ) : (
        <div className="space-y-10">
          {groupByCourse(state.data).map((g) => (
            <section key={g.key}>
              <h2 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.12em] text-gray-500">
                <GraduationCap className="w-4 h-4 text-indigo-500" />
                {g.course ? <span>{g.course.name}{g.course.nameBn ? <span className="font-semibold normal-case tracking-normal"> / {g.course.nameBn}</span> : null}</span> : <Bi en="General" bn="সাধারণ" />}
              </h2>
              <div className="grid gap-5 sm:grid-cols-2">
                {g.quizzes.map((q) => <QuizCard key={q._id} q={q} signedIn={signedIn} />)}
              </div>
            </section>
          ))}
        </div>
      )}
    </QuizShell>
  );
}

// One section per course; quizzes without a course come last.
function groupByCourse(list) {
  const groups = new Map();
  list.forEach((q) => {
    const key = q.course?._id || "general";
    if (!groups.has(key)) groups.set(key, { key, course: q.course || null, quizzes: [] });
    groups.get(key).quizzes.push(q);
  });
  return [...groups.values()].sort((a, b) => (a.course ? 0 : 1) - (b.course ? 0 : 1));
}

function QuizCard({ q, signedIn }) {
  const my = q.my;
  const facts = [
    { icon: ListChecks, en: `${q.questionCount} questions`, bn: `${q.questionCount}টি প্রশ্ন` },
    { icon: Target, en: `${q.totalMarks} marks`, bn: `মোট ${q.totalMarks} নম্বর` },
    { icon: Award, en: `Certificate at ${q.passMark}+`, bn: `${q.passMark}+ নম্বরে সনদ` },
    { icon: Clock, en: q.timeLimit ? `${q.timeLimit} minutes` : "No time limit", bn: q.timeLimit ? `${q.timeLimit} মিনিট` : "সময়সীমা নেই" },
  ];
  const canStart = signedIn && my && my.enrolled && !my.passed && (my.attempts === 0 || q.allowRetake || my.inProgress);

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">{q.title}</h2>
          {q.titleBn && <p className="text-gray-600 font-medium">{q.titleBn}</p>}
        </div>
        {my?.passed && <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold whitespace-nowrap"><CheckCircle2 className="w-3.5 h-3.5" />Passed</span>}
      </div>
      {q.description && <p className="mt-2 text-sm text-gray-600 whitespace-pre-line">{q.description}</p>}
      <ul className="mt-4 grid grid-cols-2 gap-2 text-xs text-gray-600">
        {facts.map((f) => (
          <li key={f.en} className="flex items-start gap-1.5"><f.icon className="w-3.5 h-3.5 mt-0.5 text-indigo-500 flex-shrink-0" /><span>{f.en}<br /><span className="text-gray-400">{f.bn}</span></span></li>
        ))}
      </ul>
      {signedIn && my?.attempts > 0 && (
        <p className="mt-4 text-sm text-gray-700">
          <Bi en="Your best score" bn="আপনার সর্বোচ্চ নম্বর" />: <span className="font-bold">{my.bestScore} / {q.totalMarks}</span>
        </p>
      )}
      <div className="mt-auto pt-5 flex flex-wrap gap-2">
        {my?.passed && (
          <Link to={`/certificate/${my.certificateId}`} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-bold hover:bg-amber-600"><Award className="w-4 h-4" /><Bi en="My certificate" bn="আমার সনদ" /></Link>
        )}
        {canStart && (
          <Link to={`/quiz/${q._id}`} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700">
            {my.inProgress ? <><ChevronRight className="w-4 h-4" /><Bi en="Continue" bn="চালিয়ে যান" /></> : my.attempts ? <><RotateCcw className="w-4 h-4" /><Bi en="Try again" bn="আবার চেষ্টা করুন" /></> : <><ChevronRight className="w-4 h-4" /><Bi en="Take the quiz" bn="কুইজ দিন" /></>}
          </Link>
        )}
        {signedIn && my && !my.enrolled && !my.passed && (
          <p className="text-sm text-gray-500">Only students enrolled in this course can take this quiz. / শুধু এই কোর্সে ভর্তি শিক্ষার্থীরা এই কুইজ দিতে পারবে।</p>
        )}
        {signedIn && my && my.enrolled && !my.passed && !canStart && (
          <p className="text-sm text-gray-500">You did not reach {q.passMark} marks. This quiz can be taken only once. / আপনি {q.passMark} নম্বর পাননি। এই কুইজ একবারই দেওয়া যায়।</p>
        )}
        {!signedIn && (
          <Link to={`/student-login?next=${encodeURIComponent(`/quiz/${q._id}`)}`} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white ring-1 ring-indigo-200 text-indigo-700 text-sm font-bold hover:bg-indigo-50"><Bi en="Sign in to start" bn="শুরু করতে লগইন করুন" /></Link>
        )}
      </div>
    </div>
  );
}
