import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BarChart3, Download, Printer, Eye, EyeOff, FileText, Pencil, Trash2 } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Select, Spinner, ErrorBox, Empty, StatusBadge, StatCard, useFetch, errMsg, currentUser } from "../../components/ui";

export default function ExamResults() {
  const [params, setParams] = useSearchParams();
  const exam = params.get("exam") || "";
  const batch = params.get("batch") || "";
  const [toast, setToast] = useState(null);
  const isAdmin = currentUser().role === "admin";
  const exams = useFetch("/exams", { initial: [] });
  const examObj = (exams.data || []).find((x) => x._id === exam);
  const batches = useFetch(examObj ? `/batches?all=1&course=${examObj.course?._id}` : null, { initial: [] });
  const data = useFetch(exam ? `/exams/${exam}/results${batch ? `?batch=${batch}` : ""}` : null);
  const setP = (k, v) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); if (k === "exam") p.delete("batch"); setParams(p); };
  const results = data.data?.results || [];
  const subjects = data.data?.subjects || [];
  const published = results.length > 0 && results.every((r) => r.resultPublished);

  const publish = async (flag) => {
    try { const r = await api.post(`/exams/${exam}/results/publish`, { published: flag, batch }); setToast({ message: r.data.message, type: "success" }); data.reload(); } catch (e) { setToast({ message: errMsg(e), type: "error" }); }
  };

  const remove = async (r) => {
    if (!window.confirm(`Delete the result of ${r.studentName}? The marks are removed and can be entered again.`)) return;
    try { const res = await api.delete(`/exams/${exam}/results/${r._id}`); setToast({ message: res.data.message, type: "success" }); data.reload(); } catch (e) { setToast({ message: errMsg(e), type: "error" }); }
  };

  const exportXlsx = async () => {
    try {
      const r = await api.get(`/exams/${exam}/results/export${batch ? `?batch=${batch}` : ""}`, { responseType: "blob" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(r.data);
      a.download = `${examObj?.examName || "Result"}.xlsx`;
      a.click();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    }
  };

  const pass = results.filter((r) => r.status === "Pass").length;
  const absent = results.filter((r) => r.status === "Absent").length;

  return (
    <div className="max-w-7xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={BarChart3} title="Exam Results" actions={exam && results.length > 0 && <>
        <Button variant="secondary" icon={Download} onClick={exportXlsx}>Excel</Button>
        <Button variant="secondary" icon={Printer} onClick={() => window.print()}>Print sheet</Button>
        {isAdmin && (published ? <Button variant="secondary" icon={EyeOff} onClick={() => publish(false)}>Unpublish</Button> : <Button icon={Eye} onClick={() => publish(true)}>Publish to portal</Button>)}
      </>} />
      <Card className="mb-5 print:hidden">
        <div className="grid sm:grid-cols-2 gap-3">
          <Select value={exam} onChange={(e) => setP("exam", e.target.value)} placeholder="Choose exam" options={(exams.data || []).map((x) => ({ value: x._id, label: `${x.course?.name} — ${x.examName}` }))} />
          <Select value={batch} onChange={(e) => setP("batch", e.target.value)} placeholder="All batches" options={(batches.data || []).map((b) => ({ value: b._id, label: `${b.name} (${b.code})` }))} />
        </div>
      </Card>
      {!exam ? null : data.loading ? <Spinner /> : data.error ? <ErrorBox error={data.error} /> : !results.length ? <Card><Empty title="No results yet" text="Enter marks first." /></Card> : (
        <>
          <div className="grid sm:grid-cols-4 gap-4 mb-5 print:hidden">
            <StatCard label="Students" value={results.length} />
            <StatCard label="Passed" value={pass} tone="green" sub={`${Math.round((pass / results.length) * 100)}%`} />
            <StatCard label="Failed" value={results.length - pass - absent} tone="red" />
            <StatCard label="Absent" value={absent} tone="amber" />
          </div>
          <div className="hidden print:block text-center mb-3">
            <p className="text-xl font-bold">Al Bayan Institute</p>
            <p className="font-semibold">{data.data.exam.examName} — {data.data.exam.course?.name} · Result Sheet</p>
          </div>
          <Card padded={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-gray-500 uppercase text-left border-b border-gray-100">
                    <th className="px-3 py-3">Pos</th><th className="px-3 py-3">Student</th>
                    {subjects.map((s) => <th key={s._id} className="px-2 py-3 text-center">{s.subjectName}</th>)}
                    <th className="px-3 py-3 text-right">Total</th><th className="px-3 py-3 text-right">%</th><th className="px-3 py-3">GPA</th><th className="px-3 py-3">Result</th><th className="print:hidden" />
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => {
                    const em = Object.fromEntries((r.entries || []).map((e) => [String(e.subject), e]));
                    return (
                      <tr key={r._id} className="border-t border-gray-50">
                        <td className="px-3 py-2 font-bold">{r.position}</td>
                        <td className="px-3 py-2 whitespace-nowrap"><p className="font-semibold">{r.studentName}</p><p className="text-xs text-gray-400">{r.studentId} · {r.batchName}</p></td>
                        {subjects.map((s) => { const e = em[s._id]; return <td key={s._id} className={`px-2 py-2 text-center ${e?.status === "Fail" ? "text-red-600 font-semibold" : ""}`}>{!e ? "—" : e.status === "Absent" ? "Abs" : e.obtainedMarks}</td>; })}
                        <td className="px-3 py-2 text-right font-semibold">{r.totalObtained}/{r.totalFullMarks}</td>
                        <td className="px-3 py-2 text-right">{r.percentage}%</td>
                        <td className="px-3 py-2">{Number(r.gpa || 0).toFixed(2)} <span className="text-xs text-gray-500">{r.grade}</span></td>
                        <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
                        <td className="px-3 py-2 text-right whitespace-nowrap print:hidden"><Link to={`/exams/${exam}/report-card/${r.student?._id || r.student}`}><Button size="sm" variant="ghost" icon={FileText}>Card</Button></Link>{isAdmin && <><Link to={`/exams/marks?exam=${exam}${r.batch ? `&batch=${r.batch}` : ""}`}><Button size="sm" variant="ghost" icon={Pencil} title="Edit marks" /></Link><Button size="sm" variant="ghost" icon={Trash2} title="Delete result" className="text-red-500" onClick={() => remove(r)} /></>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
