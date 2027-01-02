const mongoose = require("mongoose");
const Quiz = require("../models/Quiz");
const QuizAttempt = require("../models/QuizAttempt");
const Counter = require("../models/Counter");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const CourseVideo = require("../models/CourseVideo");
const { buildFromTemplate, templateList } = require("../data/quizBank");
const { wrap, fail } = require("../utils/http");
const { ensureLessonQuizzesSynced, templateHash } = require("../utils/quizSync");
const { phaseOf, windowFor, readWindow, bnWindow } = require("../utils/quizWindow");

const GRACE_MS = 2 * 60 * 1000; // a slow connection may submit a little after the timer ends

const totalOf = (questions = []) => questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
// How many questions one attempt has (a random draw when the bank is bigger).
const perAttempt = (q) => {
  const n = (q.questions || []).length;
  return q.questionsPerAttempt > 0 ? Math.min(q.questionsPerAttempt, n) : n;
};
// Marks of one attempt. With a random draw, assume the average mark per question.
const attemptMarks = (q) => {
  const n = (q.questions || []).length;
  if (!n) return 0;
  const k = perAttempt(q);
  return k === n ? totalOf(q.questions) : Math.round((totalOf(q.questions) / n) * k * 100) / 100;
};
const shuffled = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
// The attempt's own questions, in its order (old attempts without a draw get all).
const attemptQuestions = (quiz, attempt) => {
  if (!attempt.questionIds?.length) return quiz.questions;
  const byId = new Map(quiz.questions.map((q) => [String(q._id), q]));
  return attempt.questionIds.map((id) => byId.get(String(id))).filter(Boolean);
};
const bool = (v) => v === true || v === "true";

// What anyone may see about a quiz (no questions).
const summary = (q) => ({
  _id: q._id,
  course: q.course && q.course._id ? { _id: q.course._id, name: q.course.name, nameBn: q.course.nameBn } : null,
  video: q.video && q.video._id ? { _id: q.video._id, title: q.video.title } : q.video || null,
  title: q.title,
  titleBn: q.titleBn,
  description: q.description,
  passMark: q.passMark,
  timeLimit: q.timeLimit,
  allowRetake: false,
  questionCount: perAttempt(q),
  bankSize: (q.questions || []).length,
  totalMarks: attemptMarks(q),
});

// Questions for a student: never the right answers.
const studentQuestions = (list) => (list || []).map((x) => ({ _id: x._id, text: x.text, textBn: x.textBn, options: x.options, marks: x.marks }));

// When an attempt must end: its own time limit, or the quiz's closing time if that comes first.
const deadlineOf = (quiz, attempt) => {
  const ends = [];
  if (quiz.timeLimit > 0) ends.push(new Date(attempt.startedAt).getTime() + quiz.timeLimit * 60000);
  if (attempt.closesAt) ends.push(new Date(attempt.closesAt).getTime());
  return ends.length ? new Date(Math.min(...ends)) : null;
};
const NO_TIME = "Set the quiz's date and time before publishing";

const readQuiz = (body = {}) => {
  const data = {};
  data.course = body.course && mongoose.isValidObjectId(body.course) ? body.course : null;
  const video = body.video && typeof body.video === "object" ? body.video._id : body.video;
  data.video = data.course && video && mongoose.isValidObjectId(video) ? video : null;
  const title = String(body.title ?? "").trim();
  if (!title) return { error: "Give the quiz a title" };
  data.title = title.slice(0, 200);
  data.titleBn = String(body.titleBn ?? "").trim().slice(0, 200);
  data.description = String(body.description ?? "").trim().slice(0, 3000);
  const passMark = body.passMark === undefined || String(body.passMark).trim() === "" ? 25 : Number(body.passMark);
  if (!Number.isFinite(passMark) || passMark < 0) return { error: "Enter a valid pass mark" };
  data.passMark = passMark;
  const timeLimit = body.timeLimit === undefined || String(body.timeLimit).trim() === "" ? 0 : Number(body.timeLimit);
  if (!Number.isFinite(timeLimit) || timeLimit < 0 || timeLimit > 600) return { error: "Time limit must be 0 to 600 minutes" };
  data.timeLimit = Math.round(timeLimit);
  const per = body.questionsPerAttempt === undefined || String(body.questionsPerAttempt).trim() === "" ? 0 : Number(body.questionsPerAttempt);
  if (!Number.isInteger(per) || per < 0) return { error: "Questions per student must be a whole number (0 = all)" };
  data.questionsPerAttempt = per;
  data.allowRetake = false; // every quiz can be taken only once
  data.isPublished = bool(body.isPublished);
  if (body.opensAt || body.closesAt) {
    const time = readWindow(body);
    if (time.error) return { error: time.error };
    Object.assign(data, time);
  }

  const list = Array.isArray(body.questions) ? body.questions : [];
  if (list.length > 300) return { error: "A quiz can have at most 300 questions" };
  data.questions = [];
  for (let i = 0; i < list.length; i += 1) {
    const q = list[i] || {};
    const n = i + 1;
    const text = String(q.text ?? "").trim();
    if (!text) return { error: `Question ${n}: write the question` };
    const options = (Array.isArray(q.options) ? q.options : []).map((o) => String(o ?? "").trim().slice(0, 500));
    if (options.length < 2 || options.some((o) => !o)) return { error: `Question ${n}: fill in at least two options (no empty ones)` };
    if (options.length > 8) return { error: `Question ${n}: at most 8 options` };
    const correct = Number(q.correct);
    if (!Number.isInteger(correct) || correct < 0 || correct >= options.length) return { error: `Question ${n}: choose the right answer` };
    const marks = q.marks === undefined || String(q.marks).trim() === "" ? 1 : Number(q.marks);
    if (!Number.isFinite(marks) || marks < 0) return { error: `Question ${n}: enter valid marks` };
    const item = { text: text.slice(0, 2000), textBn: String(q.textBn ?? "").trim().slice(0, 2000), options, correct, marks };
    if (q._id && mongoose.isValidObjectId(q._id)) item._id = q._id;
    data.questions.push(item);
  }
  if (data.isPublished && !data.questions.length) return { error: "Add at least one question before publishing" };
  return { data };
};

