import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BarChart3, RotateCcw } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Spinner, ErrorBox, Table, StatCard, Badge, Button, Modal, useFetch, fmtDateTime, errMsg } from "../../components/ui";

// Admin: who took a quiz and their marks. "Give another try" is for a student
// whose quiz was cut short (a call, no internet, a dead phone).
export default function QuizResults() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(`/quizzes/${id}/attempts`);
  const attempts = useMemo(() => data?.attempts || [], [data]);
  const taken = attempts.filter((a) => a.status !== "InProgress");
  const avg = taken.length ? (taken.reduce((s, a) => s + a.score, 0) / taken.length).toFixed(1) : "—";
  const [retry, setRetry] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  const giveRetry = async () => {
    setBusy(true);
    try {
      const r = await api.post(`/quizzes/${id}/attempts/${retry._id}/retry`);
      setToast({ message: r.data.message, type: "success" });
      setRetry(null);
      reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <button onClick={() => navigate("/admin/quizzes")} className="mb-3 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800"><ArrowLeft className="w-4 h-4" />Quizzes</button>
      <PageHeader icon={BarChart3} title={`${data?.quiz?.title || "Quiz"} · Results`} subtitle={data?.quiz ? `${data.quiz.totalMarks} marks` : ""} />
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Spinner /> : (
        <>
          <div className="grid grid-cols-2 gap-3 mb-5">
            <StatCard label="Taken" value={taken.length} icon={BarChart3} />
            <StatCard label="Average score" value={avg} icon={BarChart3} tone="amber" />
          </div>
          <Table
            rows={attempts}
            empty="Nobody has taken this quiz yet."
            columns={[
              { key: "student", label: "Student", render: (a) => <div><p className="font-semibold text-gray-900">{a.studentName}</p><p className="text-xs text-gray-500">{a.studentCode}</p></div> },
              { key: "score", label: "Score", render: (a) => (a.status === "InProgress" ? <Badge color="amber">Not finished</Badge> : <span className="font-semibold">{a.score} / {a.totalMarks}</span>) },
              { key: "date", label: "Submitted", render: (a) => fmtDateTime(a.submittedAt) },
              { key: "retry", label: "", className: "text-right", render: (a) => <Button variant="secondary" size="sm" icon={RotateCcw} onClick={() => setRetry(a)}>Give another try</Button> },
            ]}
          />
        </>
      )}
      <Modal open={!!retry} onClose={() => setRetry(null)} title="Give another try" footer={<><Button variant="secondary" onClick={() => setRetry(null)}>Cancel</Button><Button icon={RotateCcw} loading={busy} onClick={giveRetry}>Give another try</Button></>}>
        <p className="text-sm text-gray-600"><b className="text-gray-900">{retry?.studentName}</b> can take this quiz once more, with new questions. {retry?.status === "InProgress" ? "The unfinished quiz" : `The current result (${retry?.score} / ${retry?.totalMarks})`} will no longer count.</p>
      </Modal>
    </div>
  );
}
