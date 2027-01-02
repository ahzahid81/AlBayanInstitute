import { useState } from "react";
import { Link } from "react-router-dom";
import { Inbox, Phone, UserCheck, X, MessageCircle, Trash2, CheckCircle2, PhoneCall, Pencil, Plus, Save, TriangleAlert } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import AdmissionLinks from "../../components/AdmissionLinks";
import { PageHeader, Card, Button, Badge, Spinner, Empty, ErrorBox, Tabs, Modal, Select, Field, Input, useFetch, fmtDateTime, errMsg, currentUser, PasswordModal } from "../../components/ui";

// Steps of a request: approve it, call the person, then admit (or reject).
const STATUSES = ["New", "Approved", "Contacted", "Admitted", "Rejected"];
const LABEL = { New: "New", Approved: "Approved, to call", Contacted: "Called", Admitted: "Admitted", Rejected: "Rejected" };
const COLOR = { New: "blue", Approved: "indigo", Contacted: "amber", Admitted: "green", Rejected: "red" };

const EMPTY = { name: "", mobile: "", email: "", gender: "", age: "", address: "", course: "", batch: "", quranTilawat: "", arabicLevel: "", message: "" };
// Students who already use this request's mobile number (may be family, so staff decide).
const matchInfo = (s) => [s.studentId, s.courses.join(", ") || "no course yet", !s.ownNumber && "family number", s.status !== "Active" && s.status, s.pending && "sign-up waiting for approval"].filter(Boolean).join(" · ");
const LEVELS = ["Very good", "Good", "Medium"];