/* ---------------- ADMIN ---------------- */

const listQuizzes = wrap(async (req, res) => {
  await ensureLessonQuizzesSynced();
  const quizzes = await Quiz.find().populate("course", "name nameBn").populate("video", "title").sort({ createdAt: -1 }).lean();
  const stats = await QuizAttempt.aggregate([
    { $match: { status: "Submitted" } },
    { $group: { _id: "$quiz", attempts: { $sum: 1 }, passed: { $sum: { $cond: ["$passed", 1, 0] } } } },
  ]);
  const map = Object.fromEntries(stats.map((s) => [s._id.toString(), s]));
  res.json(quizzes.map((q) => ({
    ...summary(q),
    isPublished: q.isPublished,
    opensAt: q.opensAt || null,
    closesAt: q.closesAt || null,
    createdAt: q.createdAt,
    attempts: map[q._id.toString()]?.attempts || 0,
    passed: map[q._id.toString()]?.passed || 0,
    autoUpdate: Boolean(q.template),
  })));
});

const getQuiz = wrap(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).lean();
  if (!quiz) return fail(res, 404, "Quiz not found");
  res.json({ ...quiz, totalMarks: attemptMarks(quiz) });
});

// A lesson quiz's video must be one of its course's videos.
const checkVideo = async (data) => {
  if (!data.video) return null;
  const ok = await CourseVideo.exists({ _id: data.video, course: data.course });
  return ok ? null : "Choose a video of the quiz's course";
};

const createQuiz = wrap(async (req, res) => {
  const { data, error } = readQuiz(req.body);
  if (error) return fail(res, 400, error);
  const videoError = await checkVideo(data);
  if (videoError) return fail(res, 400, videoError);
  if (data.isPublished && !data.closesAt) return fail(res, 400, NO_TIME);
  const quiz = await Quiz.create({ ...data, createdBy: req.user?._id || null });
  res.status(201).json({ success: true, quiz });
});

const updateQuiz = wrap(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) return fail(res, 404, "Quiz not found");
  const { data, error } = readQuiz(req.body);
  if (error) return fail(res, 400, error);
  const videoError = await checkVideo(data);
  if (videoError) return fail(res, 400, videoError);
  Object.assign(quiz, data);
  if (quiz.isPublished && !quiz.closesAt) return fail(res, 400, NO_TIME);
  await quiz.save();
  res.json({ success: true, quiz });
});

// Ready-made quizzes (server/data/quizBank.js).
const listTemplates = wrap(async (req, res) => res.json(templateList()));

