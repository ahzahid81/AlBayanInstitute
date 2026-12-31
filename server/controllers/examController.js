const ExamSetting = require("../models/ExamSetting");
const ExamSubject = require("../models/ExamSubject");
const ExamResult = require("../models/ExamResult");
const Course = require("../models/Course");
const { fail, wrap, pick } = require("../utils/http");

const FIELDS = ["examName", "examCode", "course", "batches", "academicSession", "startDate", "endDate", "attendanceDays", "admitCardFee", "resultPublishDate", "requiredFees", "isActive", "remarks"];

const clean = (body) => {
  const data = pick(body, FIELDS);
  ["startDate", "endDate", "resultPublishDate"].forEach((k) => { if (data[k] === "") data[k] = null; });
  if (Array.isArray(data.requiredFees)) {
    data.requiredFees = data.requiredFees.filter((r) => r && r.feeCategory).map((r) => ({
      feeCategory: r.feeCategory,
      monthUpTo: r.monthUpTo ? Number(r.monthUpTo) : null,
      year: r.year ? Number(r.year) : null,
    }));
  }
  if (Array.isArray(data.batches)) data.batches = data.batches.filter(Boolean);
  return data;
};

const getExams = wrap(async (req, res) => {
  const filter = {};
  if (req.query.course) filter.course = req.query.course;
  if (req.query.batch) filter.$or = [{ batches: req.query.batch }, { batches: { $size: 0 } }];
  if (req.query.active === "1") filter.isActive = true;
  const exams = await ExamSetting.find(filter)
    .populate("course", "name nameBn code")
    .populate("batches", "name code")
    .populate("requiredFees.feeCategory", "name feeType")
    .sort({ startDate: -1, createdAt: -1 })
    .lean();
  res.json(exams);
});

const getExam = wrap(async (req, res) => {
  const exam = await ExamSetting.findById(req.params.id)
    .populate("course", "name nameBn code subjects")
    .populate("batches", "name code")
    .populate("requiredFees.feeCategory", "name feeType")
    .lean();
  if (!exam) return fail(res, 404, "Exam not found.");
  const subjects = await ExamSubject.find({ exam: exam._id }).sort({ order: 1, subjectName: 1 }).lean();
  res.json({ ...exam, subjects });
});

const createExam = wrap(async (req, res) => {
  const data = clean(req.body);
  if (!data.examName) return fail(res, 400, "Exam name is required.");
  if (!data.course) return fail(res, 400, "Please choose the course.");
  const course = await Course.findById(data.course);
  if (!course) return fail(res, 404, "Course not found.");
  if (!data.examCode) {
    data.examCode = `${course.code || course.name.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase()}-${data.examName.replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase()}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
  }
  const exam = await ExamSetting.create(data);
  // Start with the course's subjects so marks entry works straight away.
  if (course.subjects?.length) {
    await ExamSubject.insertMany(course.subjects.map((s, i) => ({ exam: exam._id, subjectName: s, fullMarks: 100, passMarks: 33, order: i })), { ordered: false }).catch(() => {});
  }
  res.status(201).json({ success: true, message: "Exam created.", exam });
});

const updateExam = wrap(async (req, res) => {
  const exam = await ExamSetting.findByIdAndUpdate(req.params.id, clean(req.body), { returnDocument: "after", runValidators: true });
  if (!exam) return fail(res, 404, "Exam not found.");
  res.json({ success: true, message: "Exam updated.", exam });
});

const deleteExam = wrap(async (req, res) => {
  const n = await ExamResult.countDocuments({ exam: req.params.id });
  if (n > 0) return fail(res, 400, `This exam has ${n} result(s). Turn it off instead of deleting.`);
  await Promise.all([ExamSetting.findByIdAndDelete(req.params.id), ExamSubject.deleteMany({ exam: req.params.id })]);
  res.json({ success: true, message: "Exam deleted." });
});

// ----- subjects -----
const SUB_FIELDS = ["subjectName", "subjectCode", "fullMarks", "passMarks", "order"];

const getSubjects = wrap(async (req, res) => {
  res.json(await ExamSubject.find({ exam: req.params.examId }).sort({ order: 1, subjectName: 1 }).lean());
});

const createSubject = wrap(async (req, res) => {
  const data = pick(req.body, SUB_FIELDS);
  if (!data.subjectName) return fail(res, 400, "Subject name is required.");
  if (Number(data.passMarks) > Number(data.fullMarks)) return fail(res, 400, "Pass marks cannot be more than full marks.");
  res.status(201).json({ success: true, subject: await ExamSubject.create({ ...data, exam: req.params.examId }) });
});

const updateSubject = wrap(async (req, res) => {
  const data = pick(req.body, SUB_FIELDS);
  if (Number(data.passMarks) > Number(data.fullMarks)) return fail(res, 400, "Pass marks cannot be more than full marks.");
  const subject = await ExamSubject.findOneAndUpdate({ _id: req.params.subjectId, exam: req.params.examId }, data, { returnDocument: "after", runValidators: true });
  if (!subject) return fail(res, 404, "Subject not found.");
  res.json({ success: true, subject });
});

const deleteSubject = wrap(async (req, res) => {
  await ExamSubject.findOneAndDelete({ _id: req.params.subjectId, exam: req.params.examId });
  res.json({ success: true });
});

// Replace the whole subject list of an exam at once.
const bulkSetSubjects = wrap(async (req, res) => {
  const list = (req.body.subjects || []).filter((s) => s && String(s.subjectName || "").trim());
  const wrong = list.find((s) => (Number(s.passMarks) || 0) > (Number(s.fullMarks) || 100));
  if (wrong) return fail(res, 400, `${String(wrong.subjectName).trim()}: pass marks cannot be more than full marks.`);
  await ExamSubject.deleteMany({ exam: req.params.examId, _id: { $nin: list.filter((s) => s._id).map((s) => s._id) } });
  for (const [i, s] of list.entries()) {
    const data = { subjectName: String(s.subjectName).trim(), subjectCode: s.subjectCode || "", fullMarks: Number(s.fullMarks) || 100, passMarks: Number(s.passMarks) || 0, order: i };
    if (s._id) await ExamSubject.findByIdAndUpdate(s._id, data, { runValidators: true });
    else await ExamSubject.create({ ...data, exam: req.params.examId });
  }
  res.json({ success: true, subjects: await ExamSubject.find({ exam: req.params.examId }).sort({ order: 1 }).lean() });
});

module.exports = { getExams, getExam, createExam, updateExam, deleteExam, getSubjects, createSubject, updateSubject, deleteSubject, bulkSetSubjects };
