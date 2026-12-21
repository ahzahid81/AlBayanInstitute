import { useRef } from "react";
import { useReactToPrint } from "react-to-print";
import { Printer, Download, CalendarCheck, Star, NotebookPen, GraduationCap } from "lucide-react";
import { Button, fmtDate, fileUrl } from "./ui";
import { bnNum } from "../lib/bangla";

const logo = "/AlBayanLogo.png";

const PRINT_CSS = `
@page { size: A4; margin: 10mm; }
@media print {
  html, body { background: #fff !important; }
  .progress-report { box-shadow: none !important; max-width: none !important; }
  .progress-report * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .pr-section { break-inside: avoid; }
}
`;

const tone = (p) => (p >= 80 ? "text-emerald-700" : p >= 60 ? "text-amber-600" : "text-red-600");

function Section({ title, icon: Icon, children, note }) {
  return (
    <section className="pr-section mt-5">
      <div className="flex items-center gap-2 border-b-2 border-indigo-600 pb-1 mb-2">
        <Icon className="w-4 h-4 text-indigo-600" />
        <h3 className="text-sm font-bold uppercase tracking-wide text-indigo-800">{title}</h3>
        {note && <span className="ml-auto text-[11px] text-gray-500">{note}</span>}
      </div>
      {children}
    </section>
  );
}

function Tile({ label, value, sub, icon: Icon }) {
  return (
    <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 uppercase tracking-wide"><Icon className="w-3.5 h-3.5" />{label}</p>
      <p className="text-2xl font-black text-gray-900 leading-tight mt-0.5">{value}</p>
      {sub && <p className="text-[11px] text-gray-500">{sub}</p>}
    </div>
  );
}

const TH = "font-semibold text-gray-600 px-2 py-1.5 bg-gray-50 border-b border-gray-200";
const TD = "px-2 py-1.5 border-b border-gray-100 align-top";
const None = ({ children }) => <p className="text-sm text-gray-500 italic py-2">{children}</p>;