// Adds a ready-made quiz to a course (hidden until the admin publishes it).
const createFromTemplate = wrap(async (req, res) => {
  const data = buildFromTemplate(req.body.template);
  if (!data) return fail(res, 400, "Choose a ready-made quiz");
  // A lesson quiz remembers its template, so it updates when the bank changes.
  if (data.lesson) Object.assign(data, { template: req.body.template, templateHash: templateHash(req.body.template) });
  let course = null;
  if (req.body.course) {
    if (!mongoose.isValidObjectId(req.body.course)) return fail(res, 400, "Choose a course");
    course = await Course.findById(req.body.course).select("name nameBn").lean();
    if (!course) return fail(res, 404, "Course not found");
  }
  // A lesson quiz goes under a video of the course: the one chosen, or else
  // the lesson's place in the course (lesson 1 = the first video).
  let video = null;
  if (data.lesson && course) {
    if (req.body.video) {
      if (!mongoose.isValidObjectId(req.body.video)) return fail(res, 400, "Choose a video");
      video = await CourseVideo.findOne({ _id: req.body.video, course: course._id }).select("_id").lean();
      if (!video) return fail(res, 400, "Choose a video of this course");
    } else {
      video = await CourseVideo.findOne({ course: course._id }).sort({ order: 1, createdAt: 1 }).skip(data.lesson - 1).select("_id").lean();
    }
  }
  if (course && !data.lesson) {
    data.title = `${course.name} Quiz`;
    if (course.nameBn) data.titleBn = `${course.nameBn} কুইজ`;
  }
  delete data.lesson;
  // The admin can set the quiz's time when adding it (0 = no time limit).
  if (req.body.timeLimit !== undefined && String(req.body.timeLimit).trim() !== "") {
    const t = Number(req.body.timeLimit);
    if (!Number.isFinite(t) || t < 0 || t > 600) return fail(res, 400, "Time limit must be 0 to 600 minutes");
    data.timeLimit = Math.round(t);
  }
  const quiz = await Quiz.create({ ...data, course: course?._id || null, video: video?._id || null, createdBy: req.user?._id || null });
  res.status(201).json({ success: true, quiz });
});

// Quick show/hide from the list.
const setPublished = wrap(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) return fail(res, 404, "Quiz not found");
  const on = bool(req.body.isPublished);
  if (on && !quiz.questions.length) return fail(res, 400, "Add at least one question before publishing");
  if (on && !quiz.closesAt) return fail(res, 400, NO_TIME);
  quiz.isPublished = on;
  await quiz.save();
  res.json({ success: true, isPublished: quiz.isPublished });
});

// Sets when the quiz opens and closes, and publishes it for that time.
const setSchedule = wrap(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) return fail(res, 404, "Quiz not found");
  if (!quiz.questions.length) return fail(res, 400, "Add at least one question before publishing");
  const time = readWindow(req.body);
  if (time.error) return fail(res, 400, time.error);
  if (time.closesAt <= new Date()) return fail(res, 400, "That time has already passed");
  Object.assign(quiz, time, { isPublished: true });
  await quiz.save();
  res.json({ success: true, opensAt: quiz.opensAt, closesAt: quiz.closesAt });
});

const deleteQuiz = wrap(async (req, res) => {
  const issued = await QuizAttempt.countDocuments({ quiz: req.params.id, certificateNo: { $type: "string" } });
  if (issued > 0) return fail(res, 400, "Certificates were given for this quiz. Hide it instead of deleting, so the certificates stay valid.");
  const quiz = await Quiz.findByIdAndDelete(req.params.id);
  if (!quiz) return fail(res, 404, "Quiz not found");
  await QuizAttempt.deleteMany({ quiz: quiz._id });
  res.json({ success: true, message: "Quiz deleted" });
});

// Results of one quiz: every attempt that counts, newest first. Unfinished
// ones are listed too, so the admin can give those students another try.
const listAttempts = wrap(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).populate("course", "name nameBn").populate("video", "title").lean();
  if (!quiz) return fail(res, 404, "Quiz not found");
  const attempts = await QuizAttempt.find({ quiz: quiz._id, status: { $in: ["Submitted", "InProgress"] } })
    .select("student status studentName studentNameBn studentCode score totalMarks passMark passed certificateNo startedAt submittedAt leftAt")
    .populate("student", "name studentId")
    .sort({ startedAt: -1 })
    .lean();
  res.json({
    quiz: { ...summary(quiz), opensAt: quiz.opensAt || null, closesAt: quiz.closesAt || null, isOver: phaseOf(quiz) === "closed" },
    // An attempt whose time ran out has no saved name, so take it from the student.
    attempts: attempts.map((a) => ({ ...a, student: a.student?._id || null, studentName: a.studentName || a.student?.name || "", studentCode: a.studentCode || a.student?.studentId || "" })),
  });
});

// Another try for one student (a call, no internet, a dead phone). The old
// attempt is kept in the database but no longer counts anywhere.
const allowRetry = wrap(async (req, res) => {
  const { id, attemptId } = req.params;
  const attempt = await QuizAttempt.findOne({ _id: attemptId, quiz: id, status: { $in: ["Submitted", "InProgress"] } }).select("student certificateNo").lean();
  if (!attempt) return fail(res, 404, "This result was not found. Refresh the page.");
  if (attempt.certificateNo) return fail(res, 400, "A certificate was given for this result, so it cannot be taken again.");
  // After the quiz has closed, the student needs a time of their own.
  const quiz = await Quiz.findById(id).select("opensAt closesAt").lean();
  if (!quiz) return fail(res, 404, "Quiz not found");
  let time = {};
  if (phaseOf(quiz) === "closed") {
    time = readWindow(req.body);
    if (time.error) return fail(res, 400, time.error);
    if (time.closesAt <= new Date()) return fail(res, 400, "That time has already passed");
  }
  await QuizAttempt.updateMany(
    { quiz: id, student: attempt.student, status: { $in: ["Submitted", "InProgress"] } },
    { $set: { status: "Cancelled", cancelledBy: req.user?._id || null, cancelledAt: new Date(), retryOpensAt: time.opensAt || null, retryClosesAt: time.closesAt || null } }
  );
  res.json({ success: true, message: "The student can take this quiz again." });
});

