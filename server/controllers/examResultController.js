const XLSX = require("xlsx");
const ExamResult = require("../models/ExamResult");
const ExamSubject = require("../models/ExamSubject");
const ExamSetting = require("../models/ExamSetting");
const Student = require("../models/Student");
const Enrollment = require("../models/Enrollment");
const { getGrade, getDivision } = require("../utils/grading");
const Quiz = require("../models/Quiz");
const QuizAttempt = require("../models/QuizAttempt");

// A subject named like "Lesson Quiz" / "কুইজ" takes the students' lesson quiz
// points: each student's total over the course's lesson (video) quizzes.
// 1000 points give the subject's full marks (10 marks: 100 points = 1 mark).
const QUIZ_SUBJECT = /quiz|কুইজ/i;
const POINTS_FOR_FULL_MARKS = 1000;
const quizMarks = (points, fullMarks) => Math.min(fullMarks, Math.round(((points * fullMarks) / POINTS_FOR_FULL_MARKS) * 100) / 100);
const lessonQuizPoints = async (courseId, studentIds) => {
  if (!courseId || !studentIds.length) return {};
  const quizzes = await Quiz.find({ course: courseId, video: { $ne: null } }).select("_id").lean();
  if (!quizzes.length) return {};
  const rows = await QuizAttempt.aggregate([
    { $match: { quiz: { $in: quizzes.map((q) => q._id) }, student: { $in: studentIds }, status: "Submitted" } },
    { $group: { _id: { student: "$student", quiz: "$quiz" }, best: { $max: "$score" } } },
    { $group: { _id: "$_id.student", points: { $sum: "$best" } } },
  ]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r.points]));
};
const { fail, wrap } = require("../utils/http");

const calcPercentage = (obtained, full) => (full ? Math.round((obtained / full) * 1000) / 10 : 0);
const batchLabel = (b) => (b ? `${b.name} (${b.code})` : "");

// Students who sit an exam: enrollments of its course (optionally one batch).
const examRoster = async (exam, batch) => {
  const f = { course: exam.course, status: { $in: ["Active", "Suspended", "Completed"] } };
  if (batch) f.batch = batch;
  else if (exam.batches && exam.batches.length) f.batch = { $in: exam.batches };
  const list = await Enrollment.find(f).populate("student").populate("batch", "name code").lean();
  return list
    .filter((e) => e.student)
    .sort((x, y) => (x.batch?.code || "").localeCompare(y.batch?.code || "") || (Number(x.roll) || 0) - (Number(y.roll) || 0));
};

// A result with zero total marks is Absent, not Fail.
const normalizeAbsent = (r) => {
  if (r.totalFullMarks > 0 && Number(r.totalObtained) === 0 && (r.entries || []).length) {
    Object.assign(r, { status: "Absent", grade: "Abs", gpa: 0, percentage: 0 });
  }
  return r;
};

const computeResult = (entries) => {
  let totalFullMarks = 0;
  let totalObtained = 0;
  let gradeSum = 0;
  let hasFail = false;
  entries.forEach((e) => {
    totalFullMarks += Number(e.fullMarks) || 0;
    totalObtained += Number(e.obtainedMarks) || 0;
    gradeSum += Number(e.gradePoint) || 0;
    if (e.status === "Fail" || e.status === "Absent") hasFail = true;
  });
  let gpa = Math.round((gradeSum / (entries.length || 1)) * 100) / 100;
  if (hasFail) gpa = 0;
  const division = getDivision(gpa);
  if (totalFullMarks > 0 && totalObtained === 0) {
    return { totalFullMarks, totalObtained, percentage: 0, gpa: 0, grade: "Abs", division: division.division, status: "Absent" };
  }
  return { totalFullMarks, totalObtained, percentage: calcPercentage(totalObtained, totalFullMarks), gpa, grade: division.grade, division: division.division, status: hasFail ? "Fail" : "Pass" };
};

const examInfo = (exam) => ({ _id: exam._id, examName: exam.examName, examCode: exam.examCode, academicSession: exam.academicSession, course: exam.course, resultPublishDate: exam.resultPublishDate, startDate: exam.startDate });

