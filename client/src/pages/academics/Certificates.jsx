import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useSearchParams } from "react-router-dom";
import { Award, Ban, Eye, Link2, Pencil, Printer, RotateCcw, Trash2 } from "lucide-react";
import { useReactToPrint } from "react-to-print";
import api from "../../services/api";
import Toast from "../../components/Toast";
import BatchCertificate from "../../components/BatchCertificate";
import CertificatePreview from "../../components/CertificatePreview";
import { CERT_PRINT_CSS, certificateUrl } from "../../lib/certificate";
import { Avatar, Badge, Button, Card, CourseBatchFilter, Empty, ErrorBox, Field, Input, Modal, PageHeader, Select, Spinner, errMsg, money, toInputDate, todayStr, useCoursesAndBatches, useFetch } from "../../components/ui";

const arabic = { dir: "rtl", lang: "ar", style: { fontFamily: "Amiri, serif", fontSize: 17 } };

// Course, batch and dates: the same for every certificate of the batch.
function SharedFields({ form, set }) {
  const on = (k) => (e) => set({ ...form, [k]: e.target.value });
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      <Field label="Course name (English)" required><Input value={form.courseName} onChange={on("courseName")} /></Field>
      <Field label="Course name (Arabic)" required><Input {...arabic} value={form.courseNameAr} onChange={on("courseNameAr")} placeholder="دورة اللغة العربية" /></Field>
      <Field label="Batch name (English)" hint="Leave both batch names empty to keep the batch off the certificate"><Input value={form.batchName} onChange={on("batchName")} /></Field>
      <Field label="Batch name (Arabic)"><Input {...arabic} value={form.batchNameAr} onChange={on("batchNameAr")} placeholder="الدفعة الأولى" /></Field>
      <Field label="Course started"><Input type="date" value={form.startDate} onChange={on("startDate")} /></Field>
      <Field label="Course ended"><Input type="date" value={form.endDate} onChange={on("endDate")} /></Field>
      <Field label="Issue date" required><Input type="date" value={form.issueDate} onChange={on("issueDate")} /></Field>
    </div>
  );
}

const sharedFrom = (d, issueDate) => ({
  courseName: d.courseName || "", courseNameAr: d.courseNameAr || "", batchName: d.batchName || "", batchNameAr: d.batchNameAr || "",
  startDate: toInputDate(d.startDate), endDate: toInputDate(d.endDate), issueDate,
});