/* ---------------- PUBLIC ---------------- */

const publicQuizzes = wrap(async (req, res) => {
  const quizzes = await Quiz.find({ isPublished: true }).populate("course", "name nameBn order").sort({ createdAt: -1 }).lean();
  res.json(quizzes.map(summary));
});

// Anyone can check a certificate number (the QR code on the certificate opens this).
const verifyCertificate = wrap(async (req, res) => {
  const no = String(req.params.no || "").trim().toUpperCase();
  if (!/^[A-Z0-9-]{4,30}$/.test(no)) return fail(res, 404, "Certificate not found");
  const a = await QuizAttempt.findOne({ certificateNo: no, passed: true })
    .select("certificateNo studentName studentNameBn studentCode quizTitle quizTitleBn courseName courseNameBn score totalMarks submittedAt")
    .lean();
  if (!a) return fail(res, 404, "Certificate not found");
  res.json({ success: true, certificate: a });
});

/* ---------------- STUDENT ---------------- */

// Closes an attempt whose time ran out long ago (no marks).
const expireIfLate = async (quiz, attempt) => {
  const deadline = deadlineOf(quiz, attempt);
  if (!deadline || Date.now() <= deadline.getTime() + GRACE_MS) return false;
  attempt.status = "Submitted";
  attempt.score = 0;
  attempt.totalMarks = totalOf(attemptQuestions(quiz, attempt));
  attempt.passMark = quiz.passMark;
  attempt.passed = false;
  attempt.submittedAt = deadline;
  await attempt.save();
  return true;
};

const myStatus = (attempts) => {
  const done = attempts.filter((a) => a.status === "Submitted");
  const passed = done.find((a) => a.passed);
  const best = done.reduce((m, a) => (m === null || a.score > m ? a.score : m), null);
  return {
    attempts: done.length,
    bestScore: best,
    passed: Boolean(passed),
    certificateId: passed?._id || null,
    certificateNo: passed?.certificateNo || null,
    inProgress: attempts.some((a) => a.status === "InProgress"),
  };
};

const studentQuizList = wrap(async (req, res) => {
  const quizzes = await Quiz.find({ isPublished: true }).populate("course", "name nameBn order").sort({ createdAt: -1 }).lean();
  const attempts = await QuizAttempt.find({ student: req.student._id, quiz: { $in: quizzes.map((q) => q._id) } })
    .select("quiz status score passed certificateNo").lean();
  const courses = await enrolledCourses(req.student);
  res.json(quizzes.map((q) => ({ ...summary(q), my: { ...myStatus(attempts.filter((a) => a.quiz.toString() === q._id.toString())), enrolled: mayTake(q, courses) } })));
});

// User's rule: only students the office enrolled can take a quiz. A course
// quiz needs an enrollment in that course; a general quiz needs any enrollment.
const ENROLLED = ["Active", "Completed"];
const enrolledCourses = async (student) => {
  const list = await Enrollment.find({ student: student._id, status: { $in: ENROLLED } }).select("course").lean();
  return new Set(list.map((e) => String(e.course)));
};
const quizCourseId = (quiz) => (quiz.course ? String(quiz.course._id || quiz.course) : null);
const mayTake = (quiz, courses) => (quizCourseId(quiz) ? courses.has(quizCourseId(quiz)) : courses.size > 0);
const NOT_ENROLLED = "Only students enrolled in this course by the office can take this quiz.";
const NOT_ENROLLED_BN = "শুধু অফিস থেকে এই কোর্সে ভর্তি হওয়া শিক্ষার্থীরা এই কুইজ দিতে পারবে।";

const loadPublished = async (id) => (mongoose.isValidObjectId(id) ? Quiz.findOne({ _id: id, isPublished: true }).populate("course", "name nameBn") : null);

