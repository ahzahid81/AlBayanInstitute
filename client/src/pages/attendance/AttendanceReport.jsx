import { useState } from "react";
import { ClipboardList, Printer } from "lucide-react";
import { PageHeader, Card, Button, Select, Spinner, ErrorBox, Empty, useFetch, MONTHS } from "../../components/ui";

const CELL = { Present: "bg-emerald-500", Late: "bg-amber-400", Leave: "bg-blue-400", Absent: "bg-red-500" };

export default function AttendanceReport() {
  const now = new Date();
  const [batch, setBatch] = useState("");
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const batches = useFetch("/batches", { initial: [] });
  const report = useFetch(batch ? `/attendance/monthly-report?batch=${batch}&month=${month}&year=${year}` : null);
  const r = report.data;

  return (
    <div className="max-w-7xl mx-auto">
      <PageHeader icon={ClipboardList} title="Attendance Report" subtitle="Monthly attendance of a batch." actions={r && <Button variant="secondary" icon={Printer} onClick={() => window.print()}>Print</Button>} />
      <Card className="mb-5 print:hidden">
        <div className="grid sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2"><Select value={batch} onChange={(e) => setBatch(e.target.value)} placeholder="Choose batch" options={(batches.data || []).map((b) => ({ value: b._id, label: `${b.course?.name} — ${b.name} (${b.code})` }))} /></div>
          <Select value={month} onChange={(e) => setMonth(Number(e.target.value))} options={MONTHS.map((m, i) => ({ value: i + 1, label: m }))} />
          <Select value={year} onChange={(e) => setYear(Number(e.target.value))} options={[0, 1, 2, 3].map((k) => ({ value: now.getFullYear() - k, label: String(now.getFullYear() - k) }))} />
        </div>
      </Card>
      {!batch ? null : report.loading ? <Spinner /> : report.error ? <ErrorBox error={report.error} /> : !r?.students?.length ? <Card><Empty title="No attendance this month" /></Card> : (
        <Card padded={false} title={`${r.batch?.course?.name} — ${r.batch?.name} · ${MONTHS[r.month - 1]} ${r.year} · ${r.totalWorkingDays} class days`}>
          <div className="overflow-x-auto">
            <table className="text-xs">
              <thead>
                <tr className="text-gray-500">
                  <th className="px-3 py-2 text-left sticky left-0 bg-white">Student</th>
                  {r.days.map((d) => <th key={d} className="px-1 py-2 font-medium">{Number(d.slice(8))}</th>)}
                  <th className="px-2 py-2">P</th><th className="px-2 py-2">L</th><th className="px-2 py-2">A</th><th className="px-2 py-2">%</th>
                </tr>
              </thead>
              <tbody>
                {r.students.map((s) => (
                  <tr key={s.student._id} className="border-t border-gray-100">
                    <td className="px-3 py-2 sticky left-0 bg-white whitespace-nowrap"><span className="text-gray-400 mr-2">{s.roll}</span><b>{s.student.name}</b></td>
                    {r.days.map((d) => <td key={d} className="px-1 py-2 text-center">{s.days[d] ? <span title={s.days[d]} className={`inline-block w-4 h-4 rounded ${CELL[s.days[d]]}`} /> : <span className="inline-block w-4 h-4 rounded bg-gray-100" />}</td>)}
                    <td className="px-2 py-2 text-center">{s.present}</td><td className="px-2 py-2 text-center">{s.late}</td><td className="px-2 py-2 text-center">{s.absent}</td>
                    <td className={`px-2 py-2 text-center font-bold ${s.percentage < 75 ? "text-red-600" : "text-emerald-700"}`}>{s.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-4 px-5 py-3 text-xs text-gray-500 border-t border-gray-100">{Object.entries(CELL).map(([k, c]) => <span key={k} className="inline-flex items-center gap-1"><span className={`w-3 h-3 rounded ${c}`} />{k}</span>)}</div>
        </Card>
      )}
    </div>
  );
}
