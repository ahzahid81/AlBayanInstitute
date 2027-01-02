import { Link, useNavigate } from "react-router-dom";
import { LayoutDashboard, Users, Layers, Library, Wallet, TrendingUp, TrendingDown, AlertCircle, Inbox, Package, CheckSquare, BookOpen, UserPlus, Receipt, Clock, Trophy, ClipboardPen } from "lucide-react";
import { PageHeader, Card, Button, StatCard, Spinner, ErrorBox, Badge, Empty, useFetch, money, fmtDate, fmtTime, currentUser } from "../components/ui";

function BatchToday({ b }) {
  const a = b.attendance || {};
  return (
    <div className="rounded-2xl border border-gray-200/70 bg-white p-4 shadow-sm shadow-gray-900/[0.03] transition duration-200 hover:shadow-md hover:-translate-y-0.5 hover:border-indigo-100">
      <div className="flex justify-between gap-2">
        <div className="min-w-0"><p className="text-xs text-indigo-600 font-semibold truncate">{b.course}</p><Link to={`/academics/batches/${b._id}`} className="font-bold text-gray-900 truncate block">{b.name}</Link></div>
        {b.classToday ? <Badge color="indigo">Class today</Badge> : b.holiday ? <Badge color="amber">Holiday</Badge> : <Badge>No class</Badge>}
      </div>
      <p className="text-xs text-gray-500 mt-1 flex items-center gap-1"><Clock className="w-3 h-3" />{b.days?.join(", ") || "Every day"}{b.startTime ? ` · ${fmtTime(b.startTime)}` : ""} · {b.enrolled} students</p>
      <div className="flex flex-wrap gap-2 mt-3">
        <Link to={`/attendance/daily?batch=${b._id}`}>{a.marked ? <Badge color="green">Attendance {a.present + a.late}/{b.enrolled}</Badge> : b.classToday ? <Badge color="red">Attendance not taken</Badge> : <Badge>Attendance</Badge>}</Link>
        <Link to={`/class-log?batch=${b._id}`}>{b.classLogEntries ? <Badge color="green">Class log ✓</Badge> : b.classToday ? <Badge color="amber">Class log missing</Badge> : <Badge>Class log</Badge>}</Link>
      </div>
    </div>
  );
}