// The quiz page: details, the student's results, and the questions if an attempt is running.
const studentQuiz = wrap(async (req, res) => {
  const quiz = await loadPublished(req.params.id);
  if (!quiz) return fail(res, 404, "This quiz is not available.");
  const running = await QuizAttempt.findOne({ quiz: quiz._id, student: req.student._id, status: "InProgress" });
  if (running) await expireIfLate(quiz, running);
  const attempts = await QuizAttempt.find({ quiz: quiz._id, student: req.student._id })
    .select("status score totalMarks passed certificateNo startedAt submittedAt").sort({ createdAt: -1 }).lean();
  const live = attempts.find((a) => a.status === "InProgress");
  const enrolled = mayTake(quiz, await enrolledCourses(req.student));
  res.json({
    quiz: summary(quiz),
    my: { ...myStatus(attempts), enrolled },
    lastResult: attempts.find((a) => a.status === "Submitted") || null,
    attempt: live && enrolled ? { _id: live._id, startedAt: live.startedAt, deadline: deadlineOf(quiz, live), questions: studentQuestions(attemptQuestions(quiz, live)) } : null,
    serverTime: new Date(),
  });
});

const startQuiz = wrap(async (req, res) => {
  const quiz = await loadPublished(req.params.id);
  if (!quiz) return fail(res, 404, "This quiz is not available.");
  if (!quiz.questions.length) return fail(res, 400, "This quiz has no questions yet.");
  if (!mayTake(quiz, await enrolledCourses(req.student))) return fail(res, 403, NOT_ENROLLED);
  let attempt = await QuizAttempt.findOne({ quiz: quiz._id, student: req.student._id, status: "InProgress" });
  if (attempt && (await expireIfLate(quiz, attempt))) attempt = null;
  if (!attempt) {
    const done = await QuizAttempt.find({ quiz: quiz._id, student: req.student._id, status: "Submitted" }).select("passed").lean();
    if (done.some((a) => a.passed)) return fail(res, 400, "You have already passed this quiz. See your certificate.");
    if (done.length) return fail(res, 400, "You have already taken this quiz. It can be taken only once.");
    const drawn = shuffled(quiz.questions).slice(0, perAttempt(quiz)).map((q) => q._id);
    attempt = await QuizAttempt.create({ quiz: quiz._id, student: req.student._id, questionIds: drawn, startedAt: new Date() });
  }
  res.json({
    success: true,
    attempt: { _id: attempt._id, startedAt: attempt.startedAt, deadline: deadlineOf(quiz, attempt), questions: studentQuestions(attemptQuestions(quiz, attempt)) },
    serverTime: new Date(),
  });
});

const nextCertificateNo = async () => {
  const yy = String(new Date().getFullYear()).slice(-2);
  const counter = await Counter.findOneAndUpdate({ key: `ABQ-${yy}` }, { $inc: { value: 1 } }, { returnDocument: "after", upsert: true });
  return `ABQ${yy}${String(counter.value).padStart(4, "0")}`;
};

const submitQuiz = wrap(async (req, res) => {
  const quiz = await loadPublished(req.params.id);
  if (!quiz) return fail(res, 404, "This quiz is not available.");
  const attempt = await QuizAttempt.findOne({ quiz: quiz._id, student: req.student._id, status: "InProgress" });
  if (!attempt) return fail(res, 400, "Press Start to begin the quiz.");
  if (!mayTake(quiz, await enrolledCourses(req.student))) return fail(res, 403, NOT_ENROLLED);
  if (await expireIfLate(quiz, attempt)) return fail(res, 400, "The time for this quiz is over.");

  // Answers come as { questionId: optionIndex } so a later edit of the quiz cannot shift them.
  const given = req.body && typeof req.body.answers === "object" && req.body.answers ? req.body.answers : {};
  let score = 0;
  const asked = attemptQuestions(quiz, attempt);
  const answers = asked.map((q) => {
    const raw = given[q._id.toString()];
    const pick = raw === undefined || raw === null || raw === "" ? -1 : Number(raw);
    const choice = Number.isInteger(pick) && pick >= 0 && pick < q.options.length ? pick : -1;
    if (choice === q.correct) score += Number(q.marks) || 0;
    return choice;
  });

  const student = req.student;
  Object.assign(attempt, {
    status: "Submitted",
    answers,
    score,
    totalMarks: totalOf(asked),
    passMark: quiz.passMark,
    passed: score >= quiz.passMark,
    quizTitle: quiz.title,
    quizTitleBn: quiz.titleBn,
    courseName: quiz.course?.name || "",
    courseNameBn: quiz.course?.nameBn || "",
    studentName: student.name,
    studentNameBn: student.nameBn || "",
    studentCode: student.studentId,
    submittedAt: new Date(),
  });
  if (attempt.passed) attempt.certificateNo = await nextCertificateNo();
  await attempt.save();
  res.json({
    success: true,
    result: { _id: attempt._id, score, totalMarks: attempt.totalMarks, passMark: attempt.passMark, passed: attempt.passed, certificateNo: attempt.certificateNo || null },
  });
});

// The student's own certificate.
const studentCertificate = wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 404, "Certificate not found");
  const a = await QuizAttempt.findOne({ _id: req.params.id, student: req.student._id, passed: true })
    .select("certificateNo studentName studentNameBn studentCode quizTitle quizTitleBn courseName courseNameBn score totalMarks passMark startedAt submittedAt")
    .lean();
  if (!a) return fail(res, 404, "Certificate not found");
  res.json({ success: true, certificate: a });
});

