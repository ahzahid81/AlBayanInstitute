import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BarChart3, BookOpen, LogOut, Clock, Users, MapPin, Receipt, Phone, Video, ClipboardCheck, CheckCircle2, PlayCircle, CalendarOff } from "lucide-react";
import studentApi from "../../services/studentApi";
import VideoLibrary from "../../components/VideoLibrary";
import { bn, bnNum } from "../../lib/bangla";
import { bnWindow, phaseOf } from "../../lib/quizTime";
import StudentHomework from "./StudentHomework";
import ProgressReport from "../../components/ProgressReport";
import { WeekRoutine, HolidayList, PrintRoutine } from "../../components/ClassRoutineView";
import { dayRangeText } from "../../lib/routine";
import NotificationBell from "../../components/NotificationBell";
import MobilePay from "../../components/MobilePay";
import ChangePassword from "../../components/ChangePassword";
import { Card, Badge, StatusBadge, Spinner, ErrorBox, Empty, Tabs, Table, fmtDate, money, scheduleText, fileUrl, errMsg } from "../../components/ui";

function usePortal(path, enabled = true) {
  const [state, setState] = useState({ data: null, loading: enabled, error: "" });
  useEffect(() => {
    if (!enabled) return;
    setState((s) => ({ ...s, loading: true }));
    studentApi.get(path).then((r) => setState({ data: r.data, loading: false, error: "" })).catch((e) => setState({ data: null, loading: false, error: errMsg(e) }));
  }, [path, enabled]);
  return state;
}

function Home({ d, onOpen }) {
  const h = d.nextHoliday;
  return (
    <div className="space-y-5">
      {h && (
        <button onClick={() => onOpen("routine")} className="w-full text-left flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 hover:bg-amber-100/70 transition">
          <CalendarOff className="w-5 h-5 flex-shrink-0 text-amber-700" /><span><b>Holiday: {h.title}</b> · {dayRangeText(h.from, h.to)}</span>
        </button>
      )}
      <div className="grid sm:grid-cols-3 gap-4">
        <Card><p className="text-xs text-gray-500">My courses</p><p className="text-2xl font-bold">{d.enrollments.filter((e) => e.status === "Active").length}</p></Card>
        <Card><p className="text-xs text-gray-500">Fees due now</p><p className={`text-2xl font-bold ${d.fees.outstanding > 0 ? "text-red-600" : "text-emerald-600"}`}>{money(d.fees.outstanding)}</p></Card>
        <Card><p className="text-xs text-gray-500">Student ID</p><p className="text-2xl font-bold font-mono">{d.student.studentId}</p></Card>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {d.enrollments.map((e) => (
          <Card key={e._id}>
            <div className="flex justify-between gap-2">
              <div><p className="text-xs text-indigo-600 font-semibold">{e.course?.name}</p><h3 className="font-bold text-lg">{e.batch?.name}</h3><p className="text-xs text-gray-400">Roll {e.roll} · since {fmtDate(e.enrollDate)}</p></div>
              <StatusBadge status={e.status} />
            </div>
            <div className="text-sm text-gray-600 space-y-1 mt-3">
              {scheduleText(e.batch) && <p className="flex items-center gap-2"><Clock className="w-4 h-4 text-gray-400" />{scheduleText(e.batch)}</p>}
              {e.batch?.teachers?.length > 0 && <p className="flex items-center gap-2"><Users className="w-4 h-4 text-gray-400" />{e.batch.teachers.map((t) => t.name).join(", ")}</p>}
              {(e.batch?.mode || e.batch?.venue) && <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-gray-400" />{e.batch.mode}{e.batch.venue ? ` · ${e.batch.venue}` : ""}</p>}
            </div>
            <div className="mt-3">
              <div className="flex justify-between text-xs text-gray-500"><span>Attendance</span><span>{e.attendance.present}/{e.attendance.total} · {e.attendance.percentage}%</span></div>
              <div className="h-1.5 bg-gray-100 rounded-full mt-1"><div className={`h-full rounded-full ${e.attendance.percentage < 75 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${e.attendance.percentage}%` }} /></div>
            </div>
          </Card>
        ))}
      </div>
      <EnrollRequests />
      {d.recentResults.length > 0 && (
        <Card title="Latest results">
          <ul className="divide-y divide-gray-50">{d.recentResults.map((r) => <li key={r._id} className="flex justify-between py-2 text-sm"><span>{r.exam?.examName}</span><span><b>{r.totalObtained}/{r.totalFullMarks}</b> · GPA {Number(r.gpa || 0).toFixed(2)} <StatusBadge status={r.status} /></span></li>)}</ul>
        </Card>
      )}
      <ChangePassword />
    </div>
  );
}

