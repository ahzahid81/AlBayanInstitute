import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckSquare, Save, CheckCheck } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Select, Input, Spinner, ErrorBox, Empty, Avatar, Badge, useFetch, todayStr, errMsg, cx } from "../../components/ui";

const STATUS = [
  { v: "Present", short: "P", cls: "bg-emerald-600 text-white border-emerald-600" },
  { v: "Late", short: "L", cls: "bg-amber-500 text-white border-amber-500" },
  { v: "Leave", short: "Lv", cls: "bg-blue-500 text-white border-blue-500" },
  { v: "Absent", short: "A", cls: "bg-red-600 text-white border-red-600" },
];

export default function DailyAttendance() {
  const [params, setParams] = useSearchParams();
  const batch = params.get("batch") || "";
  const date = params.get("date") || todayStr();
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const batches = useFetch("/batches?status=Running,Upcoming", { initial: [] });
  const data = useFetch(batch ? `/attendance/batch?batch=${batch}&date=${date}` : null);

  useEffect(() => { setRows((data.data?.rows || []).map((r) => ({ ...r, status: r.status || "" }))); }, [data.data]);
  useEffect(() => { if (!batch && batches.data?.length === 1) setParams({ batch: batches.data[0]._id, date }); }, [batches.data, batch, date, setParams]);

  const setP = (k, v) => { const p = new URLSearchParams(params); p.set(k, v); setParams(p); };
  const mark = (i, status) => setRows((r) => r.map((x, j) => (j === i ? { ...x, status } : x)));
  const allPresent = () => setRows((r) => r.map((x) => ({ ...x, status: x.status || "Present" })));

  const save = async () => {
    const records = rows.filter((r) => r.status).map((r) => ({ enrollment: r.enrollment, status: r.status, remarks: r.remarks }));
    if (!records.length) return setToast({ message: "Mark at least one student", type: "error" });
    setSaving(true);
    try {
      const res = await api.post("/attendance/mark", { batch, date, records });
      setToast({ message: res.data.message, type: "success" });
      data.reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const count = (s) => rows.filter((r) => r.status === s).length;
  const unmarked = rows.filter((r) => !r.status).length;

  return (
    <div className="max-w-4xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={CheckSquare} title="Daily Attendance" subtitle="Choose a batch and date, mark each student, and save." />
      <Card className="mb-5">
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2"><Select value={batch} onChange={(e) => setP("batch", e.target.value)} placeholder="Choose batch" options={(batches.data || []).map((b) => ({ value: b._id, label: `${b.course?.name} — ${b.name} (${b.code})` }))} /></div>
          <Input type="date" value={date} max={todayStr()} onChange={(e) => setP("date", e.target.value)} />
        </div>
        {!batches.loading && !(batches.data || []).length && <p className="text-sm text-gray-500 mt-3">You have no running batches. An admin can assign you to a batch.</p>}
      </Card>
      {!batch ? null : data.loading ? <Spinner /> : data.error ? <ErrorBox error={data.error} onRetry={data.reload} /> : rows.length === 0 ? <Card><Empty title="No students in this batch on this date" /></Card> : (
        <>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            {data.data?.marked ? <Badge color="green">Already saved — you can change it</Badge> : <Badge color="amber">Not saved yet</Badge>}
            {STATUS.map((s) => <Badge key={s.v}>{s.v}: {count(s.v)}</Badge>)}
            {unmarked > 0 && <Badge color="red">Unmarked: {unmarked}</Badge>}
            <div className="ml-auto"><Button size="sm" variant="soft" icon={CheckCheck} onClick={allPresent}>Mark the rest present</Button></div>
          </div>
          <Card padded={false}>
            <div className="divide-y divide-gray-50">
              {rows.map((r, i) => (
                <div key={r.enrollment} className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span className="w-8 text-sm font-mono text-gray-400">{r.roll}</span>
                    <Avatar src={r.student?.photo} name={r.student?.name} />
                    <div className="min-w-0"><p className="font-semibold text-gray-900 truncate">{r.student?.name}</p><p className="text-xs text-gray-400 font-mono">{r.student?.studentId}</p></div>
                  </div>
                  <div className="flex gap-1.5">
                    {STATUS.map((s) => (
                      <button key={s.v} onClick={() => mark(i, s.v)} title={s.v} className={cx("w-11 h-9 rounded-lg border text-sm font-bold transition", r.status === s.v ? s.cls : "bg-white text-gray-500 border-gray-200 hover:border-gray-300")}>{s.short}</button>
                    ))}
                  </div>
                  <input value={r.remarks} onChange={(e) => setRows((x) => x.map((y, j) => (j === i ? { ...y, remarks: e.target.value } : y)))} placeholder="Note" className="sm:w-36 px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm" />
                </div>
              ))}
            </div>
          </Card>
          <div className="sticky bottom-4 mt-4 flex justify-end"><Button icon={Save} loading={saving} onClick={save} className="shadow-lg">Save attendance</Button></div>
        </>
      )}
    </div>
  );
}