/* ---------------- LESSON QUIZZES (under a course video) ---------------- */

// The times the admin gave this student with another try, by quiz id (the newest one).
const retryTimes = async (studentId, quizIds) => {
  const rows = await QuizAttempt.find({ student: studentId, quiz: { $in: quizIds }, status: "Cancelled" })
    .select("quiz retryOpensAt retryClosesAt").sort({ cancelledAt: 1 }).lean();
  return Object.fromEntries(rows.map((a) => [String(a.quiz), { opensAt: a.retryOpensAt, closesAt: a.retryClosesAt }]));
};
const myWindow = async (quiz, studentId) => windowFor(quiz, (await retryTimes(studentId, [quiz._id]))[String(quiz._id)]);

// Published lesson quizzes of these videos, with the student's own results,
// keyed by video id. Used by the student portal's video list.
const lessonQuizzesFor = async (student, videoIds) => {
  if (!videoIds.length) return {};
  await ensureLessonQuizzesSynced();
  const quizzes = await Quiz.find({ video: { $in: videoIds }, isPublished: true }).sort({ createdAt: 1 }).lean();
  if (!quizzes.length) return {};
  const attempts = await QuizAttempt.find({ student: student._id, quiz: { $in: quizzes.map((q) => q._id) }, status: "Submitted" })
    .select("quiz score totalMarks").lean();
  const courses = await enrolledCourses(student);
  const out = {};
  quizzes.forEach((q) => {
    const key = String(q.video);
    if (out[key]) return; // one quiz per video: the first one added
    const mine = attempts.filter((a) => String(a.quiz) === String(q._id));
    out[key] = {
      _id: q._id,
      title: q.title,
      titleBn: q.titleBn,
      description: q.description,
      questionCount: perAttempt(q),
      totalMarks: attemptMarks(q),
      timeLimit: q.timeLimit,
      allowRetake: false,
      my: { attempts: mine.length, bestScore: mine.reduce((m, a) => (m === null || a.score > m ? a.score : m), null), enrolled: mayTake(q, courses) },
    };
  });
  return out;
};

const loadLessonQuiz = async (id) => {
  if (!mongoose.isValidObjectId(id)) return null;
  await ensureLessonQuizzesSynced();
  return Quiz.findOne({ _id: id, isPublished: true, video: { $ne: null } });
};

// Right answers of a finished attempt, so the student can learn from it.
const reviewOf = (quiz, attempt) => attemptQuestions(quiz, attempt).map((q, i) => ({
  _id: q._id, text: q.text, textBn: q.textBn, options: q.options, correct: q.correct, chosen: attempt.answers?.[i] ?? -1,
}));

// A finished attempt for the student. A cancelled one does not show the right
// answers, because the admin may give another try.
const lessonResult = (quiz, a) => ({
  score: a.score, totalMarks: a.totalMarks, submittedAt: a.submittedAt, cancelled: Boolean(a.leftAt), review: a.leftAt ? [] : reviewOf(quiz, a),
});

const lessonAttemptOut = (quiz, attempt) => ({ _id: attempt._id, startedAt: attempt.startedAt, deadline: deadlineOf(quiz, attempt), questions: studentQuestions(attemptQuestions(quiz, attempt)) });

// The quiz under a video: a running attempt's questions, or the last result.
const lessonQuiz = wrap(async (req, res) => {
  const quiz = await loadLessonQuiz(req.params.id);
  if (!quiz) return fail(res, 404, "এই কুইজটি এখন পাওয়া যাচ্ছে না।");
  let running = await QuizAttempt.findOne({ quiz: quiz._id, student: req.student._id, status: "InProgress" });
  if (running && (await expireIfLate(quiz, running))) running = null;
  const last = await QuizAttempt.findOne({ quiz: quiz._id, student: req.student._id, status: "Submitted" }).sort({ submittedAt: -1 });
  const enrolled = mayTake(quiz, await enrolledCourses(req.student));
  res.json({
    enrolled,
    attempt: running && enrolled ? lessonAttemptOut(quiz, running) : null,
    lastResult: last ? lessonResult(quiz, last) : null,
    window: await myWindow(quiz, req.student._id),
    serverTime: new Date(),
  });
});

