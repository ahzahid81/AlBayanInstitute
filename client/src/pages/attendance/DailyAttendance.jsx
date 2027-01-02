import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckSquare, Save, CheckCheck, MessageCircle } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Select, Input, Spinner, ErrorBox, Empty, Avatar, Badge, useFetch, todayStr, errMsg, cx, currentUser, fmtDateTime } from "../../components/ui";
import { absentContact, absentLink } from "../../lib/absentMessage";

const STATUS = [
  { v: "Present", short: "P", cls: "bg-emerald-600 text-white border-emerald-600" },
  { v: "Late", short: "L", cls: "bg-amber-500 text-white border-amber-500" },
  { v: "Leave", short: "Lv", cls: "bg-blue-500 text-white border-blue-500" },
  { v: "Absent", short: "A", cls: "bg-red-600 text-white border-red-600" },
];

// Under a saved absent student: opens WhatsApp with the message already written.
function AbsentMessage({ row, course, batch, date, onOpen }) {
  const contact = absentContact(row.student);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:pl-11">
      {contact ? (
        <>
          <a href={absentLink({ contact, student: row.student, course, batch, date })} target="_blank" rel="noreferrer" onClick={onOpen}
            className={cx("inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold ring-1 ring-inset transition", row.messagedAt ? "bg-white text-gray-600 ring-gray-200 hover:bg-gray-50" : "bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100")}>
            <MessageCircle className="w-4 h-4" />{row.messagedAt ? "Message again" : contact.button}
          </a>
          <span className="text-xs text-gray-500">{contact.label}{contact.name ? ` (${contact.name})` : ""}: +{contact.number}</span>
          {row.messagedAt && <span className="text-xs font-semibold text-emerald-700">WhatsApp opened {fmtDateTime(row.messagedAt)}</span>}
        </>
      ) : (
        <span className="text-xs text-gray-500">No phone number to message. <Link to={`/students/${row.student?._id}/edit`} className="font-semibold text-indigo-600">Add a number</Link></span>
      )}
    </div>
  );
}

export default function DailyAttendance() {
  const [params, setParams] = useSearchParams();
  const batch = params.get("batch") || "";
  const date = params.get("date") || todayStr();
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const office = ["admin", "account-manager"].includes(currentUser().role);
  const batches = useFetch("/batches?status=Running,Upcoming", { initial: [] });
  const data = useFetch(batch ? `/attendance/batch?batch=${batch}&date=${date}` : null);

  useEffect(() => { setRows((data.data?.rows || []).map((r) => ({ ...r, savedStatus: r.status, status: r.status || "" }))); }, [data.data]);
  useEffect(() => { if (!batch && batches.data?.length === 1) setParams({ batch: batches.data[0]._id, date }); }, [batches.data, batch, date, setParams]);

  const setP = (k, v) => { const p = new URLSearchParams(params); p.set(k, v); setParams(p); };
  const mark = (i, status) => setRows((r) => r.map((x, j) => (j === i ? { ...x, status } : x)));
  const allPresent = () => setRows((r) => r.map((x) => ({ ...x, status: x.status || "Present" })));

  const messaged = (r) => {
    api.post(`/attendance/${r.recordId}/messaged`)
      .then((res) => setRows((x) => x.map((y) => (y.recordId === r.recordId ? { ...y, messagedAt: res.data.messagedAt } : y))))
      .catch((e) => setToast({ message: errMsg(e), type: "error" }));
  };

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
  const info = (batches.data || []).find((b) => b._id === batch);
  const absent = rows.filter((r) => r.status === "Absent" && r.savedStatus === "Absent" && absentContact(r.student));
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
          {data.data?.holiday && <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">This day is a holiday for this batch: <b>{data.data.holiday}</b>. Mark attendance only if class was held.</p>}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            {data.data?.marked ? <Badge color="green">Already saved — you can change it</Badge> : <Badge color="amber">Not saved yet</Badge>}
            {STATUS.map((s) => <Badge key={s.v}>{s.v}: {count(s.v)}</Badge>)}
            {unmarked > 0 && <Badge color="red">Unmarked: {unmarked}</Badge>}
            {office && absent.length > 0 && <Badge color="green">Absent messages opened: {absent.filter((r) => r.messagedAt).length} of {absent.length}</Badge>}
            <div className="ml-auto"><Button size="sm" variant="soft" icon={CheckCheck} onClick={allPresent}>Mark the rest present</Button></div>
          </div>
          <Card padded={false}>
            <div className="divide-y divide-gray-50">
              {rows.map((r, i) => (
                <div key={r.enrollment} className="px-5 py-3 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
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
                  {office && r.status === "Absent" && (r.savedStatus === "Absent"
                    ? <AbsentMessage row={r} course={info?.course?.nameBn || info?.course?.name} batch={info?.name || data.data?.batch?.name} date={date} onOpen={() => messaged(r)} />
                    : <p className="text-xs text-gray-400 sm:pl-11">Save attendance to message the guardian.</p>)}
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
