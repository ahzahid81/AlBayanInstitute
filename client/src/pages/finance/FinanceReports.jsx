import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BarChart3, Download, Printer, Phone, MessageCircle } from "lucide-react";
import api from "../../services/api";
import { payableItems, reminderText, whatsappTo } from "../../lib/feeReminder";
import { PageHeader, Card, Badge, fmtDate, Button, Input, Select, Spinner, ErrorBox, Tabs, Table, StatCard, useFetch, useCoursesAndBatches, CourseBatchFilter, money, MONTHS } from "../../components/ui";

const yearStart = () => `${new Date().getFullYear()}-01-01`;
const monthLabel = (m) => { const [y, mm] = m.split("-"); return `${MONTHS[Number(mm) - 1]} ${y}`; };
const csv = (name, rows) => {
  const text = rows.map((r) => r.map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv" }));
  a.download = name;
  a.click();
};

function Summary() {
  const [f, setF] = useState({ from: yearStart(), to: "", course: "" });
  const { courses } = useCoursesAndBatches();
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
  const { data, loading, error } = useFetch(`/statement/reports/summary?${qs}`);
  const t = data?.totals || {};

  return (
    <>
      <Card className="mb-5 print:hidden">
        <div className="grid sm:grid-cols-4 gap-3">
          <Input type="date" value={f.from} onChange={(e) => setF((x) => ({ ...x, from: e.target.value }))} />
          <Input type="date" value={f.to} onChange={(e) => setF((x) => ({ ...x, to: e.target.value }))} />
          <Select value={f.course} onChange={(e) => setF((x) => ({ ...x, course: e.target.value }))} placeholder="Whole institute" options={courses.map((c) => ({ value: c._id, label: c.name }))} />
          <Button variant="secondary" icon={Printer} onClick={() => window.print()}>Print</Button>
        </div>
      </Card>
      {loading ? <Spinner /> : error ? <ErrorBox error={error} /> : (
        <div className="space-y-5">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Fee income" value={money(t.feeIncome)} tone="green" />
            <StatCard label="Other income" value={money(t.otherIncome)} tone="blue" />
            <StatCard label="Expenses" value={money(t.expense)} tone="red" />
            <StatCard label="Net" value={money(t.net)} tone={t.net < 0 ? "red" : "indigo"} />
          </div>
          <Card padded={false} title="Month by month" actions={<Button size="sm" variant="ghost" icon={Download} onClick={() => csv("finance-monthly.csv", [["Month", "Fees", "Other income", "Expense", "Net"], ...data.monthly.map((m) => [m.month, m.feeIncome, m.otherIncome, m.expense, m.net])])}>CSV</Button>}>
            <Table rows={data.monthly} rowKey="month" columns={[
              { key: "month", label: "Month", render: (m) => <b>{monthLabel(m.month)}</b> },
              { key: "feeIncome", label: "Fees", className: "text-right", render: (m) => money(m.feeIncome) },
              { key: "otherIncome", label: "Other income", className: "text-right", render: (m) => money(m.otherIncome) },
              { key: "expense", label: "Expense", className: "text-right text-red-600", render: (m) => money(m.expense) },
              { key: "net", label: "Net", className: "text-right", render: (m) => <b className={m.net < 0 ? "text-red-600" : "text-emerald-700"}>{money(m.net)}</b> },
            ]} />
          </Card>
          {!f.course && (
            <Card padded={false} title="Course-wise breakdown" actions={<span className="text-xs text-gray-500">Shared costs not tagged to a course stay under “Not tagged / shared”.</span>}>
              <Table rows={data.byCourse} rowKey="name" columns={[
                { key: "name", label: "Course", render: (c) => <b>{c.name}</b> },
                { key: "feeIncome", label: "Fees", className: "text-right", render: (c) => money(c.feeIncome) },
                { key: "otherIncome", label: "Other income", className: "text-right", render: (c) => money(c.otherIncome) },
                { key: "expense", label: "Direct expense", className: "text-right text-red-600", render: (c) => money(c.expense) },
                { key: "net", label: "Net", className: "text-right", render: (c) => <b>{money(c.net)}</b> },
              ]} />
            </Card>
          )}
          <div className="grid lg:grid-cols-3 gap-5">
            {[["Fees by type", data.feeIncomeByFee, "text-emerald-700"], ["Other income by category", data.otherIncomeByCategory, "text-blue-700"], ["Expenses by category", data.expenseByCategory, "text-red-600"]].map(([title, list, cls]) => (
              <Card key={title} title={title} padded={false}>
                {!list.length ? <p className="p-5 text-sm text-gray-500">Nothing in this period.</p> : (
                  <ul className="divide-y divide-gray-50">{list.map((x) => <li key={x.name} className="flex justify-between px-5 py-2.5 text-sm"><span>{x.name}</span><b className={cls}>{money(x.amount)}</b></li>)}</ul>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

const courseText = (s) => s.courses.map((c) => `${c.courseName} · ${c.batchName}`).join(", ");

// Opens WhatsApp with the reminder already written; staff press Send there.
function Remind({ s, accounts, onOpened }) {
  const items = payableItems(s);
  if (!items.length) return <Link to="/finance/online"><Badge color="amber">Paid online, check it</Badge></Link>;
  const text = reminderText(s, accounts);
  const own = whatsappTo(s.mobile, text);
  const guardian = whatsappTo(s.guardianMobile, text);
  const link = { target: "_blank", rel: "noreferrer", onClick: () => onOpened(s) };
  return (
    <div className="flex flex-col items-start gap-1">
      {own || guardian ? (
        <a href={own || guardian} {...link} className="inline-flex items-center gap-1.5 rounded-xl bg-[#128C7E] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shadow-sm transition hover:bg-[#0F766B]">
          <MessageCircle className="w-3.5 h-3.5" />{own ? "Send reminder" : "Remind guardian"}
        </a>
      ) : <span className="text-xs text-gray-500">No WhatsApp number</span>}
      {own && guardian && guardian !== own && <a href={guardian} {...link} className="text-xs font-semibold text-[#0F766B] underline whitespace-nowrap">To guardian instead</a>}
      {s.feeRemindedAt && <span className="text-xs text-gray-500 whitespace-nowrap">Last opened {fmtDate(s.feeRemindedAt)}</span>}
      {items.length < s.items.length && <Link to="/finance/online"><Badge color="amber">Part paid online, check it</Badge></Link>}
    </div>
  );
}

function Dues() {
  const [params] = useSearchParams();
  const [f, setF] = useState({ course: "", batch: params.get("batch") || "" });
  const { courses, batches } = useCoursesAndBatches();
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
  const { data, loading, error, setData } = useFetch(`/statement/reports/dues?${qs}`);
  const t = data?.totals || {};
  const reminded = (s) => {
    api.post(`/statement/reports/dues/${s.student}/reminded`)
      .then((r) => setData((d) => ({ ...d, students: d.students.map((x) => (x.student === s.student ? { ...x, feeRemindedAt: r.data.feeRemindedAt } : x)) })))
      .catch(() => { /* only the "last opened" date is missed; WhatsApp has opened */ });
  };

  return (
    <>
      <Card className="mb-5 print:hidden">
        <div className="grid lg:grid-cols-3 gap-3">
          <div className="lg:col-span-2"><CourseBatchFilter course={f.course} batch={f.batch} courses={courses} batches={batches} onChange={setF} /></div>
          <Button variant="secondary" icon={Printer} onClick={() => window.print()}>Print</Button>
        </div>
      </Card>
      {loading ? <Spinner /> : error ? <ErrorBox error={error} /> : (
        <div className="space-y-5">
          <div className="grid sm:grid-cols-3 gap-4">
            <StatCard label="Outstanding now" value={money(t.outstanding)} tone="red" sub="Fees whose month has started" />
            <StatCard label="Students owing" value={t.owing} tone="amber" />
            <StatCard label="Coming months" value={money(t.upcoming)} tone="blue" sub="Not due yet" />
          </div>
          <Card padded={false} title="By batch">
            <Table rows={data.batches} rowKey="batch" columns={[
              { key: "courseName", label: "Course" },
              { key: "batchName", label: "Batch", render: (b) => <Link className="text-indigo-600 font-semibold" to={`/academics/batches/${b.batch}`}>{b.batchName}</Link> },
              { key: "students", label: "Students", className: "text-right" },
              { key: "owing", label: "Owing", className: "text-right" },
              { key: "outstanding", label: "Outstanding", className: "text-right", render: (b) => <b className="text-red-600">{money(b.outstanding)}</b> },
              { key: "upcoming", label: "Coming", className: "text-right text-gray-500", render: (b) => money(b.upcoming) },
            ]} />
          </Card>
          <Card padded={false} title="Students who owe" actions={<Button size="sm" variant="ghost" icon={Download} onClick={() => csv("dues.csv", [["Student ID", "Name", "Mobile", "Course and batch", "Outstanding"], ...data.students.map((s) => [s.studentId, s.name, s.mobile, courseText(s), s.outstanding])])}>CSV</Button>}>
            <Table rows={data.students} rowKey="studentId" columns={[
              { key: "name", label: "Student", render: (s) => <Link to={`/students/${s.student}`}><b>{s.name}</b> <span className="text-xs text-gray-400 font-mono">{s.studentId}</span></Link> },
              { key: "mobile", label: "Mobile", render: (s) => (
                <>
                  <a href={`tel:${s.mobile}`} className="inline-flex items-center gap-1 text-gray-700"><Phone className="w-3 h-3" />{s.mobile}</a>
                  {/* On a phone the WhatsApp column would be off the screen. */}
                  <div className="mt-1.5 lg:hidden print:hidden"><Remind s={s} accounts={data.accounts} onOpened={reminded} /></div>
                </>
              ) },
              { key: "course", label: "Course · batch", render: (s) => s.courses.map((c) => <div key={`${c.courseName}${c.batchName}`}>{c.courseName} · {c.batchName}</div>) },
              { key: "outstanding", label: "Outstanding", className: "text-right", render: (s) => <b className="text-red-600">{money(s.outstanding)}</b> },
              { key: "remind", label: "WhatsApp", className: "hidden lg:table-cell print:hidden", render: (s) => <Remind s={s} accounts={data.accounts} onOpened={reminded} /> },
              { key: "a", label: "", className: "text-right print:hidden", render: (s) => <Link to={`/finance/collect?student=${s.student}`}><Button size="sm" variant="soft">Collect</Button></Link> },
            ]} />
          </Card>
        </div>
      )}
    </>
  );
}

export default function FinanceReports() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "summary";
  return (
    <div className="max-w-7xl mx-auto">
      <PageHeader icon={BarChart3} title="Finance Reports" subtitle="Institute-wide income and expenses, with course-wise breakdown and fee dues." />
      <div className="mb-5"><Tabs value={tab} onChange={(v) => setParams({ tab: v })} tabs={[{ value: "summary", label: "Income and expense" }, { value: "dues", label: "Fee dues" }]} /></div>
      {tab === "summary" ? <Summary /> : <Dues />}
    </div>
  );
}