const startLessonQuiz = wrap(async (req, res) => {
  const quiz = await loadLessonQuiz(req.params.id);
  if (!quiz) return fail(res, 404, "এই কুইজটি এখন পাওয়া যাচ্ছে না।");
  if (!quiz.questions.length) return fail(res, 400, "এই কুইজে এখনো কোনো প্রশ্ন নেই।");
  if (!mayTake(quiz, await enrolledCourses(req.student))) return fail(res, 403, NOT_ENROLLED_BN);
  let attempt = await QuizAttempt.findOne({ quiz: quiz._id, student: req.student._id, status: "InProgress" });
  if (attempt && (await expireIfLate(quiz, attempt))) attempt = null;
  if (!attempt) {
    const done = await QuizAttempt.countDocuments({ quiz: quiz._id, student: req.student._id, status: "Submitted" });
    if (done) return fail(res, 400, "আপনি এই কুইজটি আগেই দিয়েছেন। এটি একবারই দেওয়া যায়।");
    const time = await myWindow(quiz, req.student._id);
    const phase = phaseOf(time);
    if (phase === "soon") return fail(res, 400, `কুইজটি এখনো শুরু হয়নি। সময়: ${bnWindow(time)}।`);
    if (phase === "closed") return fail(res, 400, "এই কুইজের সময় শেষ হয়ে গেছে।");
    const drawn = shuffled(quiz.questions).slice(0, perAttempt(quiz)).map((q) => q._id);
    attempt = await QuizAttempt.create({ quiz: quiz._id, student: req.student._id, questionIds: drawn, startedAt: new Date(), closesAt: time.closesAt });
  }
  res.json({ success: true, attempt: lessonAttemptOut(quiz, attempt), serverTime: new Date() });
});

// Grades the attempt and shows the right answers. No certificate. A student who
// left the quiz ({ left: true }) gets no points: the quiz is cancelled.
const submitLessonQuiz = wrap(async (req, res) => {
  const quiz = await loadLessonQuiz(req.params.id);
  if (!quiz) return fail(res, 404, "এই কুইজটি এখন পাওয়া যাচ্ছে না।");
  const attempt = await QuizAttempt.findOne({ quiz: quiz._id, student: req.student._id, status: "InProgress" });
  if (!attempt) return fail(res, 400, "কুইজ শুরু করতে \"কুইজ শুরু করুন\" চাপুন।");
  if (!mayTake(quiz, await enrolledCourses(req.student))) return fail(res, 403, NOT_ENROLLED_BN);
  if (await QuizAttempt.exists({ quiz: quiz._id, student: req.student._id, status: "Submitted" })) return fail(res, 400, "আপনি এই কুইজটি আগেই দিয়েছেন। এটি একবারই দেওয়া যায়।");
  if (await expireIfLate(quiz, attempt)) return fail(res, 400, "এই কুইজের সময় শেষ হয়ে গেছে।");

  const left = req.body?.left === true;
  const given = req.body && typeof req.body.answers === "object" && req.body.answers ? req.body.answers : {};
  let score = 0;
  const asked = attemptQuestions(quiz, attempt);
  const answers = asked.map((q) => {
    const raw = given[q._id.toString()];
    const pick = raw === undefined || raw === null || raw === "" ? -1 : Number(raw);
    const choice = Number.isInteger(pick) && pick >= 0 && pick < q.options.length ? pick : -1;
    if (choice === q.correct) score += Number(q.marks) || 0;
    return choice;
  });
  if (left) score = 0;
  const student = req.student;
  Object.assign(attempt, {
    status: "Submitted",
    answers,
    score,
    totalMarks: totalOf(asked),
    passMark: quiz.passMark,
    passed: !left && score >= quiz.passMark,
    leftAt: left ? new Date() : null,
    quizTitle: quiz.title,
    quizTitleBn: quiz.titleBn,
    studentName: student.name,
    studentNameBn: student.nameBn || "",
    studentCode: student.studentId,
    submittedAt: new Date(),
  });
  await attempt.save();
  res.json({ success: true, result: lessonResult(quiz, attempt) });
});

/* ---------------- QUIZ POINTS ---------------- */

// 1 point per right answer. 1000 points give the full 10 quiz marks of the
// final exam (100 points = 1 mark).
const POINTS_FOR_FULL = 1000;
const QUIZ_EXAM_MARKS = 10;
const marksFor = (points) => Math.min(QUIZ_EXAM_MARKS, Math.round((points / (POINTS_FOR_FULL / QUIZ_EXAM_MARKS)) * 100) / 100);

// Lesson quizzes of some courses, in the order of their videos.
const lessonQuizzesOf = async (courseIds, onlyPublished) => {
  const filter = { course: { $in: courseIds }, video: { $ne: null } };
  if (onlyPublished) filter.isPublished = true;
  await ensureLessonQuizzesSynced();
  const quizzes = await Quiz.find(filter).select("course video title titleBn isPublished opensAt closesAt questionsPerAttempt questions.marks").populate("video", "title order createdAt").lean();
  return quizzes
    .map((q) => ({ _id: q._id, course: String(q.course), video: q.video?._id || null, videoTitle: q.video?.title || "", order: q.video?.order ?? 9999, title: q.title, titleBn: q.titleBn, isPublished: q.isPublished, opensAt: q.opensAt || null, closesAt: q.closesAt || null, totalMarks: attemptMarks(q) }))
    .sort((a, b) => a.order - b.order);
};

