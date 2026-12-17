import { useState } from "react";
import { Link } from "react-router-dom";
import { Inbox, Phone, UserCheck, X, MessageCircle, Trash2 } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, StatusBadge, Spinner, Empty, ErrorBox, Tabs, Modal, Select, Field, useFetch, fmtDateTime, errMsg, PasswordModal } from "../../components/ui";

const STATUSES = ["New", "Contacted", "Admitted", "Rejected"];

export default function Admissions() {
  const [tab, setTab] = useState("New");
  const [toast, setToast] = useState(null);
  const [newPass, setNewPass] = useState(null);
  const [admit, setAdmit] = useState(null);
  const [admitForm, setAdmitForm] = useState({ batch: "", gender: "" });
  const [busy, setBusy] = useState(false);
  const { data, loading, error, reload } = useFetch("/admissions", { initial: [] });
  const batches = useFetch("/batches?all=1&status=Upcoming,Running", { initial: [] });
  const list = (data || []).filter((a) => tab === "All" || a.status === tab);
  const count = (s) => (data || []).filter((a) => a.status === s).length;

  const update = async (a, patch) => {
    try {
      await api.put(`/admissions/${a._id}`, patch);
      reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    }
  };

  const remove = async (a) => {
    if (!window.confirm(`Delete the application from ${a.name}?`)) return;
    try { await api.delete(`/admissions/${a._id}`); reload(); } catch (e) { setToast({ message: errMsg(e), type: "error" }); }
  };

  const openAdmit = (a) => { setAdmit(a); setAdmitForm({ batch: a.batch?._id || "", gender: a.gender || "" }); };

  const doAdmit = async () => {
    setBusy(true);
    try {
      const res = await api.post(`/admissions/${admit._id}/admit`, admitForm);
      setToast({ message: res.data.warning ? `Admitted as ${res.data.student.studentId}, but: ${res.data.warning}` : `Admitted as ${res.data.student.studentId}.`, type: res.data.warning ? "error" : "success" });
      setNewPass({ title: "Student admitted", name: res.data.student.name, loginLabel: "Student ID", login: res.data.student.studentId, password: res.data.password });
      setAdmit(null);
      reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const courseBatches = (a) => (batches.data || []).filter((b) => !a?.course?._id || b.course?._id === a.course._id);

  return (
    <div className="max-w-6xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PasswordModal info={newPass} onClose={() => setNewPass(null)} />
      <PageHeader icon={Inbox} title="Admission Applications" subtitle="Applications sent from the website's Apply form." />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} tabs={[...STATUSES.map((s) => ({ value: s, label: s, count: count(s) })), { value: "All", label: "All", count: (data || []).length }]} /></div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Spinner /> : list.length === 0 ? <Card><Empty icon={Inbox} title="No applications here" /></Card> : (
        <div className="space-y-3">
          {list.map((a) => (
            <Card key={a._id}>
              <div className="flex flex-col md:flex-row md:items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-gray-900">{a.name}</h3>
                    <StatusBadge status={a.status} />
                    {a.gender && <span className="text-xs text-gray-500">{a.gender}{a.age ? `, ${a.age}` : ""}</span>}
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    <span className="font-semibold text-indigo-700">{a.course?.name || "No course chosen"}</span>
                    {a.batch && <> · {a.batch.name} ({a.batch.code})</>}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">{a.mobile}{a.email ? ` · ${a.email}` : ""}{a.address ? ` · ${a.address}` : ""}</p>
                  {a.message && <p className="text-sm text-gray-700 mt-2 bg-gray-50 rounded-xl px-3 py-2">{a.message}</p>}
                  <p className="text-xs text-gray-400 mt-2">{fmtDateTime(a.createdAt)}{a.student && <> · Student <Link className="text-indigo-600 font-semibold" to={`/students/${a.student._id}`}>{a.student.studentId}</Link></>}</p>
                  <input defaultValue={a.adminNote || ""} onBlur={(e) => e.target.value !== (a.adminNote || "") && update(a, { adminNote: e.target.value })} placeholder="Office note (saved when you leave the box)" className="mt-2 w-full text-sm px-3 py-2 rounded-xl border border-dashed border-gray-200" />
                </div>
                <div className="flex md:flex-col gap-2 flex-wrap">
                  <a href={`tel:${a.mobile}`}><Button size="sm" variant="secondary" icon={Phone}>Call</Button></a>
                  <a href={`https://wa.me/${String(a.mobile).replace(/\D/g, "").replace(/^0/, "880")}`} target="_blank" rel="noreferrer"><Button size="sm" variant="secondary" icon={MessageCircle}>WhatsApp</Button></a>
                  {!a.student && a.status !== "Rejected" && <>
                    {a.status === "New" && <Button size="sm" variant="soft" onClick={() => update(a, { status: "Contacted" })}>Mark contacted</Button>}
                    <Button size="sm" variant="success" icon={UserCheck} onClick={() => openAdmit(a)}>Admit</Button>
                    <Button size="sm" variant="ghost" icon={X} onClick={() => update(a, { status: "Rejected" })}>Reject</Button>
                  </>}
                  {a.status === "Rejected" && <Button size="sm" variant="ghost" icon={Trash2} className="text-red-500" onClick={() => remove(a)}>Delete</Button>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={!!admit} onClose={() => setAdmit(null)} title={`Admit ${admit?.name}`}
        footer={<><Button variant="secondary" onClick={() => setAdmit(null)}>Cancel</Button><Button variant="success" icon={UserCheck} loading={busy} onClick={doAdmit}>Admit student</Button></>}>
        <div className="space-y-4">
          <p className="text-sm text-gray-600">This creates the student profile with a new student ID. A portal password is created and shown to you once.</p>
          <Field label="Gender" required><Select value={admitForm.gender} onChange={(e) => setAdmitForm((f) => ({ ...f, gender: e.target.value }))} placeholder="Choose" options={["Male", "Female"]} /></Field>
          <Field label="Batch" hint="Leave empty to admit without a batch for now"><Select value={admitForm.batch} onChange={(e) => setAdmitForm((f) => ({ ...f, batch: e.target.value }))} placeholder="No batch yet" options={courseBatches(admit).map((b) => ({ value: b._id, label: `${b.course?.name} — ${b.name} (${b.code}) · ${b.enrolled}${b.capacity ? `/${b.capacity}` : ""}` }))} /></Field>
        </div>
      </Modal>
    </div>
  );
}
