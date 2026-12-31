const mongoose = require("mongoose");
const Student = require("../models/Student");
const Enrollment = require("../models/Enrollment");
const Attendance = require("../models/Attendance");
const ExamResult = require("../models/ExamResult");
const Report = require("../models/Report");
const { myQuizPoints } = require("./quizController");
const { normalizeAbsent } = require("./examResultController");
const { wrap, fail } = require("../utils/http");
const { ymd: localYmd } = require("../utils/dayRange");

// One page per student: attendance, lesson quiz points, homework and exam marks.
// Students see their own (/api/progress-report/me); the office sees anyone's.

const pct = (part, total) => (total ? Number(((part / total) * 100).toFixed(1)) : 0);
const ymd = (d) => (d ? localYmd(d) : "");

// Reuse the quiz points the Quiz tab shows, so both always agree.
const quizPointsOf = (studentId) =>
  new Promise((resolve, reject) => {
    const res = {
      statusCode: 200,
      status(code) { this.statusCode = code; return this; },
      json(body) { return this.statusCode >= 400 ? reject(new Error(body?.message || "Could not load quiz points")) : resolve(body); },
    };
    myQuizPoints({ student: { _id: studentId } }, res).catch(reject);
  });

const buildReport = async (student) => {
  const enrollments = await Enrollment.find({ student: student._id })
    .populate("course", "name nameBn code")
    .populate({ path: "batch", select: "name code startDate endDate status teachers", populate: { path: "teachers", select: "name" } })
    .sort({ enrollDate: -1 })
    .lean();
  const batchIds = enrollments.map((e) => e.batch?._id).filter(Boolean);

  const [attendance, results, reports, quiz] = await Promise.all([
    Attendance.find({ student: student._id }).select("status batch date").sort({ date: -1 }).lean(),
    ExamResult.find({ student: student._id, resultPublished: true })
      .populate({ path: "exam", select: "examName examCode startDate course", populate: { path: "course", select: "name" } })
      .sort({ createdAt: -1 })
      .lean(),
    Report.find({ batch: { $in: batchIds } }).populate("batch", "name code").populate("entries.teacherId", "name").sort({ date: -1 }).lean(),
    quizPointsOf(student._id),
  ]);

  // Attendance per batch and overall.
  const blank = () => ({ total: 0, present: 0, absent: 0, late: 0, leave: 0 });
  const perBatch = {};
  const overall = blank();
  attendance.forEach((a) => {
    const k = String(a.batch);
    perBatch[k] = perBatch[k] || blank();
    const key = String(a.status || "Present").toLowerCase();
    [perBatch[k], overall].forEach((s) => { s.total += 1; if (s[key] !== undefined) s[key] += 1; });
  });
  const withPct = (s) => ({ ...s, percentage: pct(s.present + s.late, s.total) });

  // Homework given to the student's batches since they joined.
  const joined = Object.fromEntries(enrollments.filter((e) => e.batch).map((e) => [String(e.batch._id), ymd(e.enrollDate)]));
  const homework = [];
  reports.forEach((r) => {
    const since = joined[String(r.batch?._id)] || "";
    if (since && r.date && r.date < since) return;
    (r.entries || []).forEach((en) => {
      if (en.homeWork && en.homeWork.trim()) {
        homework.push({ date: r.date, batch: r.batch?.name || "", subject: en.subject || "", teacher: en.teacherId?.name || "", homeWork: en.homeWork.trim() });
      }
    });
  });

  const exams = results.map(normalizeAbsent).map((r) => ({
    _id: r._id,
    examName: r.exam?.examName || "Exam",
    examCode: r.exam?.examCode || "",
    date: r.exam?.startDate || r.createdAt,
    course: r.exam?.course?.name || "",
    batchName: r.batchName,
    entries: (r.entries || []).map((e) => ({ subjectName: e.subjectName, fullMarks: e.fullMarks, obtainedMarks: e.obtainedMarks, grade: e.grade, status: e.status })),
    totalFullMarks: r.totalFullMarks,
    totalObtained: r.totalObtained,
    percentage: r.percentage,
    gpa: r.gpa,
    grade: r.grade,
    status: r.status,
  }));

  const quizCourses = quiz.courses || [];
  return {
    success: true,
    generatedAt: new Date(),
    student: {
      _id: student._id, studentId: student.studentId, name: student.name, nameBn: student.nameBn, photo: student.photo,
      mobile: student.mobile, email: student.email, fatherName: student.fatherName, admissionDate: student.admissionDate, status: student.status,
    },
    enrollments: enrollments.map((e) => ({
      _id: e._id, course: e.course?.name || "", courseBn: e.course?.nameBn || "", batch: e.batch?.name || "", batchCode: e.batch?.code || "",
      roll: e.roll, status: e.status, enrollDate: e.enrollDate, teachers: (e.batch?.teachers || []).map((t) => t.name),
      attendance: withPct(perBatch[String(e.batch?._id)] || blank()),
    })),
    attendance: withPct(overall),
    quiz: {
      pointsForFull: quiz.pointsForFull,
      examMarks: quiz.examMarks,
      totalPoints: quizCourses.reduce((t, c) => t + (c.points || 0), 0),
      courses: quizCourses.map((c) => ({
        _id: c._id, name: c.name, nameBn: c.nameBn, points: c.points, taken: c.taken, marks: c.marks,
        quizzes: c.quizzes.map((q) => ({ _id: q._id, title: q.titleBn || q.title, videoTitle: q.videoTitle, score: q.score, totalMarks: q.totalMarks })),
      })),
    },
    homework: { total: homework.length, items: homework.slice(0, 40) },
    exams,
    examSummary: {
      count: exams.length,
      averagePercentage: exams.length ? Number((exams.reduce((t, x) => t + (Number(x.percentage) || 0), 0) / exams.length).toFixed(1)) : 0,
    },
  };
};

// STUDENT: my own report.
const myProgressReport = wrap(async (req, res) => {
  res.json(await buildReport(req.student));
});

// OFFICE: any student's report.
const studentProgressReport = wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 404, "Student not found.");
  const student = await Student.findById(req.params.id).lean();
  if (!student) return fail(res, 404, "Student not found.");
  res.json(await buildReport(student));
});

module.exports = { myProgressReport, studentProgressReport };