// GET /exams/:examId/students?batch=
const getStudentsForMarks = wrap(async (req, res) => {
  const exam = await ExamSetting.findById(req.params.examId).populate("course", "name").lean();
  if (!exam) return fail(res, 404, "Exam not found.");
  exam.course = exam.course?._id || exam.course;
  const [subjects, roster, results] = await Promise.all([
    ExamSubject.find({ exam: exam._id }).sort({ order: 1, subjectName: 1 }).lean(),
    examRoster(exam, req.query.batch),
    ExamResult.find({ exam: exam._id }).lean(),
  ]);
  const resultMap = Object.fromEntries(results.map((r) => [r.student.toString(), r]));
  const hasQuizSubject = subjects.some((sub) => QUIZ_SUBJECT.test(sub.subjectName));
  const points = hasQuizSubject ? await lessonQuizPoints(exam.course, roster.map((enr) => enr.student._id)) : {};
  const rows = roster.map((enr) => {
    const s = enr.student;
    const existing = resultMap[s._id.toString()];
    return {
      studentId: s._id,
      studentCode: s.studentId,
      name: s.name,
      photo: s.photo,
      roll: enr.roll,
      enrollment: enr._id,
      batchName: batchLabel(enr.batch),
      saved: !!existing,
      resultId: existing?._id || null,
      marks: subjects.map((sub) => {
        const e = existing?.entries?.find((x) => x.subject && x.subject.toString() === sub._id.toString());
        const quizPoints = QUIZ_SUBJECT.test(sub.subjectName) ? points[s._id.toString()] ?? null : undefined;
        // Not saved yet: fill in the marks the quiz points earn.
        const fill = !e && quizPoints !== null && quizPoints !== undefined ? quizMarks(quizPoints, sub.fullMarks) : "";
        return { subjectId: sub._id, subjectName: sub.subjectName, fullMarks: sub.fullMarks, passMarks: sub.passMarks, obtainedMarks: e ? (e.status === "Absent" ? "" : e.obtainedMarks) : fill, grade: e?.grade || "", status: e?.status || "", quizPoints };
      }),
    };
  });
  res.json({ success: true, exam: examInfo(exam), batch: req.query.batch || "", subjects: subjects.map((sub) => ({ ...sub, fromQuiz: QUIZ_SUBJECT.test(sub.subjectName) })), students: rows });
});

// POST /exams/:examId/results/save { students: [{ studentId, marks: [{ subjectId, obtainedMarks }] }] }
const saveMarks = wrap(async (req, res) => {
  const exam = await ExamSetting.findById(req.params.examId);
  if (!exam) return fail(res, 404, "Exam not found.");
  const rows = Array.isArray(req.body.students) ? req.body.students : [];
  if (!rows.length) return fail(res, 400, "No marks sent.");
  const subjects = await ExamSubject.find({ exam: exam._id });
  if (!subjects.length) return fail(res, 400, "No subjects defined for this exam. Add subjects first.");
  const subjectMap = Object.fromEntries(subjects.map((s) => [s._id.toString(), s]));
  const ids = rows.map((r) => r.studentId).filter(Boolean);
  const [students, enrollments] = await Promise.all([
    Student.find({ _id: { $in: ids } }).lean(),
    Enrollment.find({ course: exam.course, student: { $in: ids } }).populate("batch", "name code").sort({ enrollDate: -1 }).lean(),
  ]);
  const studentMap = Object.fromEntries(students.map((s) => [s._id.toString(), s]));
  const enrMap = {};
  enrollments.forEach((e) => { const k = e.student.toString(); if (!enrMap[k]) enrMap[k] = e; });

  let savedCount = 0;
  for (const row of rows) {
    const student = studentMap[String(row.studentId)];
    if (!student) continue;
    const entries = [];
    for (const m of row.marks || []) {
      const sub = subjectMap[String(m.subjectId)];
      if (!sub) continue;
      const raw = m.obtainedMarks;
      const isEmpty = raw === "" || raw === null || raw === undefined;
      if (isEmpty) {
        entries.push({ subject: sub._id, subjectName: sub.subjectName, fullMarks: sub.fullMarks, passMarks: sub.passMarks, obtainedMarks: 0, grade: "Abs", gradePoint: 0, status: "Absent" });
        continue;
      }
      const capped = Math.min(Math.max(0, Number(raw) || 0), sub.fullMarks);
      const g = getGrade(capped, sub.passMarks, sub.fullMarks);
      entries.push({ subject: sub._id, subjectName: sub.subjectName, fullMarks: sub.fullMarks, passMarks: sub.passMarks, obtainedMarks: capped, grade: g.grade, gradePoint: g.gradePoint, status: g.status });
    }
    if (!entries.length) continue;
    const enr = enrMap[student._id.toString()];
    await ExamResult.findOneAndUpdate(
      { exam: exam._id, student: student._id },
      {
        $set: {
          enrollment: enr?._id || null,
          batch: enr?.batch?._id || null,
          batchName: batchLabel(enr?.batch),
          course: exam.course,
          academicSession: exam.academicSession,
          studentName: student.name,
          studentId: student.studentId,
          entries,
          ...computeResult(entries),
          enteredBy: req.user?._id || null,
        },
      },
      { upsert: true, returnDocument: "after" }
    );
    savedCount += 1;
  }
  res.json({ success: true, message: `Marks saved for ${savedCount} student(s).`, savedCount });
});

