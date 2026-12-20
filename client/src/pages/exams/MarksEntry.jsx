import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PenLine, Save } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Select, Spinner, ErrorBox, Empty, Badge, useFetch, errMsg } from "../../components/ui";

export default function MarksEntry() {
  const [params, setParams] = useSearchParams();
  const exam = params.get("exam") || "";
  const batch = params.get("batch") || "";
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const exams = useFetch("/exams?active=1", { initial: [] });
  const examObj = (exams.data || []).find((x) => x._id === exam);
  const batches = useFetch(examObj ? `/batches?all=1&course=${examObj.course?._id}` : null, { initial: [] });
  const data = useFetch(exam ? `/exams/${exam}/students${batch ? `?batch=${batch}` : ""}` : null);
  useEffect(() => { setRows(data.data?.students || []); }, [data.data]);

  const setP = (k, v) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); if (k === "exam") p.delete("batch"); setParams(p); };
  const setMark = (i, j, v) => setRows((r) => r.map((s, a) => (a === i ? { ...s, marks: s.marks.map((m, b) => (b === j ? { ...m, obtainedMarks: v } : m)) } : s)));
  const subjects = data.data?.subjects || [];
  const allowed = examObj?.batches?.length ? (batches.data || []).filter((b) => examObj.batches.some((x) => x._id === b._id)) : batches.data || [];

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.post(`/exams/${exam}/results/save`, { students: rows.map((s) => ({ studentId: s.studentId, marks: s.marks.map((m) => ({ subjectId: m.subjectId, obtainedMarks: m.obtainedMarks })) })) });
      setToast({ message: res.data.message, type: "success" });
      data.reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={PenLine} title="Marks Entry" subtitle="An empty box is saved as absent for that subject." />
      <Card className="mb-5">
        <div className="grid sm:grid-cols-2 gap-3">
          <Select value={exam} onChange={(e) => setP("exam", e.target.value)} placeholder="Choose exam" options={(exams.data || []).map((x) => ({ value: x._id, label: `${x.course?.name} — ${x.examName}` }))} />
          <Select value={batch} onChange={(e) => setP("batch", e.target.value)} placeholder="All batches of the exam" options={allowed.map((b) => ({ value: b._id, label: `${b.name} (${b.code})` }))} />
        </div>
      </Card>
      {!exam ? null : data.loading ? <Spinner /> : data.error ? <ErrorBox error={data.error} onRetry={data.reload} /> : !subjects.length ? <Card><Empty title="This exam has no subjects" text="Add subjects from the Exams page." /></Card> : !rows.length ? <Card><Empty title="No students" /></Card> : (
        <>
          <Card padded={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-gray-500 uppercase text-left border-b border-gray-100">
                    <th className="px-3 py-3">Roll</th><th className="px-3 py-3">Student</th>
                    {subjects.map((s) => <th key={s._id} className="px-2 py-3 text-center whitespace-nowrap">{s.subjectName}<span className="block font-normal normal-case text-gray-400">{s.passMarks}/{s.fullMarks}</span>{s.fromQuiz && <span className="block font-normal normal-case text-emerald-600" title="Filled in from each student's lesson quiz points until you save: 1000 points = full marks">from quiz points (1000 = full)</span>}</th>)}
                    <th className="px-3 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((s, i) => {
                    const total = s.marks.reduce((t, m) => t + (Number(m.obtainedMarks) || 0), 0);
                    return (
                      <tr key={s.studentId} className="border-t border-gray-50">
                        <td className="px-3 py-2 text-gray-400 font-mono">{s.roll}</td>
                        <td className="px-3 py-2 whitespace-nowrap"><p className="font-semibold">{s.name}</p><p className="text-xs text-gray-400">{s.studentCode}{batch ? "" : ` · ${s.batchName}`} {s.saved && <Badge color="green">saved</Badge>}</p></td>
                        {s.marks.map((m, j) => {
                          const n = Number(m.obtainedMarks);
                          const bad = m.obtainedMarks !== "" && (n > m.fullMarks || n < 0);
                          const fail = m.obtainedMarks !== "" && n < m.passMarks;
                          return (
                            <td key={m.subjectId} className="px-2 py-2 text-center">
                              <input type="number" min="0" max={m.fullMarks} value={m.obtainedMarks} onChange={(e) => setMark(i, j, e.target.value)}
                                className={`w-16 px-2 py-1.5 rounded-lg border text-center ${bad ? "border-red-500 bg-red-50" : fail ? "border-amber-300 bg-amber-50" : "border-gray-200"}`} />
                              {m.quizPoints !== undefined && <span className="block text-[11px] text-emerald-600 mt-0.5">{m.quizPoints === null ? "no quiz taken" : `quiz: ${m.quizPoints} pts`}</span>}
                            </td>
                          );
                        })}
                        <td className="px-3 py-2 text-right font-bold">{total}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
          <div className="sticky bottom-4 mt-4 flex justify-end"><Button icon={Save} loading={saving} onClick={save} className="shadow-lg">Save marks</Button></div>
        </>
      )}
    </div>
  );
}