export default function Admissions() {
  const [tab, setTab] = useState("New");
  const [toast, setToast] = useState(null);
  const [newPass, setNewPass] = useState(null);
  const [admit, setAdmit] = useState(null);
  const [admitForm, setAdmitForm] = useState({ batch: "", gender: "", who: "" });
  const [busy, setBusy] = useState(false);
  const isAdmin = currentUser().role === "admin";
  const [edit, setEdit] = useState(null); // admin: add or correct a request
  const courses = useFetch(isAdmin ? "/courses?all=1" : null, { initial: [] });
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
    if (!window.confirm(`Delete the request from ${a.name}?${a.student ? " The student stays in the student list." : ""}`)) return;
    try { await api.delete(`/admissions/${a._id}`); reload(); } catch (e) { setToast({ message: errMsg(e), type: "error" }); }
  };

  const openEdit = (a) => setEdit(a ? { ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, a[k] ?? ""])), _id: a._id, course: a.course?._id || "", batch: a.batch?._id || "", _batch: a.batch } : { ...EMPTY });
  const setE = (k) => (e) => setEdit((x) => ({ ...x, [k]: e.target.value, ...(k === "course" ? { batch: "" } : {}) }));
  const saveEdit = async () => {
    setBusy(true);
    try {
      const body = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, edit[k]]));
      const r = edit._id ? await api.put(`/admissions/${edit._id}/details`, body) : await api.post("/admissions", body);
      setToast({ message: r.data.message, type: "success" });
      setEdit(null);
      reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    } finally {
      setBusy(false);
    }
  };
  // Open batches of the chosen course, plus the one already chosen if it has closed since.
  const editBatches = [...(batches.data || []).filter((b) => b.course?._id === edit?.course), ...(edit?._batch && edit.batch === edit._batch._id && !(batches.data || []).some((b) => b._id === edit.batch) ? [edit._batch] : [])];

  const openAdmit = (a) => { setAdmit(a); setAdmitForm({ batch: a.batch?._id || "", gender: a.gender || "", who: "" }); };
  const matches = admit?.existingStudent ? [] : admit?.sameNumber || [];
  const samePerson = matches.find((s) => s._id === admitForm.who);
  const noNewId = !!admit?.existingStudent || !!samePerson;

  const doAdmit = async () => {
    setBusy(true);
    try {
      const res = await api.post(`/admissions/${admit._id}/admit`, {
        batch: admitForm.batch,
        gender: admitForm.gender,
        ...(samePerson ? { sameStudent: samePerson._id } : {}),
        ...(admitForm.who === "new" ? { differentPerson: true } : {}),
      });
      if (res.data.existing) {
        setToast({ message: `${res.data.student.name} (${res.data.student.studentId}) is enrolled in the batch.`, type: "success" });
        setAdmit(null);
        reload();
        return;
      }
      setToast({ message: res.data.warning ? `Admitted as ${res.data.student.studentId}, but: ${res.data.warning}` : `Admitted as ${res.data.student.studentId}.`, type: res.data.warning ? "error" : "success" });
      setNewPass({ title: "Student admitted", name: res.data.student.name, loginLabel: "Student ID", login: res.data.student.studentId, password: res.data.password });
      setAdmit(null);
      reload();
    } catch (e) {
      // The number was given to a student after this page was opened: ask now.
      const found = e?.response?.data?.sameNumber;
      if (found) { setAdmit((a) => ({ ...a, sameNumber: found })); setAdmitForm((f) => ({ ...f, who: "" })); }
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
      <PageHeader icon={Inbox} title="Enrollment Requests" subtitle="Requests sent from the website's Enroll form. Approve a request, call the person, then admit them." actions={isAdmin && <Button icon={Plus} onClick={() => openEdit(null)}>Add request</Button>} />
      <AdmissionLinks onToast={setToast} />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} tabs={[...STATUSES.map((s) => ({ value: s, label: LABEL[s], count: count(s) })), { value: "All", label: "All", count: (data || []).length }]} /></div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Spinner /> : list.length === 0 ? <Card><Empty icon={Inbox} title="No requests here" /></Card> : (
        <div className="space-y-3">
          {list.map((a) => (
            <Card key={a._id}>
              <div className="flex flex-col md:flex-row md:items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-gray-900">{a.name}</h3>
                    <Badge color={COLOR[a.status] || "gray"}>{LABEL[a.status] || a.status}</Badge>
                    {a.existingStudent && <Link to={`/students/${a.existingStudent._id}`}><Badge color="purple">Current student {a.existingStudent.studentId}</Badge></Link>}
                    {a.gender && <span className="text-xs text-gray-500">{a.gender}{a.age ? `, ${a.age}` : ""}</span>}
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    <span className="font-semibold text-indigo-700">{a.course?.name || "No course chosen"}</span>
                    {a.batch && <> · {a.batch.name} ({a.batch.code})</>}
                  </p>
                  <p className="text-sm text-gray-500 mt-1"><a href={`tel:${a.mobile}`} className="inline-flex items-center gap-1 font-bold text-gray-900 text-base hover:text-indigo-700"><Phone className="w-4 h-4" />{a.mobile}</a>{a.email ? ` · ${a.email}` : ""}{a.address ? ` · ${a.address}` : ""}</p>
                  {a.sameNumber?.length > 0 && (
                    <div className="mt-2 rounded-xl bg-amber-50 ring-1 ring-amber-200 px-3 py-2 text-sm text-amber-900">
                      <p className="flex items-start gap-1.5 font-semibold"><TriangleAlert className="w-4 h-4 mt-0.5 shrink-0" />This mobile number already belongs to {a.sameNumber.length === 1 ? "a student" : `${a.sameNumber.length} students`}</p>
                      <ul className="mt-1 space-y-0.5">
                        {a.sameNumber.map((s) => <li key={s._id}><Link to={`/students/${s._id}`} className="font-semibold underline underline-offset-2 hover:text-amber-700">{s.name}</Link> <span className="text-amber-800">{matchInfo(s)}</span></li>)}
                      </ul>
                      <p className="mt-1 text-xs text-amber-800">It may be the same person, or a brother or sister. Ask when you call.</p>
                    </div>
                  )}
                  {(a.quranTilawat || a.arabicLevel) && (
                    <div className="grid sm:grid-cols-2 gap-2 mt-2 text-sm">
                      {a.quranTilawat && <p className="bg-emerald-50 text-emerald-900 rounded-xl px-3 py-2"><span className="block text-xs font-semibold text-emerald-700">Quran tilawat</span>{a.quranTilawat}</p>}
                      {a.arabicLevel && <p className="bg-indigo-50 text-indigo-900 rounded-xl px-3 py-2"><span className="block text-xs font-semibold text-indigo-700">Arabic</span>{a.arabicLevel}</p>}
                    </div>
                  )}
                  {a.message && <p className="text-sm text-gray-700 mt-2 bg-gray-50 rounded-xl px-3 py-2">{a.message}</p>}
                  <p className="text-xs text-gray-400 mt-2">Sent {fmtDateTime(a.createdAt)}{a.approvedAt && <> · approved {fmtDateTime(a.approvedAt)}</>}{a.calledAt && <> · called {fmtDateTime(a.calledAt)}</>}{a.student && <> · Student <Link className="text-indigo-600 font-semibold" to={`/students/${a.student._id}`}>{a.student.studentId}</Link></>}</p>
                  <input defaultValue={a.adminNote || ""} onBlur={(e) => e.target.value !== (a.adminNote || "") && update(a, { adminNote: e.target.value })} placeholder="Office note (saved when you leave the box)" className="mt-2 w-full text-sm px-3 py-2 rounded-xl border border-dashed border-gray-200" />
                </div>
                <div className="flex md:flex-col gap-2 flex-wrap">
                  <a href={`tel:${a.mobile}`}><Button size="sm" variant="secondary" icon={Phone}>Call</Button></a>
                  <a href={`https://wa.me/${String(a.mobile).replace(/\D/g, "").replace(/^0/, "880")}`} target="_blank" rel="noreferrer"><Button size="sm" variant="secondary" icon={MessageCircle}>WhatsApp</Button></a>
                  {!a.student && a.status !== "Rejected" && <>
                    {a.status === "New" && <Button size="sm" variant="success" icon={CheckCircle2} onClick={() => update(a, { status: "Approved" })}>Approve</Button>}
                    {a.status === "Approved" && <Button size="sm" variant="soft" icon={PhoneCall} onClick={() => update(a, { status: "Contacted" })}>Mark called</Button>}
                    {a.status !== "New" && <Button size="sm" variant="success" icon={UserCheck} onClick={() => openAdmit(a)}>Admit</Button>}
                    <Button size="sm" variant="ghost" icon={X} onClick={() => update(a, { status: "Rejected" })}>Reject</Button>
                  </>}
                  {isAdmin && !a.student && <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openEdit(a)}>Edit</Button>}
                  {isAdmin && <Button size="sm" variant="ghost" icon={Trash2} className="text-red-500" onClick={() => remove(a)}>Delete</Button>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?._id ? "Edit request" : "Add request"}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button icon={Save} loading={busy} onClick={saveEdit}>Save</Button></>}>
        {edit && <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Name" required><Input value={edit.name} onChange={setE("name")} /></Field>
          <Field label="Mobile" required><Input inputMode="tel" value={edit.mobile} onChange={setE("mobile")} /></Field>
          <Field label="Course"><Select value={edit.course} onChange={setE("course")} placeholder="No course chosen" options={(courses.data || []).map((c) => ({ value: c._id, label: c.name }))} /></Field>
          <Field label="Batch"><Select value={edit.batch} onChange={setE("batch")} placeholder="No batch yet" options={editBatches.map((b) => ({ value: b._id, label: `${b.name} (${b.code})` }))} /></Field>
          <Field label="Gender"><Select value={edit.gender} onChange={setE("gender")} placeholder="Not given" options={["Male", "Female"]} /></Field>
          <Field label="Age"><Input value={edit.age} onChange={setE("age")} /></Field>
          <Field label="Email"><Input value={edit.email} onChange={setE("email")} /></Field>
          <Field label="Address"><Input value={edit.address} onChange={setE("address")} /></Field>
          <Field label="Quran tilawat"><Select value={edit.quranTilawat} onChange={setE("quranTilawat")} placeholder="Not given" options={LEVELS} /></Field>
          <Field label="Arabic"><Select value={edit.arabicLevel} onChange={setE("arabicLevel")} placeholder="Not given" options={LEVELS} /></Field>
        </div>}
      </Modal>
      <Modal open={!!admit} onClose={() => setAdmit(null)} title={`Admit ${admit?.name}`}
        footer={<><Button variant="secondary" onClick={() => setAdmit(null)}>Cancel</Button><Button variant="success" icon={UserCheck} loading={busy} disabled={matches.length > 0 && !admitForm.who} onClick={doAdmit}>{noNewId ? "Enroll in batch" : "Admit student"}</Button></>}>
        <div className="space-y-4">
          {matches.length > 0 && (
            <fieldset className="rounded-xl bg-amber-50 ring-1 ring-amber-200 p-3 text-sm text-amber-900">
              <legend className="sr-only">Is this the same person?</legend>
              <p className="flex items-start gap-1.5 font-semibold"><TriangleAlert className="w-4 h-4 mt-0.5 shrink-0" />This mobile number already belongs to a student. Is {admit.name} the same person?</p>
              <div className="mt-2 space-y-2">
                {[...matches.map((s) => ({ value: s._id, title: `Yes, this is ${s.name}`, info: `${matchInfo(s)}. Keeps this Student ID.` })),
                  { value: "new", title: "No, a different person", info: "For example a brother or sister. Gets a new Student ID." }].map((o) => (
                  <label key={o.value} className="flex items-start gap-2.5 rounded-lg bg-white ring-1 ring-amber-200 px-3 py-2 cursor-pointer">
                    <input type="radio" name="same-person" className="mt-1" checked={admitForm.who === o.value} onChange={() => setAdmitForm((f) => ({ ...f, who: o.value }))} />
                    <span><span className="block font-semibold text-gray-900">{o.title}</span><span className="block text-xs text-gray-600">{o.info}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {samePerson ? (
            <p className="text-sm text-gray-600">This adds the course batch to {samePerson.name}'s profile ({samePerson.studentId}). No new student ID or password is made.</p>
          ) : admit?.existingStudent ? (
            <p className="text-sm text-gray-600">{admit.name} is already a student ({admit.existingStudent.studentId}). This adds the course batch to their profile. No new student ID or password is made.</p>
          ) : <>
          <p className="text-sm text-gray-600">This creates the student profile with a new student ID. A portal password is created and shown to you once.</p>
          <Field label="Gender" required><Select value={admitForm.gender} onChange={(e) => setAdmitForm((f) => ({ ...f, gender: e.target.value }))} placeholder="Choose" options={["Male", "Female"]} /></Field>
          </>}
          <Field label="Batch" required={noNewId} hint={noNewId ? "Choose the batch to enroll them in" : "Leave empty to admit without a batch for now"}><Select value={admitForm.batch} onChange={(e) => setAdmitForm((f) => ({ ...f, batch: e.target.value }))} placeholder="No batch yet" options={courseBatches(admit).map((b) => ({ value: b._id, label: `${b.course?.name} — ${b.name} (${b.code}) · ${b.enrolled}${b.capacity ? `/${b.capacity}` : ""}` }))} /></Field>
        </div>
      </Modal>
    </div>
  );
}