const REQUEST_STEP = {
  New: ["blue", "Waiting for approval"],
  Approved: ["indigo", "Approved, we will call you"],
  Contacted: ["amber", "We called you"],
  Admitted: ["green", "Enrolled"],
  Rejected: ["red", "Not accepted"],
};

// The student's own enrollment requests from the website's Enroll form.
function EnrollRequests() {
  const { data } = usePortal("/student-portal/enroll-requests");
  return (
    <Card title="Enrollment requests" actions={<Link to="/courses" className="text-sm font-semibold text-indigo-600">Enroll in a course</Link>}>
      {!data?.length ? <p className="text-sm text-gray-500">Want another course? Open Courses and press Enroll. The admin approves the request and calls you.</p> : (
        <ul className="divide-y divide-gray-50">{data.map((r) => (
          <li key={r._id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span><b>{r.course?.name || "Course"}</b>{r.batch ? ` · ${r.batch.name}` : ""} <span className="text-xs text-gray-400">· {fmtDate(r.createdAt)}</span></span>
            <Badge color={(REQUEST_STEP[r.status] || [])[0] || "gray"}>{(REQUEST_STEP[r.status] || [])[1] || r.status}</Badge>
          </li>
        ))}</ul>
      )}
    </Card>
  );
}

function Fees() {
  const { data, loading, error } = usePortal("/student-portal/payments");
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  return (
    <div className="space-y-5">
      <MobilePay enrollments={data.enrollments} />
      {data.enrollments.map((e) => (
        <Card key={`${e.courseName}${e.batchName}`} padded={false} title={`${e.courseName} · ${e.batchName}`} actions={<span className="text-sm">Due: <b className={e.totalDue ? "text-red-600" : "text-emerald-600"}>{money(e.totalDue)}</b></span>}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-xs text-gray-500 uppercase text-left"><th className="px-4 py-2">Fee</th><th className="px-4 py-2 text-right">Amount</th><th className="px-4 py-2 text-right">Paid</th><th className="px-4 py-2 text-right">Due</th><th className="px-4 py-2">Status</th></tr></thead>
              <tbody>
                {e.fees.flatMap((f) => (f.months || [f]).map((i) => (
                  <tr key={`${f.feeCategory}${i.label}`} className="border-t border-gray-50">
                    <td className="px-4 py-2">{f.feeName}{i.applicableType === "Month" ? ` · ${i.label}` : ""}</td>
                    <td className="px-4 py-2 text-right">{money(i.amount)}</td>
                    <td className="px-4 py-2 text-right">{i.paidAmount ? money(i.paidAmount) : "—"}</td>
                    <td className="px-4 py-2 text-right font-semibold">{i.dueAmount ? money(i.dueAmount) : "—"}</td>
                    <td className="px-4 py-2"><StatusBadge status={i.status} /></td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        </Card>
      ))}
      <Card padded={false} title="My receipts">
        <Table rows={data.payments} empty={<p className="p-5 text-sm text-gray-500">No payments yet.</p>} columns={[
          { key: "receiptNo", label: "Receipt", render: (p) => <span className="font-mono text-xs">{p.receiptNo}</span> },
          { key: "receiveDate", label: "Date", render: (p) => fmtDate(p.receiveDate) },
          { key: "paymentMethod", label: "Method" },
          { key: "paidAmount", label: "Paid", className: "text-right", render: (p) => <b>{money(p.paidAmount)}</b> },
          { key: "a", label: "", className: "text-right", render: (p) => <Link to={`/payment/receipt/${p._id}`} className="inline-flex items-center gap-1 text-indigo-600 text-sm font-semibold"><Receipt className="w-4 h-4" />View</Link> },
        ]} />
      </Card>
    </div>
  );
}

function Routine() {
  const { data, loading, error } = usePortal("/student-portal/routine");
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  if (!data.batches.length) return <Card><Empty icon={Clock} title="No classes yet" text="Your weekly classes will show here when you join a batch." /></Card>;
  return (
    <div className="space-y-5">
      <Card title="This week" actions={<PrintRoutine batches={data.batches} holidays={data.holidays} />}><WeekRoutine batches={data.batches} holidays={data.holidays} /></Card>
      <Card title="Holidays"><HolidayList holidays={data.holidays} batches={data.batches} /></Card>
    </div>
  );
}

function Attendance() {
  const { data, loading, error } = usePortal("/student-portal/attendance");
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  const s = data.summary;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">{[["Classes", s.total], ["Present", s.present], ["Late", s.late], ["Absent", s.absent], ["Attendance", `${s.percentage}%`]].map(([l, v]) => <Card key={l}><p className="text-xs text-gray-500">{l}</p><p className="text-xl font-bold">{v}</p></Card>)}</div>
      <Card padded={false}>
        <Table rows={data.records} empty={<Empty title="No attendance yet" />} columns={[
          { key: "date", label: "Date", render: (r) => fmtDate(r.date) },
          { key: "course", label: "Course", render: (r) => `${r.course?.name || ""} · ${r.batch?.name || ""}` },
          { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
        ]} />
      </Card>
    </div>
  );
}

function Results() {
  const { data, loading, error } = usePortal("/student-portal/results");
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  if (!data.results.length) return <Card><Empty icon={BarChart3} title="No published results yet" /></Card>;
  return (
    <div className="space-y-4">
      {data.results.map((r) => (
        <Card key={r._id} title={<span>{r.exam?.examName} <span className="text-gray-400 font-normal">· {r.exam?.course?.name}</span></span>} actions={<StatusBadge status={r.status} />}>
          <table className="w-full text-sm">
            <tbody>{(r.entries || []).map((e) => <tr key={String(e.subject)} className="border-t border-gray-50"><td className="py-1.5">{e.subjectName}</td><td className="py-1.5 text-right">{e.status === "Absent" ? "Absent" : `${e.obtainedMarks}/${e.fullMarks}`}</td><td className="py-1.5 text-right w-16">{e.grade}</td></tr>)}</tbody>
            <tfoot><tr className="font-bold border-t border-gray-200"><td className="py-2">Total</td><td className="py-2 text-right">{r.totalObtained}/{r.totalFullMarks} ({r.percentage}%)</td><td className="py-2 text-right">{Number(r.gpa || 0).toFixed(2)}</td></tr></tfoot>
          </table>
        </Card>
      ))}
    </div>
  );
}

function Diary() {
  const { data, loading, error } = usePortal("/student-portal/diary");
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  if (!data.reports.length) return <Card><Empty icon={BookOpen} title="No class log yet" /></Card>;
  return (
    <div className="space-y-4">
      {data.reports.map((r) => (
        <Card key={r._id} title={<span>{fmtDate(r.date)} <span className="text-gray-400 font-normal">· {r.course?.name} · {r.batch?.name}</span></span>}>
          <div className="space-y-3">{r.entries.map((e) => (
            <div key={e._id}><Badge color="indigo">{e.subject}</Badge> <span className="text-xs text-gray-500">{e.teacherId?.name}</span>
              {e.classWork && <p className="text-sm mt-1 whitespace-pre-line">{e.classWork}</p>}
              {e.homeWork && <p className="text-sm text-emerald-800 mt-1 whitespace-pre-line"><b>Homework:</b> {e.homeWork}</p>}
            </div>
          ))}</div>
        </Card>
      ))}
    </div>
  );
}

function Homework() {
  const { data, loading, error } = usePortal("/student-portal/diary");
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  return <StudentHomework reports={data.reports} />;
}

function Videos() {
  const { data, loading, error } = usePortal("/student-portal/videos");
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  if (!data.courses.length) return <Card><Empty icon={Video} title="No videos yet" text="Course videos will appear here when the institute adds them." /></Card>;
  return <VideoLibrary courses={data.courses} />;
}

// The student's lesson quizzes and points. How points turn into exam marks is
// not shown to students (user's rule).
function Quizzes() {
  const { data, loading, error } = usePortal("/student-portal/quiz-points");
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  if (!data.courses.length) return <Card><Empty icon={ClipboardCheck} title="এখনো কোনো কুইজ নেই" text="আপনার কোর্সের ভিডিওতে কুইজ যোগ হলে এখানে দেখা যাবে।" /></Card>;
  return (
    <div className="space-y-5">
      {data.courses.map((c) => {
        return (
          <Card key={c._id}>
            <p className="text-xs text-indigo-600 font-semibold">{c.name}{c.nameBn ? ` · ${c.nameBn}` : ""}</p>
            <p className="mt-1 text-sm text-gray-600">কুইজ পয়েন্ট</p>
            <p className="text-3xl font-bold text-gray-900">{bnNum(c.points)}</p>
            <p className="mt-1.5 text-xs text-gray-500">{bnNum(c.quizzes.length)}টির মধ্যে {bnNum(c.taken)}টি কুইজ দেওয়া হয়েছে</p>
            <ul className="mt-4 divide-y divide-gray-100 border-t border-gray-100">
              {c.quizzes.map((q, i) => (
                <li key={q._id} className="py-3 flex items-center gap-3">
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${q.score !== null && !q.cancelled ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-400"}`}>{q.score !== null && !q.cancelled ? <CheckCircle2 className="w-5 h-5" /> : <ClipboardCheck className="w-5 h-5" />}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] text-gray-400">পাঠ {bnNum(i + 1)}{q.videoTitle ? ` · ${q.videoTitle}` : ""}</p>
                    <p className="text-sm font-semibold text-gray-900 leading-snug">{q.titleBn || bn(q.title)}</p>
                    {q.closesAt && q.score === null && <p className="text-xs text-gray-500 mt-0.5">সময়: {bnWindow(q)}</p>}
                  </div>
                  {q.cancelled ? (
                    <span className="text-sm font-bold text-red-700 whitespace-nowrap">বাতিল হয়েছে</span>
                  ) : q.score === null && phaseOf(q) !== "open" ? (
                    <span className="text-xs font-semibold text-gray-500 whitespace-nowrap">{phaseOf(q) === "soon" ? "এখনো শুরু হয়নি" : "সময় শেষ"}</span>
                  ) : q.score !== null ? (
                    <span className="text-sm font-bold text-emerald-700 whitespace-nowrap">{bnNum(q.score)} / {bnNum(q.totalMarks)} পয়েন্ট</span>
                  ) : (
                    <Link to={`/courses/${c._id}/videos${q.video ? `?video=${q.video}` : ""}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 whitespace-nowrap"><PlayCircle className="w-4 h-4" />কুইজ দিন</Link>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}

function Report() {
  const { data, loading, error } = usePortal("/progress-report/me");
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  return <ProgressReport data={data} />;
}

export default function StudentPortal() {
  const navigate = useNavigate();
  const hasSession = Boolean(localStorage.getItem("studentToken") && localStorage.getItem("student"));
  const [tab, setTab] = useState(() => (new URLSearchParams(window.location.search).get("tab") === "videos" ? "videos" : new URLSearchParams(window.location.search).get("tab") === "quizzes" ? "quizzes" : "home"));
  const dash = usePortal("/student-portal/dashboard", hasSession);
  useEffect(() => { if (!hasSession) navigate("/student-login"); }, [hasSession, navigate]);
  const logout = () => { localStorage.removeItem("studentToken"); localStorage.removeItem("student"); window.location.href = "/"; };
  if (!hasSession) return <Spinner />;
  const s = dash.data?.student;

  return (
    <div className="min-h-screen app-canvas">
      <header className="relative overflow-hidden bg-gradient-to-br from-indigo-800 via-indigo-700 to-purple-900 text-white">
        <span className="pointer-events-none absolute inset-0 opacity-[0.08] dots-gold" aria-hidden="true" />
        <span className="pointer-events-none absolute -top-24 -right-16 w-80 h-80 rounded-full bg-amber-300/15 blur-3xl" aria-hidden="true" />
        <span className="pointer-events-none absolute -bottom-28 -left-20 w-80 h-80 rounded-full bg-indigo-400/25 blur-3xl" aria-hidden="true" />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" aria-hidden="true" />
        <div className="relative max-w-6xl mx-auto px-4 py-5 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3"><img src="/AlBayanLogo.png" alt="" className="w-10 h-10 bg-white rounded-xl p-1 shadow-lg shadow-black/20" /><div><p className="font-bold leading-tight">Al Bayan Institute</p><p className="text-xs text-white/80">Student portal</p></div></Link>
          <div className="flex items-center gap-2">
            <NotificationBell onOpen={(t) => { if (t) setTab(t); }} />
            <button onClick={logout} className="inline-flex items-center gap-2 whitespace-nowrap px-3 py-2 rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur hover:bg-white/20 text-sm font-semibold transition"><LogOut className="w-4 h-4" />Log out</button>
          </div>
        </div>
        {s && (
          <div className="relative max-w-6xl mx-auto px-4 pb-7 flex items-center gap-4">
            {s.photo ? <img src={fileUrl(s.photo)} alt="" className="w-16 h-16 rounded-2xl object-cover ring-4 ring-white/25 shadow-xl shadow-black/20" /> : <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-white/25 to-white/10 ring-1 ring-white/30 shadow-xl shadow-black/20 flex items-center justify-center text-2xl font-bold">{s.name?.[0]}</div>}
            <div><p className="text-sm text-amber-200/90">Assalamu alaikum</p><h1 className="text-2xl font-bold">{s.name}</h1><p className="text-sm text-white/80 flex items-center gap-2"><span className="font-mono">{s.studentId}</span><Phone className="w-3 h-3" />{s.mobile}</p></div>
          </div>
        )}
      </header>
      <main className="max-w-6xl mx-auto px-4 py-6">
        <div className="mb-5 overflow-x-auto"><Tabs value={tab} onChange={setTab} tabs={[
          { value: "home", label: "Home" }, { value: "routine", label: "Class routine" }, { value: "fees", label: "Fees" }, { value: "attendance", label: "Attendance" }, { value: "results", label: "Results" }, { value: "diary", label: "Class diary" }, { value: "homework", label: "Homework" }, { value: "videos", label: "Videos" }, { value: "quizzes", label: "কুইজ" }, { value: "report", label: "Progress report" },
        ]} /></div>
        {tab === "home" && (dash.loading ? <Spinner /> : dash.error ? <ErrorBox error={dash.error} /> : <Home d={dash.data} onOpen={setTab} />)}
        {tab === "routine" && <Routine />}
        {tab === "fees" && <Fees />}
        {tab === "attendance" && <Attendance />}
        {tab === "results" && <Results />}
        {tab === "diary" && <Diary />}
        {tab === "homework" && <Homework />}
        {tab === "videos" && <Videos />}
        {tab === "quizzes" && <Quizzes />}
        {tab === "report" && <Report />}
      </main>
    </div>
  );
}
