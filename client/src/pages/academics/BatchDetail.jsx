import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Layers, Pencil, UserPlus, CheckSquare, BookOpen, Wallet, ArrowRightLeft, Trash2, CalendarDays, Clock, Users, MapPin, Printer, Download, Award } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import StudentSearch from "../../components/StudentSearch";
import { PageHeader, Card, Button, StatusBadge, Badge, Spinner, ErrorBox, Table, Modal, Select, Input, Field, Avatar, useFetch, fmtDate, scheduleText, errMsg, Tabs, ENROLL_STATUSES, todayStr, currentUser } from "../../components/ui";

export default function BatchDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [toast, setToast] = useState(null);
  const [tab, setTab] = useState("Active");
  const [addOpen, setAddOpen] = useState(false);
  const [picked, setPicked] = useState(null);
  const [addForm, setAddForm] = useState({ roll: "", enrollDate: todayStr() });
  const [transfer, setTransfer] = useState(null);
  const [transferTo, setTransferTo] = useState("");
  const [busy, setBusy] = useState(false);
  const { data: b, loading, error, reload } = useFetch(`/batches/${id}`);
  const allBatches = useFetch("/batches?all=1&status=Upcoming,Running", { initial: [] });

  const say = (message, type = "success") => setToast({ message, type });

  const enroll = async () => {
    if (!picked) return;
    setBusy(true);
    try {
      await api.post("/enrollments", { student: picked._id, batch: id, roll: addForm.roll, enrollDate: addForm.enrollDate });
      say(`${picked.name} enrolled`);
      setPicked(null);
      setAddForm({ roll: "", enrollDate: todayStr() });
      setAddOpen(false);
      reload();
    } catch (e) {
      say(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const updateEnrollment = async (enr, patch) => {
    try {
      await api.put(`/enrollments/${enr._id}`, patch);
      reload();
    } catch (e) {
      say(errMsg(e), "error");
    }
  };

  const removeEnrollment = async (enr) => {
    if (!window.confirm(`Remove ${enr.student?.name} from this batch? Use "Dropped" if they paid or attended.`)) return;
    try {
      await api.delete(`/enrollments/${enr._id}`);
      say("Removed from batch");
      reload();
    } catch (e) {
      say(errMsg(e), "error");
    }
  };

  const doTransfer = async () => {
    if (!transferTo) return;
    setBusy(true);
    try {
      await api.post(`/enrollments/${transfer._id}/transfer`, { batch: transferTo });
      say("Student transferred");
      setTransfer(null);
      setTransferTo("");
      reload();
    } catch (e) {
      say(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const deleteBatch = async () => {
    if (!window.confirm("Delete this batch? This only works when it has no students.")) return;
    try {
      await api.delete(`/batches/${id}`);
      navigate("/academics/batches");
    } catch (e) {
      say(errMsg(e), "error");
    }
  };

  const exportCsv = () => {
    const rows = [["Roll", "Student ID", "Name", "Mobile", "Gender", "Enrolled", "Status"], ...roster.map((e) => [e.roll, e.student?.studentId, e.student?.name, e.student?.mobile, e.student?.gender, fmtDate(e.enrollDate), e.status])];
    const csv = rows.map((r) => r.map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
    a.download = `${b.code}-students.csv`;
    a.click();
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!b) return null;

  const all = b.roster || [];
  const roster = all.filter((e) => tab === "All" || e.status === tab);
  const counts = Object.fromEntries(ENROLL_STATUSES.map((s) => [s, all.filter((e) => e.status === s).length]));
  const others = (allBatches.data || []).filter((x) => x._id !== id);

  return (
    <div className="max-w-7xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader
        icon={Layers}
        title={b.name}
        subtitle={<span><Link to={`/academics/batches?course=${b.course?._id}`} className="text-indigo-600 font-semibold">{b.course?.name}</Link> · <span className="font-mono">{b.code}</span></span>}
        actions={<>
          <Button icon={UserPlus} onClick={() => setAddOpen(true)}>Add student</Button>
          <Button variant="secondary" icon={Pencil} onClick={() => navigate(`/academics/batches/${id}/edit`)}>Edit</Button>
          {all.length === 0 && <Button variant="ghost" icon={Trash2} className="text-red-600" onClick={deleteBatch} />}
        </>}
      />

      <div className="grid lg:grid-cols-4 gap-4 mb-5">
        <Card className="lg:col-span-3">
          <div className="grid sm:grid-cols-2 gap-3 text-sm text-gray-700">
            <p className="flex items-center gap-2"><CalendarDays className="w-4 h-4 text-gray-400" />{fmtDate(b.startDate)} → {b.endDate ? fmtDate(b.endDate) : "open"}</p>
            <p className="flex items-center gap-2"><Clock className="w-4 h-4 text-gray-400" />{scheduleText(b) || "Schedule not set"}</p>
            <p className="flex items-center gap-2"><Users className="w-4 h-4 text-gray-400" />{b.enrolled} active{b.capacity > 0 ? ` of ${b.capacity} seats` : ""}</p>
            <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-gray-400" />{b.mode}{b.venue ? ` · ${b.venue}` : ""}</p>
            <p className="sm:col-span-2 flex flex-wrap items-center gap-2"><StatusBadge status={b.status} />{b.admissionOpen ? <Badge color="green">Admission open</Badge> : <Badge>Admission closed</Badge>}
              {(b.teachers || []).map((t) => <Badge key={t._id} color="indigo">{t.name}</Badge>)}</p>
          </div>
        </Card>
        <Card>
          <div className="grid gap-2">
            <Button variant="soft" icon={CheckSquare} onClick={() => navigate(`/attendance/daily?batch=${id}`)}>Attendance</Button>
            <Button variant="soft" icon={BookOpen} onClick={() => navigate(`/class-log/new?batch=${id}`)}>Class log</Button>
            <Button variant="soft" icon={Wallet} onClick={() => navigate(`/finance/reports?tab=dues&batch=${id}`)}>Fee dues</Button>
            {currentUser().role === "admin" && <Button variant="soft" icon={Award} onClick={() => navigate(`/academics/certificates?batch=${id}`)}>Certificates</Button>}
          </div>
        </Card>
      </div>

      <Card padded={false} title="Students" actions={<>
        <Button size="sm" variant="ghost" icon={Download} onClick={exportCsv}>CSV</Button>
        <Button size="sm" variant="ghost" icon={Printer} onClick={() => window.print()}>Print</Button>
      </>}>
        <div className="px-5 pt-4"><Tabs value={tab} onChange={setTab} tabs={[...ENROLL_STATUSES.map((s) => ({ value: s, label: s, count: counts[s] })), { value: "All", label: "All", count: all.length }]} /></div>
        <Table
          rows={roster}
          empty={<div className="py-10 text-center text-sm text-gray-500">No students here.</div>}
          columns={[
            { key: "roll", label: "Roll", className: "w-20", render: (e) => <input defaultValue={e.roll} onBlur={(ev) => ev.target.value !== e.roll && updateEnrollment(e, { roll: ev.target.value })} className="w-14 px-2 py-1 rounded-lg border border-gray-200 text-sm" /> },
            { key: "student", label: "Student", render: (e) => (
              <Link to={`/students/${e.student?._id}`} className="flex items-center gap-3">
                <Avatar src={e.student?.photo} name={e.student?.name} />
                <div><p className="font-semibold text-gray-900">{e.student?.name}</p><p className="text-xs text-gray-400 font-mono">{e.student?.studentId}</p></div>
              </Link>
            ) },
            { key: "mobile", label: "Mobile", render: (e) => e.student?.mobile },
            { key: "enrollDate", label: "Enrolled", render: (e) => fmtDate(e.enrollDate) },
            { key: "status", label: "Status", render: (e) => (
              <select value={e.status} onChange={(ev) => updateEnrollment(e, { status: ev.target.value })} className="px-2 py-1 rounded-lg border border-gray-200 text-sm bg-white">
                {ENROLL_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            ) },
            { key: "actions", label: "", className: "text-right print:hidden", render: (e) => (
              <div className="flex justify-end gap-1">
                <Button size="sm" variant="ghost" icon={Wallet} onClick={() => navigate(`/finance/collect?student=${e.student?._id}`)} title="Collect fee" />
                {e.status === "Active" && <Button size="sm" variant="ghost" icon={ArrowRightLeft} onClick={() => setTransfer(e)} title="Transfer" />}
                <Button size="sm" variant="ghost" icon={Trash2} className="text-red-500" onClick={() => removeEnrollment(e)} title="Remove" />
              </div>
            ) },
          ]}
        />
      </Card>

      <Modal open={addOpen} onClose={() => { setAddOpen(false); setPicked(null); }} title={`Add a student to ${b.name}`}
        footer={<><Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button><Button onClick={enroll} loading={busy} disabled={!picked}>Enroll</Button></>}>
        <div className="space-y-4">
          {picked ? (
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-indigo-50 border border-indigo-100">
              <div className="flex items-center gap-3"><Avatar src={picked.photo} name={picked.name} /><div><p className="font-semibold">{picked.name}</p><p className="text-xs text-gray-500">{picked.studentId} · {picked.mobile}</p></div></div>
              <Button size="sm" variant="ghost" onClick={() => setPicked(null)}>Change</Button>
            </div>
          ) : <StudentSearch autoFocus onSelect={setPicked} />}
          <p className="text-xs text-gray-500">New to the institute? <Link to={`/students/admission?batch=${id}`} className="text-indigo-600 font-semibold">Admit a new student</Link> instead.</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Roll" hint="Empty = next number"><Input value={addForm.roll} onChange={(e) => setAddForm((f) => ({ ...f, roll: e.target.value }))} /></Field>
            <Field label="Enroll date" hint="Monthly fees start from this month"><Input type="date" value={addForm.enrollDate} onChange={(e) => setAddForm((f) => ({ ...f, enrollDate: e.target.value }))} /></Field>
          </div>
        </div>
      </Modal>

      <Modal open={!!transfer} onClose={() => setTransfer(null)} title={`Transfer ${transfer?.student?.name}`}
        footer={<><Button variant="secondary" onClick={() => setTransfer(null)}>Cancel</Button><Button onClick={doTransfer} loading={busy} disabled={!transferTo}>Transfer</Button></>}>
        <p className="text-sm text-gray-600 mb-3">The current enrollment is marked Dropped from today, and a new one starts in the batch you choose. Paid fees stay on the old enrollment.</p>
        <Select value={transferTo} onChange={(e) => setTransferTo(e.target.value)} placeholder="Choose the new batch" options={others.map((x) => ({ value: x._id, label: `${x.course?.name} — ${x.name} (${x.code})` }))} />
      </Modal>
    </div>
  );
}