// Everything about one batch. Remounted (key) when the batch changes.
function BatchCertificates({ batchId }) {
  // What a student needs for a certificate. "latest" lets the server pick the newest exam with marks.
  const [rules, setRules] = useState({ exam: "latest", minAttendance: "", feesPaid: false });
  const { data, loading, error, reload } = useFetch(`/certificates/batch/${batchId}?${new URLSearchParams(rules)}`);
  const [form, setForm] = useState(null);
  const [showGrade, setShowGrade] = useState(true);
  const [names, setNames] = useState({});
  const [picked, setPicked] = useState({});
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [preview, setPreview] = useState(null);
  const [edit, setEdit] = useState(null);
  const [printing, setPrinting] = useState([]);
  const sheets = useRef(null);
  const one = useRef(null);
  const say = (message, type = "success") => setToast({ message, type });
  const printAll = useReactToPrint({ contentRef: sheets, documentTitle: `Certificates ${data?.batch?.code || ""}`, pageStyle: CERT_PRINT_CSS, onAfterPrint: () => setPrinting([]) });
  const printOne = useReactToPrint({ contentRef: one, documentTitle: `Certificate ${preview?.certificateNo || ""}`, pageStyle: CERT_PRINT_CSS });

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return null;

  const exam = data.exam;
  const rule = (patch) => { setRules({ ...rules, exam, ...patch }); setPicked({}); };
  const shared = form || sharedFrom(data.defaults, todayStr());
  const nameOf = (r) => ({ ...r.names, ...names[r._id] });
  const setName = (r, k, v) => setNames((n) => ({ ...n, [r._id]: { ...n[r._id], [k]: v } }));
  const waiting = data.rows.filter((r) => !r.certificate);
  const eligible = waiting.filter((r) => r.passed);
  // A student who passed is ticked until the admin unticks them.
  const chosen = eligible.filter((r) => picked[r._id] !== false);
  const issued = [...data.rows.filter((r) => r.certificate).map((r) => r.certificate), ...data.others];
  const valid = issued.filter((c) => c.status === "Valid");

  const run = async (fn) => {
    setBusy(true);
    try {
      const r = await fn();
      say(r.data.message);
      await reload();
      return true;
    } catch (e) {
      say(errMsg(e), "error");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const issue = () => run(() => api.post(`/certificates/batch/${batchId}`, {
    ...shared, ...rules, exam, showGrade, students: chosen.map((r) => ({ enrollment: r._id, ...nameOf(r) })),
  }));
  const revoke = (c) => {
    if (c.status === "Valid" && !window.confirm(`Revoke the certificate of ${c.studentName}? Its QR code will stop working until you restore it.`)) return;
    run(() => api.put(`/certificates/${c._id}/status`, { status: c.status === "Valid" ? "Revoked" : "Valid" }));
  };
  const remove = (c) => {
    if (!window.confirm(`Delete the certificate of ${c.studentName}? A printed copy's QR code will never work again.`)) return;
    run(() => api.delete(`/certificates/${c._id}`));
  };
  const saveEdit = async () => { if (await run(() => api.put(`/certificates/${edit._id}`, edit))) setEdit(null); };
  const copy = async (c) => {
    try { await navigator.clipboard.writeText(certificateUrl(c.token)); say("Link copied"); } catch { say("Could not copy the link", "error"); }
  };
  const startPrint = () => { flushSync(() => setPrinting(valid)); printAll(); };
  const draft = (r) => ({ ...shared, ...nameOf(r), studentCode: r.student.studentId, gender: r.student.gender, division: exam && showGrade ? r.result?.division : "", certificateNo: "ABC-0000-0000", token: "preview" });

  return (
    <div className="space-y-5">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />

      <Card title="Give certificates">
        <div className="grid sm:grid-cols-2 gap-3 mb-4">
          <Field label="Who passed?" hint={exam ? "Only students with a Pass in this exam can get a certificate." : "Without an exam, only students marked Completed in the batch can get a certificate."}>
            <Select value={exam} onChange={(e) => rule({ exam: e.target.value })} placeholder="Students marked Completed" options={data.exams.map((x) => ({ value: x._id, label: `Passed: ${x.examName}` }))} />
          </Field>
          <Field label="Minimum attendance (%)" hint="Empty = attendance is not checked">
            <Input type="number" min="0" max="100" defaultValue={rules.minAttendance} onBlur={(e) => e.target.value !== rules.minAttendance && rule({ minAttendance: e.target.value })} />
          </Field>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={rules.feesPaid} onChange={(e) => rule({ feesPaid: e.target.checked })} /> Only students with no fee due
          </label>
          {exam && (
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={showGrade} onChange={(e) => setShowGrade(e.target.checked)} /> Show the exam grade on the certificate
            </label>
          )}
        </div>
        <SharedFields form={shared} set={setForm} />
      </Card>

      <Card padded={false} title={`Students waiting for a certificate (${waiting.length})`} actions={<Button size="sm" icon={Award} onClick={issue} loading={busy} disabled={!chosen.length || loading}>Issue {chosen.length || ""} certificate{chosen.length === 1 ? "" : "s"}</Button>}>
        {!waiting.length ? <Empty icon={Award} title={data.rows.length ? "Every student has a certificate" : "No students in this batch"} /> : (
          <div className="divide-y divide-gray-100">
            {waiting.map((r) => (
              <div key={r._id} className={`px-5 py-3 grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 items-center ${r.passed ? "" : "opacity-60"}`}>
                <label className="flex items-center gap-3 min-w-0">
                  <input type="checkbox" disabled={!r.passed} checked={r.passed && picked[r._id] !== false} onChange={(e) => setPicked((p) => ({ ...p, [r._id]: e.target.checked }))} aria-label={`Choose ${r.student.name}`} />
                  <Avatar src={r.student.photo} name={r.student.name} />
                  <span className="min-w-0">
                    <span className="block font-semibold text-sm text-gray-900 truncate">{r.student.name}</span>
                    <span className="flex flex-wrap items-center gap-1.5 text-xs text-gray-400"><span className="font-mono">{r.student.studentId}</span>
                      {r.passed ? <Badge color="green">Passed{r.result?.division ? `: ${r.result.division}` : ""}</Badge> : <Badge color="amber">{r.reason}</Badge>}
                      {r.attendance !== null && <span>Attendance {r.attendance}%</span>}{r.due > 0 && <span className="text-red-500">Due {money(r.due)}</span>}</span>
                  </span>
                </label>
                <Input disabled={!r.passed} value={nameOf(r).studentName} onChange={(e) => setName(r, "studentName", e.target.value)} aria-label="Name in English" placeholder="Name in English" />
                <Input {...arabic} disabled={!r.passed} value={nameOf(r).studentNameAr} onChange={(e) => setName(r, "studentNameAr", e.target.value)} aria-label="Name in Arabic" placeholder="الاسم بالعربية" />
                <Button size="sm" variant="ghost" icon={Eye} disabled={!r.passed} onClick={() => setPreview({ ...draft(r), draft: true })}>Preview</Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card padded={false} title={`Issued certificates (${issued.length})`} actions={valid.length > 0 && <Button size="sm" variant="secondary" icon={Printer} onClick={startPrint}>Print all {valid.length} / PDF</Button>}>
        {!issued.length ? <Empty icon={Award} title="No certificates yet" text="Certificates you issue appear here, ready to print." /> : (
          <div className="divide-y divide-gray-100">
            {issued.map((c) => (
              <div key={c._id} className="px-5 py-3 flex flex-wrap items-center gap-3 justify-between">
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-gray-900">{c.studentName} <span className="font-normal text-gray-500" {...arabic}>{c.studentNameAr}</span></p>
                  <p className="text-xs text-gray-400 font-mono">{c.certificateNo} · {c.studentCode} {c.status === "Revoked" && <Badge color="red">Revoked</Badge>}</p>
                </div>
                <div className="flex flex-wrap gap-1">
                  <Button size="sm" variant="ghost" icon={Eye} onClick={() => setPreview(c)}>View</Button>
                  <Button size="sm" variant="ghost" icon={Link2} onClick={() => copy(c)}>Copy link</Button>
                  <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEdit({ ...c, ...sharedFrom(c, toInputDate(c.issueDate)) })}>Edit</Button>
                  <Button size="sm" variant="ghost" icon={c.status === "Valid" ? Ban : RotateCcw} disabled={busy} onClick={() => revoke(c)}>{c.status === "Valid" ? "Revoke" : "Restore"}</Button>
                  <Button size="sm" variant="ghost" icon={Trash2} className="text-red-500" disabled={busy} onClick={() => remove(c)} title="Delete" aria-label="Delete" />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={!!preview} onClose={() => setPreview(null)} wide title={preview?.draft ? "Preview (not issued yet)" : preview?.certificateNo}
        footer={<><Button variant="secondary" onClick={() => setPreview(null)}>Close</Button>{!preview?.draft && <Button icon={Printer} onClick={() => printOne()}>Print / PDF</Button>}</>}>
        {preview && <CertificatePreview c={preview} sheetRef={one} />}
      </Modal>

      <Modal open={!!edit} onClose={() => setEdit(null)} wide title={`Edit ${edit?.certificateNo}`}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={saveEdit} loading={busy}>Save</Button></>}>
        {edit && (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Student name (English)" required><Input value={edit.studentName} onChange={(e) => setEdit({ ...edit, studentName: e.target.value })} /></Field>
              <Field label="Student name (Arabic)" required><Input {...arabic} value={edit.studentNameAr} onChange={(e) => setEdit({ ...edit, studentNameAr: e.target.value })} /></Field>
            </div>
            <SharedFields form={edit} set={setEdit} />
            <p className="text-xs text-gray-500">The certificate number and QR code stay the same.</p>
          </div>
        )}
      </Modal>

      {/* full-size sheets, only while printing the whole batch */}
      <div aria-hidden="true" style={{ position: "fixed", left: -20000, top: 0 }}>
        <div ref={sheets}>{printing.map((c) => <div key={c._id} className="cert-sheet"><BatchCertificate c={c} /></div>)}</div>
      </div>
    </div>
  );
}

// Certificates for the students who passed, batch by batch.
export default function Certificates() {
  const [params, setParams] = useSearchParams();
  const { courses, batches } = useCoursesAndBatches();
  const batch = params.get("batch") || "";
  const course = params.get("course") || (batches.find((b) => b._id === batch)?.course?._id ?? "");
  const choose = (next) => setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v)), { replace: true });
  return (
    <div className="max-w-7xl mx-auto">
      <PageHeader icon={Award} title="Certificates" subtitle="Arabic and English certificates for the students who passed, batch by batch." />
      <Card className="mb-5"><CourseBatchFilter course={course} batch={batch} onChange={choose} courses={courses} batches={batches} allowAllBatches={false} /></Card>
      {batch ? <BatchCertificates key={batch} batchId={batch} /> : <Card><Empty icon={Award} title="Choose a batch" text="Pick a course and batch to give certificates to its students." /></Card>}
    </div>
  );
}