export default function DashboardHome() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch("/dashboard/summary");
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const greet = `Assalamu alaikum, ${data.name?.split(" ")[0] || ""}`;

  if (data.role === "teacher") {
    return (
      <div className="max-w-6xl mx-auto">
        <PageHeader icon={LayoutDashboard} title={greet} subtitle="Your batches today." />
        <div className="grid sm:grid-cols-3 gap-4 mb-6">
          <StatCard label="My students" value={data.totalStudents} icon={Users} />
          <StatCard label="Attendance to take" value={data.pendingAttendance} icon={CheckSquare} tone={data.pendingAttendance ? "red" : "green"} onClick={() => navigate("/attendance/daily")} />
          <StatCard label="Class logs to write" value={data.pendingClassLog} icon={BookOpen} tone={data.pendingClassLog ? "amber" : "green"} onClick={() => navigate("/class-log")} />
        </div>
        {!data.batches.length ? <Card><Empty icon={Layers} title="No running batches" text="Ask an admin to add you to a batch." /></Card> : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{data.batches.map((b) => <BatchToday key={b._id} b={b} />)}</div>
        )}
      </div>
    );
  }

  const c = data.counts;
  const fm = data.finance.month;
  const maxCourse = Math.max(1, ...data.studentsPerCourse.map((x) => x.students));
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <PageHeader icon={LayoutDashboard} title={greet} subtitle={new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        actions={<>
          <Button variant="secondary" icon={ClipboardPen} onClick={() => navigate("/daily-summary")}>Daily summary</Button>
          <Button variant="secondary" icon={UserPlus} onClick={() => navigate("/students/admission")}>Admission</Button>
          <Button icon={Wallet} onClick={() => navigate("/finance/collect")}>Collect fee</Button>
        </>} />

      {(c.newApplications > 0 || c.openOrders > 0) && (
        <div className="grid sm:grid-cols-2 gap-3">
          {c.newApplications > 0 && <Link to="/academics/admissions" className="flex items-center gap-3 rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 to-white px-4 py-3 transition hover:shadow-md hover:-translate-y-0.5"><Inbox className="w-5 h-5 text-blue-600" /><span className="text-sm"><b>{c.newApplications}</b> new enrollment request{c.newApplications > 1 ? "s" : ""} from the website, waiting for approval</span></Link>}
          {c.openOrders > 0 && <Link to="/orders" className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-white px-4 py-3 transition hover:shadow-md hover:-translate-y-0.5"><Package className="w-5 h-5 text-amber-600" /><span className="text-sm"><b>{c.openOrders}</b> book order{c.openOrders > 1 ? "s" : ""} to process</span></Link>}
        </div>
      )}

      {currentUser().role === "admin" && (
        <Link to="/admin/quiz-points" className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-white px-4 py-3 transition hover:shadow-md hover:-translate-y-0.5"><Trophy className="w-5 h-5 text-emerald-600" /><span className="text-sm"><b>Quiz points</b>: see every student's lesson quiz points and the exam marks they earn</span></Link>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Active students" value={c.activeStudents} icon={Users} sub={`${c.newEnrollmentsThisMonth} new enrollments this month`} onClick={() => navigate("/students")} />
        <StatCard label="Running batches" value={c.runningBatches} icon={Layers} tone="purple" sub={`${c.upcomingBatches} upcoming`} onClick={() => navigate("/academics/batches")} />
        <StatCard label="Courses" value={c.activeCourses} icon={Library} tone="blue" sub={`${c.teachers} staff`} onClick={() => navigate("/academics/courses")} />
        <StatCard label="Collected today" value={money(data.finance.today.collected)} icon={Receipt} tone="green" sub={`${data.finance.today.receipts} receipts`} onClick={() => navigate("/finance/payments")} />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Income this month" value={money(fm.income)} icon={TrendingUp} tone="green" sub={`Fees ${money(fm.feeIncome)} · other ${money(fm.otherIncome)}`} onClick={() => navigate("/finance/statement")} />
        <StatCard label="Expenses this month" value={money(fm.expense)} icon={TrendingDown} tone="red" onClick={() => navigate("/finance/statement")} />
        <StatCard label="Net this month" value={money(fm.net)} icon={Wallet} tone={fm.net < 0 ? "red" : "indigo"} onClick={() => navigate("/finance/reports")} />
        <StatCard label="Fees outstanding" value={money(data.finance.outstanding)} icon={AlertCircle} tone="amber" sub={`${data.finance.owing} students owe`} onClick={() => navigate("/finance/reports?tab=dues")} />
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <h2 className="font-semibold text-gray-900 mb-3">Running batches today</h2>
          {!data.batches.length ? <Card><Empty icon={Layers} title="No running batches" action={<Button onClick={() => navigate("/academics/batches/new")}>Open a batch</Button>} /></Card> : (
            <div className="grid md:grid-cols-2 gap-4">{data.batches.map((b) => <BatchToday key={b._id} b={b} />)}</div>
          )}
        </div>
        <div className="space-y-5">
          <Card title="Students per course" padded={false}>
            {!data.studentsPerCourse.length ? <p className="p-5 text-sm text-gray-500">No students yet.</p> : (
              <ul className="p-5 space-y-3">
                {data.studentsPerCourse.map((x) => (
                  <li key={x.course}>
                    <div className="flex justify-between text-sm"><span className="truncate">{x.name}</span><b>{x.students}</b></div>
                    <div className="h-1.5 bg-gray-100 rounded-full mt-1"><div className="h-full bar-brand rounded-full" style={{ width: `${(x.students / maxCourse) * 100}%` }} /></div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Latest receipts" padded={false} actions={<Link to="/finance/payments" className="text-xs text-indigo-600 font-semibold">All</Link>}>
            {!data.recentPayments.length ? <p className="p-5 text-sm text-gray-500">No payments yet.</p> : (
              <ul className="divide-y divide-gray-50">
                {data.recentPayments.map((p) => (
                  <li key={p._id}><Link to={`/payment/receipt/${p._id}`} className="flex justify-between gap-3 px-5 py-2.5 hover:bg-gray-50">
                    <div className="min-w-0"><p className="text-sm font-semibold truncate">{p.studentName}</p><p className="text-xs text-gray-400 truncate">{fmtDate(p.receiveDate)} · {p.courseSummary}</p></div>
                    <b className="text-sm text-emerald-700 whitespace-nowrap">{money(p.paidAmount)}</b>
                  </Link></li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
