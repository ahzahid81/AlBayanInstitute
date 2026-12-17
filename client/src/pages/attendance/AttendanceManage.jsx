import { useState } from "react";
import { Database, Trash2 } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Select, Input, Spinner, ErrorBox, Table, useFetch, fmtDate, errMsg, todayStr } from "../../components/ui";

export default function AttendanceManage() {
  const [f, setF] = useState({ batch: "", status: "", from: todayStr(), to: todayStr() });
  const [toast, setToast] = useState(null);
  const batches = useFetch("/batches?all=1", { initial: [] });
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
  const list = useFetch(`/attendance/admin?${qs}`);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const update = async (r, status) => {
    try { await api.put(`/attendance/admin/${r._id}`, { status, remarks: r.remarks }); list.reload(); } catch (e) { setToast({ message: errMsg(e), type: "error" }); }
  };
  const remove = async (r) => {
    if (!window.confirm("Delete this attendance record?")) return;
    try { await api.delete(`/attendance/admin/${r._id}`); list.reload(); } catch (e) { setToast({ message: errMsg(e), type: "error" }); }
  };
  const clearDay = async () => {
    if (!f.batch || !f.from) return setToast({ message: "Choose a batch and a From date", type: "error" });
    if (!window.confirm(`Delete all attendance of this batch on ${f.from}?`)) return;
    try { const r = await api.delete(`/attendance/admin?batch=${f.batch}&date=${f.from}`); setToast({ message: `${r.data.deleted} records deleted`, type: "success" }); list.reload(); } catch (e) { setToast({ message: errMsg(e), type: "error" }); }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={Database} title="Manage Attendance" subtitle="Correct or delete saved attendance." actions={<Button variant="danger" icon={Trash2} onClick={clearDay}>Clear a day</Button>} />
      <Card className="mb-5">
        <div className="grid sm:grid-cols-5 gap-3">
          <div className="sm:col-span-2"><Select value={f.batch} onChange={set("batch")} placeholder="All batches" options={(batches.data || []).map((b) => ({ value: b._id, label: `${b.course?.name} — ${b.name}` }))} /></div>
          <Select value={f.status} onChange={set("status")} placeholder="Any status" options={["Present", "Late", "Leave", "Absent"]} />
          <Input type="date" value={f.from} onChange={set("from")} />
          <Input type="date" value={f.to} onChange={set("to")} />
        </div>
      </Card>
      <ErrorBox error={list.error} onRetry={list.reload} />
      <Card padded={false}>
        {list.loading ? <Spinner /> : (
          <Table rows={list.data?.records || []}
            columns={[
              { key: "date", label: "Date", render: (r) => fmtDate(r.date) },
              { key: "student", label: "Student", render: (r) => <span><b>{r.student?.name}</b> <span className="text-xs text-gray-400 font-mono">{r.student?.studentId}</span></span> },
              { key: "batch", label: "Batch", render: (r) => r.batch?.name },
              { key: "status", label: "Status", render: (r) => <select value={r.status} onChange={(e) => update(r, e.target.value)} className="px-2 py-1 rounded-lg border border-gray-200 text-sm bg-white">{["Present", "Late", "Leave", "Absent"].map((s) => <option key={s}>{s}</option>)}</select> },
              { key: "markedBy", label: "Marked by", render: (r) => r.markedBy?.name },
              { key: "a", label: "", className: "text-right", render: (r) => <Button size="sm" variant="ghost" icon={Trash2} className="text-red-500" onClick={() => remove(r)} /> },
            ]} />
        )}
      </Card>
    </div>
  );
}