// Each student's score per quiz (the best submitted attempt).
const scoresOf = async (quizIds, studentFilter = {}) => {
  const rows = await QuizAttempt.aggregate([
    { $match: { quiz: { $in: quizIds }, status: "Submitted", ...studentFilter } },
    { $group: { _id: { student: "$student", quiz: "$quiz" }, best: { $max: "$score" }, leftAt: { $max: "$leftAt" }, name: { $last: "$studentName" }, code: { $last: "$studentCode" } } },
  ]);
  return rows;
};

// STUDENT: the student's points in each enrolled course with lesson quizzes.
const myQuizPoints = wrap(async (req, res) => {
  const enrolled = await Enrollment.find({ student: req.student._id, status: { $in: ENROLLED } }).select("course").lean();
  const courseIds = [...new Set(enrolled.map((e) => String(e.course)))];
  const quizzes = await lessonQuizzesOf(courseIds, true);
  const scores = await scoresOf(quizzes.map((q) => q._id), { student: req.student._id });
  const score = Object.fromEntries(scores.map((r) => [String(r._id.quiz), r.best]));
  const cancelled = new Set(scores.filter((r) => r.leftAt).map((r) => String(r._id.quiz)));
  const retries = await retryTimes(req.student._id, quizzes.map((q) => q._id));
  const courses = await Course.find({ _id: { $in: [...new Set(quizzes.map((q) => q.course))] } }).select("name nameBn").lean();
  res.json({
    success: true,
    pointsForFull: POINTS_FOR_FULL,
    examMarks: QUIZ_EXAM_MARKS,
    courses: courses.map((c) => {
      const list = quizzes.filter((q) => q.course === String(c._id)).map((q) => ({ ...q, ...windowFor(q, retries[String(q._id)]), score: score[String(q._id)] ?? null, cancelled: cancelled.has(String(q._id)) }));
      const points = list.reduce((t, q) => t + (q.score || 0), 0);
      return { _id: c._id, name: c.name, nameBn: c.nameBn, quizzes: list, points, taken: list.filter((q) => q.score !== null).length, marks: marksFor(points) };
    }),
  });
});

// ADMIN: every student's lesson quiz points in one course. ?course=<id>
const quizPoints = wrap(async (req, res) => {
  const withQuizzes = await Quiz.distinct("course", { video: { $ne: null }, course: { $ne: null } });
  const courses = await Course.find({ _id: { $in: withQuizzes } }).select("name nameBn").sort({ order: 1, createdAt: -1 }).lean();
  const courseId = req.query.course && mongoose.isValidObjectId(req.query.course) ? String(req.query.course) : courses[0] ? String(courses[0]._id) : null;
  if (!courseId) return res.json({ success: true, courses: [], course: null, quizzes: [], students: [], pointsForFull: POINTS_FOR_FULL, examMarks: QUIZ_EXAM_MARKS });
  const quizzes = await lessonQuizzesOf([courseId], false);
  const scores = await scoresOf(quizzes.map((q) => q._id));
  const enrolled = await Enrollment.find({ course: courseId, status: { $in: ENROLLED } }).populate("student", "name studentId").lean();
  const byStudent = new Map();
  enrolled.forEach((e) => { if (e.student) byStudent.set(String(e.student._id), { student: e.student._id, name: e.student.name, code: e.student.studentId, scores: {} }); });
  scores.forEach((r) => {
    const k = String(r._id.student);
    if (!byStudent.has(k)) byStudent.set(k, { student: r._id.student, name: r.name, code: r.code, scores: {} });
    byStudent.get(k).scores[String(r._id.quiz)] = r.best;
  });
  const students = [...byStudent.values()].map((x) => {
    const points = Object.values(x.scores).reduce((t, v) => t + v, 0);
    return { ...x, points, taken: Object.keys(x.scores).length, marks: marksFor(points) };
  }).sort((a, b) => b.points - a.points || String(a.name).localeCompare(String(b.name)));
  res.json({ success: true, courses, course: courseId, quizzes, students, pointsForFull: POINTS_FOR_FULL, examMarks: QUIZ_EXAM_MARKS });
});

module.exports = {
  listQuizzes, getQuiz, createQuiz, listTemplates, createFromTemplate, updateQuiz, setPublished, setSchedule, deleteQuiz, listAttempts, allowRetry,
  publicQuizzes, verifyCertificate,
  studentQuizList, studentQuiz, startQuiz, submitQuiz, studentCertificate,
  lessonQuizzesFor, lessonQuiz, startLessonQuiz, submitLessonQuiz,
  myQuizPoints, quizPoints,
};
