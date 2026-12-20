import { useState } from "react";
import { Trophy, Users, ClipboardCheck } from "lucide-react";
import { PageHeader, Card, Select, Spinner, ErrorBox, Empty, StatCard, useFetch } from "../../components/ui";

// Admin: every student's lesson quiz points in a course. 1000 points give the
// full 10 quiz marks of the final exam (100 points = 1 mark).
export default function QuizPoints() {
  const [course, setCourse] = useState("");
  const { data, loading, error, reload } = useFetch(`/quizzes/points${course ? `?course=${course}` : ""}`);
  const students = data?.students || [];
  const quizzes = data?.quizzes || [];
  const full = data?.pointsForFull || 1000;
  const taking = students.filter((s) => s.taken > 0);
  const avg = taking.length ? Math.round((taking.reduce((t, s) => t + s.points, 0) / taking.length) * 10) / 10 : 0;

  return (
    <div className="max-w-6xl mx-auto">
      <PageHeader icon={Trophy} title="Quiz Points" subtitle={`Each right answer in a lesson quiz is 1 point. ${full} points give the full ${data?.examMarks || 10} quiz marks in the final exam (100 points = 1 mark).`} />
      <ErrorBox error={error} onRetry={reload} />
      {loading && !data ? <Spinner /> : !data?.courses?.length ? (
        <Card><Empty icon={ClipboardCheck} title="No lesson quizzes yet" text="Add a lesson quiz to a course video from Website Quizzes. Points show here once students take them." /></Card>
      ) : (
        <>
          <div className="mb-4 max-w-sm">
            <Select value={course || data.course || ""} onChange={(e) => setCourse(e.target.value)} options={data.courses.map((c) => ({ value: c._id, label: c.nameBn ? `${c.name} / ${c.nameBn}` : c.name }))} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
            <StatCard label="Students" value={students.length} icon={Users} />
            <StatCard label="Lesson quizzes" value={quizzes.length} icon={ClipboardCheck} tone="purple" />
            <StatCard label="Average points (who took any)" value={avg} icon={Trophy} tone="amber" />
          </div>
          <Card padded={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500 text-left">
                  <tr>
                    <th className="px-3 py-3">#</th>
                    <th className="px-3 py-3">Student</th>
                    {quizzes.map((q, i) => <th key={q._id} className="px-2 py-3 text-center whitespace-nowrap" title={q.title}>L{i + 1}<span className="block font-normal normal-case text-gray-400">/{q.totalMarks}</span></th>)}
                    <th className="px-3 py-3 min-w-[12rem]">Points / {full}</th>
                    <th className="px-3 py-3 text-right whitespace-nowrap">Exam marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {students.length === 0 ? (
                    <tr><td colSpan={quizzes.length + 4} className="px-3 py-8 text-center text-gray-500">No students in this course yet.</td></tr>
                  ) : students.map((s, i) => (
                    <tr key={String(s.student)}>
                      <td className="px-3 py-2 text-gray-400">{i + 1}</td>
                      <td className="px-3 py-2 whitespace-nowrap"><p className="font-semibold text-gray-900">{s.name}</p><p className="text-xs text-gray-400 font-mono">{s.code}</p></td>
                      {quizzes.map((q) => <td key={q._id} className="px-2 py-2 text-center">{s.scores[q._id] ?? <span className="text-gray-300">—</span>}</td>)}
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500" style={{ width: `${Math.min(100, (s.points / full) * 100)}%` }} /></div>
                          <span className="font-bold text-gray-900 w-10 text-right">{s.points}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right font-bold text-emerald-700">{s.marks} / {data.examMarks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <p className="mt-3 text-xs text-gray-500">L1, L2… are the lesson quizzes in video order. A dash means the student has not taken that quiz. To count the points in the final exam, add a subject named "Lesson Quiz" with 10 full marks; Marks Entry fills it in from these points.</p>
        </>
      )}
    </div>
  );
}