const loadResults = async (examId, batch) => {
  const filter = { exam: examId };
  if (batch) filter.batch = batch;
  const results = await ExamResult.find(filter).populate("student", "photo studentId name").sort({ totalObtained: -1, gpa: -1 }).lean();
  results.forEach((r) => { r.percentage = calcPercentage(r.totalObtained, r.totalFullMarks); normalizeAbsent(r); });
  let lastRank = 0;
  results.forEach((r, i) => {
    const same = i > 0 && r.totalObtained === results[i - 1].totalObtained && r.gpa === results[i - 1].gpa;
    r.position = same ? lastRank : i + 1;
    lastRank = r.position;
    r.totalStudents = results.length;
  });
  return results;
};

// GET /exams/:examId/results?batch=
const getResults = wrap(async (req, res) => {
  const exam = await ExamSetting.findById(req.params.examId).populate("course", "name nameBn").lean();
  if (!exam) return fail(res, 404, "Exam not found.");
  const [subjects, results] = await Promise.all([
    ExamSubject.find({ exam: exam._id }).sort({ order: 1, subjectName: 1 }).lean(),
    loadResults(exam._id, req.query.batch),
  ]);
  res.json({ success: true, exam: examInfo(exam), batch: req.query.batch || "", subjects, results });
});

// GET /exams/:examId/results/student/:studentId (report card)
const getResult = wrap(async (req, res) => {
  const exam = await ExamSetting.findById(req.params.examId).populate("course", "name nameBn").lean();
  if (!exam) return fail(res, 404, "Exam not found.");
  const student = await Student.findById(req.params.studentId).select("studentId name nameBn photo fatherName motherName dateOfBirth mobile").lean();
  if (!student) return fail(res, 404, "Student not found.");
  const all = await loadResults(exam._id);
  const result = all.find((r) => r.student?._id?.toString() === student._id.toString()) || { entries: [], totalObtained: 0, gpa: 0, status: "Not Submitted" };
  res.json({ success: true, exam: examInfo(exam), student: { ...student, batchName: result.batchName || "" }, result });
});

const publishResults = wrap(async (req, res) => {
  const filter = { exam: req.params.examId };
  if (req.body.batch) filter.batch = req.body.batch;
  const r = await ExamResult.updateMany(filter, { $set: { resultPublished: !!req.body.published } });
  res.json({ success: true, message: `Results ${req.body.published ? "published" : "unpublished"} for ${r.modifiedCount} student(s).`, modifiedCount: r.modifiedCount });
});

// Admin: remove one student's marks for this exam. They can be entered again.
const deleteResult = wrap(async (req, res) => {
  const gone = await ExamResult.findOneAndDelete({ _id: req.params.resultId, exam: req.params.examId });
  if (!gone) return fail(res, 404, "Result not found.");
  res.json({ success: true, message: `Result of ${gone.studentName} deleted.` });
});

const exportResults = wrap(async (req, res) => {
  const exam = await ExamSetting.findById(req.params.examId).populate("course", "name").lean();
  if (!exam) return fail(res, 404, "Exam not found.");
  const [subjects, results] = await Promise.all([
    ExamSubject.find({ exam: exam._id }).sort({ order: 1, subjectName: 1 }).lean(),
    loadResults(exam._id, req.query.batch),
  ]);
  const header = ["Position", "ID", "Name", "Batch", ...subjects.map((s) => `${s.subjectName} (${s.fullMarks})`), "Total", "Full", "Percentage", "GPA", "Grade", "Status"];
  const rows = results.map((r) => {
    const em = Object.fromEntries(r.entries.map((e) => [e.subject.toString(), e]));
    return [r.position, r.studentId, r.studentName, r.batchName, ...subjects.map((s) => (em[s._id.toString()] ? (em[s._id.toString()].status === "Absent" ? "Abs" : em[s._id.toString()].obtainedMarks) : "")), r.totalObtained, r.totalFullMarks, `${r.percentage}%`, Number(r.gpa || 0).toFixed(2), r.grade, r.status];
  });
  const title = `${exam.examName} — ${exam.course?.name || ""} Result`;
  const ws = XLSX.utils.aoa_to_sheet([[title], [`Students: ${results.length}`], [], header, ...rows]);
  ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: header.length - 1 } }, { s: { r: 1, c: 0 }, e: { r: 1, c: header.length - 1 } }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Result");
  const filename = `${exam.examName}_Result.xlsx`.replace(/[^a-zA-Z0-9\-_ .]/g, "");
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(filename)}"`);
  res.send(XLSX.write(wb, { bookType: "xlsx", type: "buffer" }));
});

module.exports = { getStudentsForMarks, saveMarks, getResults, getResult, publishResults, deleteResult, exportResults, normalizeAbsent };
