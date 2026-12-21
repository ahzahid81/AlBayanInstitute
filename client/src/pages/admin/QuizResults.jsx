import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BarChart3 } from "lucide-react";
import { PageHeader, Spinner, ErrorBox, Table, StatCard, useFetch, fmtDateTime } from "../../components/ui";

// Admin: who took a quiz and their marks.
export default function QuizResults() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(`/quizzes/${id}/attempts`);
  const attempts = useMemo(() => data?.attempts || [], [data]);
  const avg = attempts.length ? (attempts.reduce((s, a) => s + a.score, 0) / attempts.length).toFixed(1) : "—";

  return (
    <div className="max-w-6xl mx-auto">
      <button onClick={() => navigate("/admin/quizzes")} className="mb-3 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800"><ArrowLeft className="w-4 h-4" />Quizzes</button>
      <PageHeader icon={BarChart3} title={`${data?.quiz?.title || "Quiz"} · Results`} subtitle={data?.quiz ? `${data.quiz.totalMarks} marks` : ""} />
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Spinner /> : (
        <>
          <div className="grid grid-cols-2 gap-3 mb-5">
            <StatCard label="Taken" value={attempts.length} icon={BarChart3} />
            <StatCard label="Average score" value={avg} icon={BarChart3} tone="amber" />
          </div>
          <Table
            rows={attempts}
            empty="Nobody has taken this quiz yet."
            columns={[
              { key: "student", label: "Student", render: (a) => <div><p className="font-semibold text-gray-900">{a.studentName}</p><p className="text-xs text-gray-500">{a.studentCode}</p></div> },
              { key: "score", label: "Score", render: (a) => <span className="font-semibold">{a.score} / {a.totalMarks}</span> },
              { key: "date", label: "Submitted", render: (a) => fmtDateTime(a.submittedAt) },
            ]}
          />
        </>
      )}
    </div>
  );
}
