import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BarChart3, Award, ExternalLink } from "lucide-react";
import { PageHeader, Badge, Spinner, ErrorBox, Table, StatCard, Tabs, useFetch, fmtDateTime } from "../../components/ui";

// Admin: who took a quiz, their marks, and the certificates given.
export default function QuizResults() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [filter, setFilter] = useState("all");
  const { data, loading, error, reload } = useFetch(`/quizzes/${id}/attempts`);
  const attempts = useMemo(() => data?.attempts || [], [data]);
  const rows = filter === "passed" ? attempts.filter((a) => a.passed) : filter === "failed" ? attempts.filter((a) => !a.passed) : attempts;
  const passed = attempts.filter((a) => a.passed).length;
  const avg = attempts.length ? (attempts.reduce((s, a) => s + a.score, 0) / attempts.length).toFixed(1) : "—";

  return (
    <div className="max-w-6xl mx-auto">
      <button onClick={() => navigate("/admin/quizzes")} className="mb-3 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800"><ArrowLeft className="w-4 h-4" />Quizzes</button>
      <PageHeader icon={BarChart3} title={`${data?.quiz?.title || "Quiz"} · Results`} subtitle={data?.quiz ? `${data.quiz.totalMarks} marks · certificate at ${data.quiz.passMark}+` : ""} />
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Spinner /> : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
            <StatCard label="Taken" value={attempts.length} icon={BarChart3} />
            <StatCard label="Certificates" value={passed} icon={Award} tone="green" />
            <StatCard label="Average score" value={avg} icon={BarChart3} tone="amber" />
          </div>
          <div className="mb-4"><Tabs value={filter} onChange={setFilter} tabs={[{ value: "all", label: "All" }, { value: "passed", label: "Got certificate" }, { value: "failed", label: "Below pass mark" }]} /></div>
          <Table
            rows={rows}
            empty="Nobody has taken this quiz yet."
            columns={[
              { key: "student", label: "Student", render: (a) => <div><p className="font-semibold text-gray-900">{a.studentName}</p><p className="text-xs text-gray-500">{a.studentCode}</p></div> },
              { key: "score", label: "Score", render: (a) => <span className="font-semibold">{a.score} / {a.totalMarks}</span> },
              { key: "result", label: "Result", render: (a) => (a.passed ? <Badge color="green">Certificate</Badge> : <Badge color="gray">Below {a.passMark}</Badge>) },
              { key: "cert", label: "Certificate No", render: (a) => (a.certificateNo ? <a href={`/certificate/verify/${a.certificateNo}`} target="_blank" rel="noreferrer" className="font-mono text-xs text-indigo-600 inline-flex items-center gap-1">{a.certificateNo}<ExternalLink className="w-3 h-3" /></a> : "—") },
              { key: "date", label: "Submitted", render: (a) => fmtDateTime(a.submittedAt) },
            ]}
          />
        </>
      )}
    </div>
  );
}