// The printable report itself.
export function ProgressReportSheet({ data }) {
  const { student: s, enrollments, attendance, quiz, homework, exams, examSummary } = data;
  return (
    <div className="progress-report bg-white shadow-xl mx-auto w-full max-w-[210mm] overflow-hidden text-gray-800">
      <div className="relative bg-gradient-to-r from-[#3B0A0D] via-[#B82025] to-[#3B0A0D] text-white px-6 py-4 overflow-hidden">
        <div className="pointer-events-none absolute -top-14 -left-14 w-44 h-44 bg-white/5 rounded-full" />
        <div className="pointer-events-none absolute -bottom-16 -right-14 w-52 h-52 bg-white/5 rounded-full" />
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[3px] bg-gradient-to-r from-transparent via-yellow-400 to-transparent" />
        <div className="relative flex items-center justify-center gap-4">
          <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg ring-4 ring-yellow-400/40">
            <img src={logo} alt="Al Bayan Institute logo" className="w-12 h-12 object-contain" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-black uppercase tracking-wide">Al Bayan Institute</h1>
            <p className="text-[12px] text-yellow-300 font-semibold tracking-wide">Learn Arabic and Islamic Shariah</p>
          </div>
        </div>
      </div>
      <div className="bg-indigo-50 border-b border-indigo-100 text-center py-1.5">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-indigo-800">Student Progress Report</p>
      </div>

      <div className="px-6 py-4">
        <div className="flex items-center gap-4">
          {s.photo ? <img src={fileUrl(s.photo)} alt="" className="w-20 h-20 rounded-xl object-cover ring-2 ring-indigo-100" /> : <div className="w-20 h-20 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-3xl font-bold">{s.name?.[0]}</div>}
          <div className="flex-1 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
            <p className="col-span-2 text-xl font-bold text-gray-900 leading-tight">{s.name}{s.nameBn ? <span className="text-base font-semibold text-gray-500"> · {s.nameBn}</span> : null}</p>
            <p><span className="text-gray-500">Student ID:</span> <span className="font-mono font-semibold text-indigo-700">{s.studentId}</span></p>
            <p><span className="text-gray-500">Mobile:</span> {s.mobile}</p>
            {s.fatherName && <p><span className="text-gray-500">Father:</span> {s.fatherName}</p>}
            <p><span className="text-gray-500">Admitted:</span> {fmtDate(s.admissionDate)}</p>
            <p><span className="text-gray-500">Report date:</span> {fmtDate(data.generatedAt)}</p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2.5 mt-4">
          <Tile icon={CalendarCheck} label="Attendance" value={<span className={attendance.total ? tone(attendance.percentage) : ""}>{attendance.total ? `${attendance.percentage}%` : "—"}</span>} sub={`${attendance.present + attendance.late} of ${attendance.total} classes`} />
          <Tile icon={Star} label="Quiz points" value={quiz.totalPoints} sub={quiz.courses.length ? `${Math.round(quiz.courses.reduce((t, c) => t + c.marks, 0) * 100) / 100} exam marks` : "No quizzes yet"} />
          <Tile icon={NotebookPen} label="Homework" value={homework.total} sub="given since joining" />
          <Tile icon={GraduationCap} label="Exams" value={examSummary.count ? `${examSummary.averagePercentage}%` : "—"} sub={examSummary.count ? `average of ${examSummary.count} exam${examSummary.count > 1 ? "s" : ""}` : "No published results"} />
        </div>

        <Section title="Courses and attendance" icon={CalendarCheck}>
          {enrollments.length ? (
            <table className="w-full text-[13px]">
              <thead><tr><th className={`${TH} text-left`}>Course / batch</th><th className={`${TH} text-left`}>Roll</th><th className={`${TH} text-left`}>Status</th><th className={`${TH} text-center`}>Present</th><th className={`${TH} text-center`}>Late</th><th className={`${TH} text-center`}>Absent</th><th className={`${TH} text-center`}>Leave</th><th className={`${TH} text-right`}>Attendance</th></tr></thead>
              <tbody>
                {enrollments.map((e) => (
                  <tr key={e._id}>
                    <td className={TD}><p className="font-semibold">{e.course}</p><p className="text-[11px] text-gray-500">{e.batch}{e.batchCode ? ` (${e.batchCode})` : ""} · since {fmtDate(e.enrollDate)}</p></td>
                    <td className={TD}>{e.roll || "—"}</td>
                    <td className={TD}>{e.status}</td>
                    <td className={`${TD} text-center`}>{e.attendance.present}</td>
                    <td className={`${TD} text-center`}>{e.attendance.late}</td>
                    <td className={`${TD} text-center`}>{e.attendance.absent}</td>
                    <td className={`${TD} text-center`}>{e.attendance.leave}</td>
                    <td className={`${TD} text-right font-bold ${e.attendance.total ? tone(e.attendance.percentage) : "text-gray-400"}`}>{e.attendance.total ? `${e.attendance.percentage}%` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <None>Not enrolled in any course yet.</None>}
        </Section>

        <Section title="Lesson quiz points" icon={Star} note={`${quiz.pointsForFull} points = ${quiz.examMarks} final-exam marks`}>
          {quiz.courses.length ? quiz.courses.map((c) => (
            <div key={c._id} className="mb-3 last:mb-0">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[13px] font-semibold">{c.name}{c.nameBn ? ` · ${c.nameBn}` : ""}</p>
                <p className="text-[13px]"><span className="font-bold text-gray-900">{c.points}</span><span className="text-gray-500"> / {quiz.pointsForFull} points · </span><span className="font-bold text-emerald-700">{c.marks}</span><span className="text-gray-500"> / {quiz.examMarks} marks</span></p>
              </div>
              <div className="mt-1 h-2 rounded-full bg-gray-100 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500" style={{ width: `${Math.min(100, (c.points / quiz.pointsForFull) * 100)}%` }} /></div>
              {c.quizzes.length > 0 && (
                <table className="w-full text-[12px] mt-1.5">
                  <tbody>
                    {c.quizzes.map((q, i) => (
                      <tr key={q._id}>
                        <td className={`${TD} w-14 text-gray-500`}>পাঠ {bnNum(i + 1)}</td>
                        <td className={TD}>{q.title}</td>
                        <td className={`${TD} text-right whitespace-nowrap ${q.score !== null ? "font-semibold text-emerald-700" : "text-gray-400"}`}>{q.score !== null ? `${q.score} / ${q.totalMarks}` : "Not taken"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )) : <None>No lesson quizzes in this student's courses yet.</None>}
        </Section>

        <Section title="Exam marks" icon={GraduationCap}>
          {exams.length ? exams.map((x) => (
            <div key={x._id} className="mb-3 last:mb-0">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[13px] font-semibold">{x.examName}{x.course ? <span className="font-normal text-gray-500"> · {x.course}</span> : null}</p>
                <p className="text-[13px]"><span className="font-bold">{x.totalObtained}</span><span className="text-gray-500"> / {x.totalFullMarks} · </span><span className={`font-bold ${x.status === "Pass" ? "text-emerald-700" : "text-red-600"}`}>{x.status === "Absent" ? "Absent" : `${x.percentage}% · ${x.grade || "—"}`}</span></p>
              </div>
              <table className="w-full text-[12px] mt-1">
                <thead><tr><th className={`${TH} text-left`}>Subject</th><th className={`${TH} text-center`}>Full marks</th><th className={`${TH} text-center`}>Obtained</th><th className={`${TH} text-right`}>Grade</th></tr></thead>
                <tbody>
                  {x.entries.map((e, i) => (
                    <tr key={i}>
                      <td className={TD}>{e.subjectName}</td>
                      <td className={`${TD} text-center`}>{e.fullMarks}</td>
                      <td className={`${TD} text-center font-semibold`}>{e.status === "Absent" ? "Abs" : e.obtainedMarks}</td>
                      <td className={`${TD} text-right`}>{e.grade || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )) : <None>No published exam results yet.</None>}
        </Section>

        <Section title="Homework" icon={NotebookPen} note={homework.total > homework.items.length ? `latest ${homework.items.length} of ${homework.total}` : null}>
          {homework.items.length ? (
            <table className="w-full text-[12px]">
              <thead><tr><th className={`${TH} w-24 text-left`}>Date</th><th className={`${TH} w-32 text-left`}>Subject</th><th className={`${TH} text-left`}>Homework</th></tr></thead>
              <tbody>
                {homework.items.map((h, i) => (
                  <tr key={i}>
                    <td className={`${TD} whitespace-nowrap`}>{fmtDate(h.date)}</td>
                    <td className={TD}>{h.subject || "—"}{h.teacher ? <p className="text-[11px] text-gray-500">{h.teacher}</p> : null}</td>
                    <td className={`${TD} whitespace-pre-line`}>{h.homeWork}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <None>No homework given yet.</None>}
        </Section>

        <div className="pr-section grid grid-cols-2 gap-16 mt-10 px-6">
          <div className="text-center"><div className="border-b-2 border-gray-300 h-8" /><p className="mt-1 text-[11px] font-semibold text-gray-600">Class teacher</p></div>
          <div className="text-center"><div className="border-b-2 border-gray-300 h-8" /><p className="mt-1 text-[11px] font-semibold text-gray-600">Principal</p></div>
        </div>
      </div>
      <div className="bg-gradient-to-r from-[#3B0A0D] via-[#B82025] to-[#3B0A0D] text-white/80 text-[10px] text-center py-1.5">Al Bayan Institute · Generated {fmtDate(data.generatedAt)}</div>
    </div>
  );
}

// Report with Print and Save-as-PDF buttons.
export default function ProgressReport({ data }) {
  const ref = useRef(null);
  const title = `Progress Report - ${data.student.studentId} - ${data.student.name}`;
  const print = useReactToPrint({ contentRef: ref, documentTitle: title, pageStyle: PRINT_CSS });
  return (
    <div>
      <div className="flex flex-wrap items-center justify-end gap-2 mb-3 print:hidden">
        <p className="mr-auto text-xs text-gray-500">To save a PDF, press Save as PDF and choose “Save as PDF” as the printer.</p>
        <Button variant="secondary" icon={Download} onClick={() => print()}>Save as PDF</Button>
        <Button icon={Printer} onClick={() => print()}>Print</Button>
      </div>
      <div ref={ref}><ProgressReportSheet data={data} /></div>
    </div>
  );
}
