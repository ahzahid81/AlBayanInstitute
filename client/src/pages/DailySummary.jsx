import { useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardPen, ChevronLeft, ChevronRight, RefreshCw, Receipt, CheckSquare, Inbox, Package, AlertCircle } from "lucide-react";
import { PageHeader, Card, Button, Input, StatCard, StatusBadge, Spinner, ErrorBox, Badge, useFetch, money, fmtTime, todayStr } from "../components/ui";
import { bdDateLong } from "../utils/bdTime";

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const moveDay = (date, by) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + by); return d.toISOString().slice(0, 10); };
const goTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

const More = ({ to, children }) => <Link to={to} className="text-xs text-indigo-600 font-semibold whitespace-nowrap">{children}</Link>;
const None = ({ children }) => <p className="p-5 text-sm text-gray-500">{children}</p>;

// A list row that stays readable on a phone: text on the left, value on the right.
function Row({ to, title, sub, children }) {
  const body = <><div className="min-w-0"><p className="text-sm font-semibold text-gray-900 truncate">{title}</p><p className="text-xs text-gray-500 truncate">{sub}</p></div><div className="flex items-center gap-2 flex-shrink-0">{children}</div></>;
  const cls = "flex items-center justify-between gap-3 px-5 py-3";
  return <li>{to ? <Link to={to} className={`${cls} hover:bg-gray-50`}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
}

function BatchRow({ b, date }) {
  return (
    <li className="px-5 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">{b.name}</p>
          <p className="text-xs text-gray-500 truncate">{[b.course, fmtTime(b.startTime)].filter(Boolean).join(" · ")}</p>
        </div>
        <Link to={`/attendance/daily?batch=${b._id}&date=${date}`} className="flex-shrink-0">
          {b.state === "taken" ? <Badge color="green">{b.present + b.late} of {b.present + b.late + b.absent + b.leave} came</Badge>
            : b.state === "later" ? <Badge>Class is later today</Badge> : b.state === "holiday" ? <Badge color="amber">Holiday</Badge> : <Badge color="red">Not taken</Badge>}
        </Link>
      </div>
      {b.absentees.length > 0 && (
        <p className="text-xs text-gray-600 mt-1.5"><span className="font-semibold text-red-700">Absent: </span>
          {b.absentees.map((s, i) => <span key={s._id}>{i > 0 && ", "}<Link to={`/students/${s._id}`} className="hover:underline">{s.name}</Link></span>)}
        </p>
      )}
    </li>
  );
}

export default function DailySummary() {
  const today = todayStr();
  const [date, setDate] = useState(today);
  const { data, loading, error, reload } = useFetch(`/dashboard/daily?date=${date}`);
  const pick = (d) => { if (d) setDate(d > today ? today : d); };
  const isToday = date === today;

  return (
    <div className="max-w-6xl mx-auto">
      <PageHeader icon={ClipboardPen} title={isToday ? "Today at the office" : "The office that day"} subtitle={bdDateLong(`${date}T00:00:00+06:00`, { weekday: true })}
        actions={<>
          <Button variant="secondary" icon={ChevronLeft} aria-label="Day before" onClick={() => pick(moveDay(date, -1))} />
          <Input type="date" aria-label="Choose a day" className="!w-40" value={date} max={today} onChange={(e) => pick(e.target.value)} />
          <Button variant="secondary" icon={ChevronRight} aria-label="Next day" disabled={isToday} onClick={() => pick(moveDay(date, 1))} />
          {isToday ? <Button variant="secondary" icon={RefreshCw} onClick={reload}>Refresh</Button> : <Button variant="secondary" onClick={() => setDate(today)}>Today</Button>}
        </>} />
      {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : data && <Day data={data} />}
    </div>
  );
}

function Day({ data }) {
  const { date, fees, attendance: a, requests: r, orders: o } = data;
  const came = a.present + a.late;
  const marked = came + a.absent + a.leave;
  const waiting = [
    fees.waiting > 0 && { to: "/finance/online", text: `${plural(fees.waiting, "online payment")} to check` },
    r.waiting > 0 && { to: "/academics/admissions", text: `${plural(r.waiting, "new enrollment request")} to approve` },
    r.signupsWaiting > 0 && { to: "/students/signups", text: `${plural(r.signupsWaiting, "student sign-up")} to approve` },
    o.toProcess > 0 && { to: "/orders", text: `${plural(o.toProcess, "book order")} to process` },
  ].filter(Boolean);
  const newCount = r.list.length + (r.signups || 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Fees collected" value={money(fees.collected)} icon={Receipt} tone="green" sub={plural(fees.receipts.length, "receipt")} onClick={() => goTo("day-fees")} />
        <StatCard label="Attendance" value={marked ? `${came} of ${marked}` : "—"} icon={CheckSquare} tone={a.missing ? "red" : "indigo"}
          sub={a.missing ? `Not taken in ${plural(a.missing, "batch", "batches")}` : marked ? `${a.absent} absent · ${a.leave} on leave` : "Nothing marked"} onClick={() => goTo("day-attendance")} />
        <StatCard label="New requests" value={newCount} icon={Inbox} tone="blue" sub={r.signups === null ? "Enrollment requests" : `${r.list.length} enrollment · ${plural(r.signups, "sign-up")}`} onClick={() => goTo("day-requests")} />
        <StatCard label="Book orders" value={o.count} icon={Package} tone="amber" sub={`${plural(o.copies, "book")} · ${money(o.total)}`} onClick={() => goTo("day-orders")} />
      </div>

      {waiting.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
          <span className="flex items-center gap-2 font-semibold text-amber-800"><AlertCircle className="w-4 h-4" />Waiting for you now</span>
          {waiting.map((w) => <Link key={w.to} to={w.to} className="text-gray-800 underline decoration-amber-300 underline-offset-4 hover:decoration-amber-600">{w.text}</Link>)}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-5 items-start">
        <div id="day-fees" className="scroll-mt-24 min-w-0">
          <Card title="Fees collected" padded={false} actions={<More to="/finance/payments">All receipts</More>}>
            {!fees.receipts.length ? <None>No fees were collected.</None> : <>
              <div className="flex flex-wrap gap-2 px-5 pt-4 pb-2">{fees.methods.map((m) => <Badge key={m.method} color="green">{m.method} {money(m.amount)}</Badge>)}</div>
              <ul className="divide-y divide-gray-100">{fees.receipts.map((p) => (
                <Row key={p._id} to={`/payment/receipt/${p._id}`} title={p.studentName} sub={[p.courseSummary, p.paymentMethod].filter(Boolean).join(" · ")}><b className="text-sm text-emerald-700 tabular-nums">{money(p.paidAmount)}</b></Row>
              ))}</ul>
            </>}
          </Card>
        </div>

        <div id="day-attendance" className="scroll-mt-24 min-w-0">
          <Card title="Attendance" padded={false} actions={<More to="/attendance/report">Full report</More>}>
            {!a.batches.length ? <None>No classes on this day.</None> : <ul className="divide-y divide-gray-100">{a.batches.map((b) => <BatchRow key={b._id} b={b} date={date} />)}</ul>}
          </Card>
        </div>

        <div id="day-requests" className="scroll-mt-24 min-w-0">
          <Card title="New requests" padded={false} actions={<More to="/academics/admissions">All requests</More>}>
            {!newCount ? <None>No new requests.</None> : <ul className="divide-y divide-gray-100">
              {r.signups > 0 && <Row to="/students/signups" title={plural(r.signups, "student sign-up")} sub="New student accounts made on the website"><ChevronRight className="w-4 h-4 text-gray-400" /></Row>}
              {r.list.map((x) => <Row key={x._id} title={x.name} sub={[x.course, x.mobile].filter(Boolean).join(" · ")}><StatusBadge status={x.status} /></Row>)}
            </ul>}
          </Card>
        </div>

        <div id="day-orders" className="scroll-mt-24 min-w-0">
          <Card title="Book orders" padded={false} actions={<More to="/orders">All orders</More>}>
            {!o.list.length ? <None>No book orders.</None> : <ul className="divide-y divide-gray-100">{o.list.map((x) => (
              <Row key={x._id} to={`/orders/${x._id}`} title={x.name} sub={`${x.orderNo} · ${plural(x.copies, "book")}`}><b className="text-sm tabular-nums">{money(x.total)}</b><StatusBadge status={x.status} /></Row>
            ))}</ul>}
          </Card>
        </div>
      </div>
    </div>
  );
}
