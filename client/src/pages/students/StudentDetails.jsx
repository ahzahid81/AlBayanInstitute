import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Pencil, Wallet, KeyRound, Trash2, Plus, Phone, Mail, MapPin, Receipt, ArrowLeft, Printer, FileBarChart } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import StudentFees from "../../components/StudentFees";
import { Card, Button, StatusBadge, Spinner, ErrorBox, Tabs, Table, Modal, Field, Select, Input, useFetch, fmtDate, money, errMsg, currentUser, todayStr, fileUrl, ENROLL_STATUSES, PasswordModal } from "../../components/ui";

function Info({ label, value }) {
  if (!value) return null;
  return <div><p className="text-xs text-gray-400">{label}</p><p className="text-sm text-gray-800">{value}</p></div>;
}

export default function StudentDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const [toast, setToast] = useState(null);
  const [newPass, setNewPass] = useState(null);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [enrollForm, setEnrollForm] = useState({ course: "", batch: "", roll: "", enrollDate: todayStr() });
  const [busy, setBusy] = useState(false);
  const role = currentUser().role;
  const isAdmin = role === "admin";
  const isOffice = role === "admin" || role === "account-manager";
  const { data: s, loading, error, reload } = useFetch(`/students/${id}`);
  const payments = useFetch(tab === "payments" ? `/payments/history/${id}` : null);
  const attendance = useFetch(tab === "attendance" ? `/attendance/student/${id}` : null);
  const batches = useFetch(enrollOpen ? "/batches?all=1&status=Upcoming,Running" : null, { initial: [] });
  const say = (message, type = "success") => setToast({ message, type });

  const enroll = async () => {
    setBusy(true);
    try {
      await api.post("/enrollments", { student: id, batch: enrollForm.batch, roll: enrollForm.roll, enrollDate: enrollForm.enrollDate });
      say("Enrolled");
      setEnrollOpen(false);
      reload();
    } catch (e) {
      say(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const setEnrollmentStatus = async (e, status) => {
    try { await api.put(`/enrollments/${e._id}`, { status }); reload(); } catch (err) { say(errMsg(err), "error"); }
  };

  const resetPassword = async () => {
    if (!window.confirm("Create a new portal password for this student? The old one stops working.")) return;
    try { const r = await api.put(`/students/reset-password/${id}`); setNewPass({ title: "New portal password", name: s.name, loginLabel: "Student ID", login: s.studentId, password: r.data.password }); } catch (e) { say(errMsg(e), "error"); }
  };

  const remove = async () => {
    if (!window.confirm(`Delete ${s.name}? This only works if they have no payments.`)) return;
    try { await api.delete(`/students/${id}`); navigate("/students"); } catch (e) { say(errMsg(e), "error"); }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!s) return null;
  const batchOptions = (batches.data || []).filter((b) => !enrollForm.course || b.course?._id === enrollForm.course);
  const courseOptions = [...new Map((batches.data || []).map((b) => [b.course?._id, b.course?.name])).entries()].map(([value, label]) => ({ value, label }));

  return (
    <div className="max-w-7xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PasswordModal info={newPass} onClose={() => setNewPass(null)} />
      <button onClick={() => navigate("/students")} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-4 print:hidden"><ArrowLeft className="w-4 h-4" /> Students</button>
      <Card className="mb-5">
        <div className="flex flex-col md:flex-row gap-5 md:items-center">
          {s.photo ? <img src={fileUrl(s.photo)} alt="" className="w-24 h-24 rounded-2xl object-cover" /> : <div className="w-24 h-24 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-3xl font-bold">{s.name?.[0]}</div>}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold text-gray-900">{s.name}</h1><StatusBadge status={s.status} /></div>
            {s.nameBn && <p className="text-gray-500">{s.nameBn}</p>}
            <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-sm text-gray-600">
              <span className="font-mono font-semibold text-indigo-700">{s.studentId}</span>
              <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{s.mobile}</span>
              {s.email && <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{s.email}</span>}
              {s.presentAddress && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{s.presentAddress}</span>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            {isOffice && <Button icon={Wallet} onClick={() => navigate(`/finance/collect?student=${id}`)}>Collect fee</Button>}
            {isOffice && <Button variant="secondary" icon={FileBarChart} onClick={() => navigate(`/students/${id}/progress-report`)}>Progress report</Button>}
            {isOffice && <Button variant="secondary" icon={Pencil} onClick={() => navigate(`/students/${id}/edit`)}>Edit</Button>}
            {isOffice && <Button variant="ghost" icon={KeyRound} onClick={resetPassword} title="Reset password" />}
            {isAdmin && <Button variant="ghost" icon={Trash2} className="text-red-600" onClick={remove} title="Delete" />}
          </div>
        </div>
      </Card>

      <div className="mb-5"><Tabs value={tab} onChange={setTab} tabs={[{ value: "overview", label: "Courses" }, { value: "fees", label: "Fees" }, { value: "payments", label: "Payments" }, { value: "attendance", label: "Attendance" }, { value: "profile", label: "Profile" }]} /></div>

      {tab === "overview" && (
        <Card padded={false} title="Courses and batches" actions={isOffice && <Button size="sm" icon={Plus} onClick={() => setEnrollOpen(true)}>Enroll in a course</Button>}>
          <Table rows={s.enrollments || []} empty={<p className="p-5 text-sm text-gray-500">Not enrolled in any batch yet.</p>}
            columns={[
              { key: "course", label: "Course", render: (e) => <span className="font-semibold">{e.course?.name}</span> },
              { key: "batch", label: "Batch", render: (e) => <Link className="text-indigo-600" to={`/academics/batches/${e.batch?._id}`}>{e.batch?.name} <span className="text-gray-400 font-mono text-xs">{e.batch?.code}</span></Link> },
              { key: "roll", label: "Roll" },
              { key: "enrollDate", label: "Enrolled", render: (e) => fmtDate(e.enrollDate) },
              { key: "status", label: "Status", render: (e) => isOffice ? (
                <select value={e.status} onChange={(ev) => setEnrollmentStatus(e, ev.target.value)} className="px-2 py-1 rounded-lg border border-gray-200 text-sm bg-white">{ENROLL_STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
              ) : <StatusBadge status={e.status} /> },
            ]} />
        </Card>
      )}

      {tab === "fees" && <StudentFees studentId={id} onToast={setToast} onCollect={(enr) => navigate(`/finance/collect?student=${id}&enrollment=${enr}`)} />}

      {tab === "payments" && (
        <Card padded={false} title="Receipts">
          {payments.loading ? <Spinner /> : (
            <Table rows={payments.data?.payments || []} empty={<p className="p-5 text-sm text-gray-500">No payments yet.</p>}
              columns={[
                { key: "receiptNo", label: "Receipt", render: (p) => <span className="font-mono text-xs">{p.receiptNo}</span> },
                { key: "receiveDate", label: "Date", render: (p) => fmtDate(p.receiveDate) },
                { key: "feeDetails", label: "For", render: (p) => <span className="text-xs text-gray-600">{p.feeDetails}</span> },
                { key: "paymentMethod", label: "Method" },
                { key: "paidAmount", label: "Paid", className: "text-right", render: (p) => <b>{money(p.paidAmount)}</b> },
                { key: "a", label: "", className: "text-right", render: (p) => <Link to={`/payment/receipt/${p._id}`}><Button size="sm" variant="ghost" icon={Receipt}>Receipt</Button></Link> },
              ]} />
          )}
        </Card>
      )}

      {tab === "attendance" && (
        attendance.loading ? <Spinner /> : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[["Classes", attendance.data?.summary?.total], ["Present", attendance.data?.summary?.present], ["Late", attendance.data?.summary?.late], ["Absent", attendance.data?.summary?.absent], ["Attendance", `${attendance.data?.summary?.percentage || 0}%`]].map(([l, v]) => (
                <Card key={l}><p className="text-xs text-gray-500">{l}</p><p className="text-xl font-bold">{v ?? 0}</p></Card>
              ))}
            </div>
            <Card padded={false}>
              <Table rows={attendance.data?.records || []} empty={<p className="p-5 text-sm text-gray-500">No attendance yet.</p>}
                columns={[
                  { key: "date", label: "Date", render: (r) => fmtDate(r.date) },
                  { key: "course", label: "Course", render: (r) => r.course?.name },
                  { key: "batch", label: "Batch", render: (r) => r.batch?.name },
                  { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
                  { key: "remarks", label: "Remarks" },
                ]} />
            </Card>
          </div>
        )
      )}

      {tab === "profile" && (
        <Card actions={<Button size="sm" variant="ghost" icon={Printer} onClick={() => window.print()}>Print</Button>} title="Profile">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Info label="Gender" value={s.gender} />
            <Info label="Date of birth" value={s.dateOfBirth && fmtDate(s.dateOfBirth)} />
            <Info label="Blood group" value={s.bloodGroup} />
            <Info label="Occupation" value={s.occupation} />
            <Info label="Education" value={s.education} />
            <Info label="Nationality" value={s.nationality} />
            <Info label="Father" value={s.fatherName} />
            <Info label="Mother" value={s.motherName} />
            <Info label="Guardian" value={s.guardianName && `${s.guardianName}${s.guardianRelation ? ` (${s.guardianRelation})` : ""}`} />
            <Info label="Guardian mobile" value={s.guardianMobile} />
            <Info label="Emergency contact" value={s.emergencyContact} />
            <Info label="Admission date" value={fmtDate(s.admissionDate)} />
            <Info label="Present address" value={s.presentAddress} />
            <Info label="Permanent address" value={s.permanentAddress} />
            <Info label="Remarks" value={s.remarks} />
          </div>
        </Card>
      )}

      <Modal open={enrollOpen} onClose={() => setEnrollOpen(false)} title={`Enroll ${s.name}`}
        footer={<><Button variant="secondary" onClick={() => setEnrollOpen(false)}>Cancel</Button><Button loading={busy} disabled={!enrollForm.batch} onClick={enroll}>Enroll</Button></>}>
        <div className="space-y-4">
          <Field label="Course"><Select value={enrollForm.course} onChange={(e) => setEnrollForm((f) => ({ ...f, course: e.target.value, batch: "" }))} placeholder="All courses" options={courseOptions} /></Field>
          <Field label="Batch"><Select value={enrollForm.batch} onChange={(e) => setEnrollForm((f) => ({ ...f, batch: e.target.value }))} placeholder="Choose batch" options={batchOptions.map((b) => ({ value: b._id, label: `${b.course?.name} — ${b.name} (${b.code})${b.capacity ? ` · ${b.enrolled}/${b.capacity}` : ""}` }))} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Roll" hint="Empty = next number"><Input value={enrollForm.roll} onChange={(e) => setEnrollForm((f) => ({ ...f, roll: e.target.value }))} /></Field>
            <Field label="Enroll date"><Input type="date" value={enrollForm.enrollDate} onChange={(e) => setEnrollForm((f) => ({ ...f, enrollDate: e.target.value }))} /></Field>
          </div>
        </div>
      </Modal>
    </div>
  );
}
