import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Plus, Pencil, Trash2, ListChecks, PenLine, BarChart3, IdCard, ScanLine, Save, X } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { invalidate } from "../../services/resources";
import { PageHeader, Card, Button, Badge, Modal, Field, Input, Select, Spinner, Empty, ErrorBox, useFetch, fmtDate, errMsg, toInputDate, MONTHS, currentUser, cx, statusLabel } from "../../components/ui";

const EMPTY = { examName: "", course: "", batches: [], academicSession: String(new Date().getFullYear()), startDate: "", endDate: "", attendanceDays: 1, resultPublishDate: "", requiredFees: [], isActive: true, remarks: "" };

export default function Exams() {
  const navigate = useNavigate();
  const isAdmin = currentUser().role === "admin";
  const [toast, setToast] = useState(null);
  const [edit, setEdit] = useState(null);
  const [subjects, setSubjects] = useState(null);
  const [busy, setBusy] = useState(false);
  const exams = useFetch("/exams", { initial: [] });
  const courses = useFetch("/courses?all=1", { initial: [] });
  const cats = useFetch("/fees/categories?active=1", { initial: [] });
  const say = (message, type = "success") => setToast({ message, type });

  const save = async () => {
    setBusy(true);
    try {
      const body = { ...edit, batches: edit.batches, requiredFees: edit.requiredFees.filter((r) => r.feeCategory) };
      if (edit._id) await api.put(`/exams/${edit._id}`, body);
      else await api.post("/exams", body);
      say("Exam saved");
      setEdit(null);
      exams.reload();
      invalidate.exams();
    } catch (e) {
      say(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (x) => {
    if (!window.confirm(`Delete ${x.examName}?`)) return;
    try { await api.delete(`/exams/${x._id}`); exams.reload(); invalidate.exams(); } catch (e) { say(errMsg(e), "error"); }
  };

  const openSubjects = async (x) => {
    try { const r = await api.get(`/exams/${x._id}/subjects`); setSubjects({ exam: x, list: r.data.length ? r.data : [{ subjectName: "", fullMarks: 100, passMarks: 33 }] }); } catch (e) { say(errMsg(e), "error"); }
  };
  const saveSubjects = async () => {
    setBusy(true);
    try { await api.post(`/exams/${subjects.exam._id}/subjects/bulk`, { subjects: subjects.list }); say("Subjects saved"); setSubjects(null); } catch (e) { say(errMsg(e), "error"); } finally { setBusy(false); }
  };

  const openEdit = (x) => setEdit(x ? {
    ...EMPTY, ...x, course: x.course?._id || x.course, batches: (x.batches || []).map((b) => b._id || b),
    startDate: toInputDate(x.startDate), endDate: toInputDate(x.endDate), resultPublishDate: toInputDate(x.resultPublishDate),
    requiredFees: (x.requiredFees || []).map((r) => ({ feeCategory: r.feeCategory?._id || r.feeCategory, monthUpTo: r.monthUpTo || "", year: r.year || "" })),
  } : { ...EMPTY });

  const courseObj = (courses.data || []).find((c) => c._id === edit?.course);
  const catType = (id) => (cats.data || []).find((c) => c._id === id)?.feeType;

  return (
    <div className="max-w-7xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={FileText} title="Exams" subtitle="Each exam belongs to a course, for all of its batches or only some." actions={isAdmin && <Button icon={Plus} onClick={() => openEdit(null)}>New exam</Button>} />
      <ErrorBox error={exams.error} onRetry={exams.reload} />
      {exams.loading ? <Spinner /> : !(exams.data || []).length ? <Card><Empty icon={FileText} title="No exams yet" /></Card> : (
        <div className="grid lg:grid-cols-2 gap-4">
          {exams.data.map((x) => (
            <Card key={x._id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-indigo-600">{x.course?.name}</p>
                  <h3 className="text-lg font-bold text-gray-900">{x.examName}</h3>
                  <p className="text-xs text-gray-400 font-mono">{x.examCode}</p>
                </div>
                <div className="flex flex-col items-end gap-1">{x.isActive ? <Badge color="green">Active</Badge> : <Badge>Off</Badge>}<span className="text-xs text-gray-500">{fmtDate(x.startDate)}</span></div>
              </div>
              <p className="text-sm text-gray-600 mt-2">Batches: {x.batches?.length ? x.batches.map((b) => b.name).join(", ") : "all batches"}</p>
              {x.requiredFees?.length > 0 && <p className="text-xs text-gray-500 mt-1">Admit card needs: {x.requiredFees.map((r) => `${r.feeCategory?.name}${r.monthUpTo ? ` up to ${MONTHS[r.monthUpTo - 1]}` : ""}`).join(", ")}</p>}
              <div className="flex flex-wrap gap-2 mt-4">
                {isAdmin && <Button size="sm" variant="soft" icon={ListChecks} onClick={() => openSubjects(x)}>Subjects</Button>}
                <Button size="sm" variant="soft" icon={PenLine} onClick={() => navigate(`/exams/marks?exam=${x._id}`)}>Marks</Button>
                <Button size="sm" variant="soft" icon={BarChart3} onClick={() => navigate(`/exams/results?exam=${x._id}`)}>Results</Button>
                <Button size="sm" variant="soft" icon={IdCard} onClick={() => navigate(`/exams/admit-cards?exam=${x._id}`)}>Admit cards</Button>
                <Button size="sm" variant="soft" icon={ScanLine} onClick={() => navigate(`/exam/attendance?exam=${x._id}`)}>Attendance</Button>
                {isAdmin && <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openEdit(x)} />}
                {isAdmin && <Button size="sm" variant="ghost" icon={Trash2} className="text-red-500" onClick={() => remove(x)} />}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal wide open={!!edit} onClose={() => setEdit(null)} title={edit?._id ? "Edit exam" : "New exam"}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button icon={Save} loading={busy} onClick={save}>Save</Button></>}>
        {edit && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Exam name" required><Input value={edit.examName} onChange={(e) => setEdit((x) => ({ ...x, examName: e.target.value }))} placeholder="Mid-term exam" /></Field>
              <Field label="Course" required><Select value={edit.course} disabled={!!edit._id} onChange={(e) => setEdit((x) => ({ ...x, course: e.target.value, batches: [] }))} placeholder="Choose" options={(courses.data || []).map((c) => ({ value: c._id, label: c.name }))} /></Field>
            </div>
            {courseObj && (
              <Field label="Batches" hint="None selected = every batch of the course">
                <div className="flex flex-wrap gap-2">
                  {(courseObj.batches || []).map((b) => (
                    <button type="button" key={b._id} onClick={() => setEdit((x) => ({ ...x, batches: x.batches.includes(b._id) ? x.batches.filter((y) => y !== b._id) : [...x.batches, b._id] }))}
                      className={cx("px-3 py-1.5 rounded-xl text-sm border", edit.batches.includes(b._id) ? "bg-indigo-600 text-white border-indigo-600" : "bg-white border-gray-200")}>{b.name} <span className="opacity-60">{statusLabel(b.status)}</span></button>
                  ))}
                </div>
              </Field>
            )}
            <div className="grid sm:grid-cols-4 gap-3">
              <Field label="Start date"><Input type="date" value={edit.startDate} onChange={(e) => setEdit((x) => ({ ...x, startDate: e.target.value }))} /></Field>
              <Field label="End date"><Input type="date" value={edit.endDate} onChange={(e) => setEdit((x) => ({ ...x, endDate: e.target.value }))} /></Field>
              <Field label="Exam days" hint="For attendance"><Input type="number" min="1" max="30" value={edit.attendanceDays} onChange={(e) => setEdit((x) => ({ ...x, attendanceDays: e.target.value }))} /></Field>
              <Field label="Session"><Input value={edit.academicSession} onChange={(e) => setEdit((x) => ({ ...x, academicSession: e.target.value }))} /></Field>
            </div>
            <Field label="Fees needed for the admit card" hint="Monthly fees: every month up to the one you pick must be paid. Empty month = up to the exam month.">
              <div className="space-y-2">
                {edit.requiredFees.map((r, i) => (
                  <div key={i} className="flex gap-2">
                    <Select value={r.feeCategory} onChange={(e) => setEdit((x) => ({ ...x, requiredFees: x.requiredFees.map((y, j) => (j === i ? { ...y, feeCategory: e.target.value } : y)) }))} placeholder="Fee" options={(cats.data || []).map((c) => ({ value: c._id, label: c.name }))} />
                    {catType(r.feeCategory) !== "One Time" && <>
                      <Select value={r.monthUpTo} onChange={(e) => setEdit((x) => ({ ...x, requiredFees: x.requiredFees.map((y, j) => (j === i ? { ...y, monthUpTo: e.target.value } : y)) }))} placeholder="Up to exam month" options={MONTHS.map((m, k) => ({ value: k + 1, label: `Up to ${m}` }))} />
                      <Input className="w-28" placeholder="Year" value={r.year} onChange={(e) => setEdit((x) => ({ ...x, requiredFees: x.requiredFees.map((y, j) => (j === i ? { ...y, year: e.target.value } : y)) }))} />
                    </>}
                    <Button variant="ghost" icon={X} onClick={() => setEdit((x) => ({ ...x, requiredFees: x.requiredFees.filter((_, j) => j !== i) }))} />
                  </div>
                ))}
                <Button size="sm" variant="secondary" icon={Plus} onClick={() => setEdit((x) => ({ ...x, requiredFees: [...x.requiredFees, { feeCategory: "", monthUpTo: "", year: "" }] }))}>Add fee</Button>
              </div>
            </Field>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Result publish date"><Input type="date" value={edit.resultPublishDate} onChange={(e) => setEdit((x) => ({ ...x, resultPublishDate: e.target.value }))} /></Field>
              <label className="flex items-center gap-2 text-sm mt-6"><input type="checkbox" className="accent-indigo-600" checked={edit.isActive} onChange={(e) => setEdit((x) => ({ ...x, isActive: e.target.checked }))} /> Active</label>
            </div>
            {!edit._id && <p className="text-xs text-gray-500">Subjects start with the course's subject list. You can change them after saving.</p>}
          </div>
        )}
      </Modal>

      <Modal open={!!subjects} onClose={() => setSubjects(null)} title={`Subjects · ${subjects?.exam?.examName || ""}`} wide
        footer={<><Button variant="secondary" onClick={() => setSubjects(null)}>Cancel</Button><Button icon={Save} loading={busy} onClick={saveSubjects}>Save subjects</Button></>}>
        {subjects && (
          <div className="space-y-2">
            <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-gray-500"><span className="col-span-6">Subject</span><span className="col-span-2">Full marks</span><span className="col-span-2">Pass marks</span></div>
            {subjects.list.map((s, i) => (
              <div key={s._id || i} className="grid grid-cols-12 gap-2">
                <Input className="col-span-6" value={s.subjectName} onChange={(e) => setSubjects((x) => ({ ...x, list: x.list.map((y, j) => (j === i ? { ...y, subjectName: e.target.value } : y)) }))} />
                <Input className="col-span-2" type="number" value={s.fullMarks} onChange={(e) => setSubjects((x) => ({ ...x, list: x.list.map((y, j) => (j === i ? { ...y, fullMarks: e.target.value } : y)) }))} />
                <Input className="col-span-2" type="number" value={s.passMarks} onChange={(e) => setSubjects((x) => ({ ...x, list: x.list.map((y, j) => (j === i ? { ...y, passMarks: e.target.value } : y)) }))} />
                <Button className="col-span-2" variant="ghost" icon={Trash2} onClick={() => setSubjects((x) => ({ ...x, list: x.list.filter((_, j) => j !== i) }))} />
              </div>
            ))}
            <Button size="sm" variant="secondary" icon={Plus} onClick={() => setSubjects((x) => ({ ...x, list: [...x.list, { subjectName: "", fullMarks: 100, passMarks: 33 }] }))}>Add subject</Button>
            <p className="text-xs text-amber-700">Removing a subject that already has marks removes those marks from new saves.</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
