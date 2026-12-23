const crypto = require("crypto");
const mongoose = require("mongoose");
const Attendance = require("../models/Attendance");
const Batch = require("../models/Batch");
const BatchCertificate = require("../models/BatchCertificate");
const Counter = require("../models/Counter");
const Enrollment = require("../models/Enrollment");
const ExamResult = require("../models/ExamResult");
const ExamSetting = require("../models/ExamSetting");
const { computeDues, isFallenDue } = require("../services/feeEngine");
const { fail, wrap } = require("../utils/http");

const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const newToken = () => crypto.randomBytes(32).toString("base64url");
const ARABIC = /[\u0600-\u06FF]/;
const text = (v, max = 160) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const idOf = (v) => String(v?._id || v || "");

const nextCertificateNo = async () => {
  const year = new Date().getFullYear();
  const counter = await Counter.findOneAndUpdate({ key: `ABC-${year}` }, { $inc: { value: 1 } }, { returnDocument: "after", upsert: true });
  return `ABC-${year}-${String(counter.value).padStart(4, "0")}`;
};

// Reads an optional date. undefined = not a date.
const readDate = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

// The parts that are the same for the whole batch.
const readShared = (body = {}) => {
  const data = {
    courseName: text(body.courseName),
    courseNameAr: text(body.courseNameAr),
    batchName: text(body.batchName),
    batchNameAr: text(body.batchNameAr),
    startDate: readDate(body.startDate),
    endDate: readDate(body.endDate),
    issueDate: readDate(body.issueDate),
  };
  if (!data.courseName) return { error: "Write the course name in English." };
  if (!ARABIC.test(data.courseNameAr)) return { error: "Write the course name in Arabic." };
  if (data.batchName && !ARABIC.test(data.batchNameAr)) return { error: "Write the batch name in Arabic too, or leave both empty." };
  if (!data.batchName && data.batchNameAr) return { error: "Write the batch name in English too, or leave both empty." };
  if (data.startDate === undefined || data.endDate === undefined) return { error: "Enter valid course dates." };
  if (data.startDate && data.endDate && data.endDate < data.startDate) return { error: "The end date is before the start date." };
  if (!data.issueDate) return { error: "Enter the issue date." };
  return { data };
};

const readNames = (row, label) => {
  const studentName = text(row?.studentName);
  const studentNameAr = text(row?.studentNameAr);
  if (!studentName) return { error: `${label}: write the name in English.` };
  if (!ARABIC.test(studentNameAr)) return { error: `${label}: write the name in Arabic.` };
  return { data: { studentName, studentNameAr } };
};

// Exams this batch took part in (an exam without batches is for the whole course).
const examsOfBatch = (batch) =>
  ExamSetting.find({ course: idOf(batch.course), $or: [{ batches: batch._id }, { batches: { $size: 0 } }] })
    .select("examName startDate").sort({ startDate: -1, createdAt: -1 }).lean();

// The rules a batch's students must meet, checked against what the website
// already records: exam results, attendance and fees.
const readRules = (source, exams) => {
  const wanted = String(source.exam || "");
  const exam = wanted ? exams.find((e) => idOf(e) === wanted) : null;
  if (wanted && !exam) return { error: "This exam is not for this batch." };
  const minAttendance = Number(source.minAttendance || 0);
  if (!Number.isFinite(minAttendance) || minAttendance < 0 || minAttendance > 100) return { error: "Minimum attendance must be 0 to 100." };
  return { rules: { exam, minAttendance, feesPaid: source.feesPaid === true || source.feesPaid === "true" } };
};

// Exam result, attendance and unpaid fees of these enrollments.
const loadStanding = async (enrollments, exam) => {
  const ids = enrollments.map((e) => e._id);
  const [results, days, dues] = await Promise.all([
    exam ? ExamResult.find({ exam: exam._id, student: { $in: enrollments.map((e) => idOf(e.student)) } }).select("student status division").lean() : [],
    Attendance.find({ enrollment: { $in: ids } }).select("enrollment status").lean(),
    ids.length ? computeDues(enrollments.map((e) => e.student._id), { enrollmentFilter: { _id: { $in: ids } } }) : { byEnrollment: [] },
  ]);
  const resultOf = Object.fromEntries(results.map((r) => [idOf(r.student), r]));
  const seen = {};
  days.forEach((d) => {
    const s = (seen[idOf(d.enrollment)] ||= { total: 0, came: 0 });
    s.total += 1;
    if (["Present", "Late"].includes(d.status)) s.came += 1;
  });
  const owed = {};
  dues.byEnrollment.forEach((e) => {
    owed[idOf(e.enrollment)] = e.fees.flatMap((f) => f.months || [f])
      .filter((i) => i.dueAmount && isFallenDue({ applicableType: i.applicableType, month: i.month, year: i.year }, new Date()))
      .reduce((sum, i) => sum + i.dueAmount, 0);
  });
  return (e) => {
    const s = seen[idOf(e)];
    const r = resultOf[idOf(e.student)];
    return {
      result: r ? { status: r.status, division: r.division } : null,
      attendance: s ? Math.round((s.came / s.total) * 1000) / 10 : null, // null = never marked
      due: owed[idOf(e)] || 0,
    };
  };
};

// Why a student cannot get a certificate yet; empty = passed.
// Without an exam, only a student the office marked Completed has passed.
const notPassed = (enrollment, rules, standing) => {
  if (!["Active", "Completed"].includes(enrollment.status)) return `Enrollment is ${enrollment.status}`;
  if (!rules.exam && enrollment.status !== "Completed") return "Not marked Completed";
  if (rules.exam && !standing.result) return "No marks in this exam";
  if (rules.exam && standing.result.status !== "Pass") return standing.result.status === "Absent" ? "Absent in this exam" : "Did not pass this exam";
  if (rules.minAttendance > 0 && standing.attendance === null) return "No attendance recorded";
  if (rules.minAttendance > 0 && standing.attendance < rules.minAttendance) return `Attendance ${standing.attendance}%`;
  if (rules.feesPaid && standing.due > 0) return `Fee due ৳${standing.due}`;
  return "";
};

// GET /certificates/batch/:batchId?exam=&minAttendance=&feesPaid=
// exam=latest picks the batch's newest exam that has marks.
const getBatchCertificates = wrap(async (req, res) => {
  const batch = await Batch.findById(req.params.batchId).populate("course", "name nameBn").lean();
  if (!batch) return fail(res, 404, "Batch not found.");
  const [exams, enrollments, certificates] = await Promise.all([
    examsOfBatch(batch),
    Enrollment.find({ batch: batch._id }).populate("student", "studentId name nameBn photo gender").lean(),
    BatchCertificate.find({ batch: batch._id }).sort({ certificateNo: 1 }).lean(),
  ]);
  const people = enrollments.filter((e) => e.student);
  let chosen = req.query.exam;
  if (chosen === "latest") {
    const marked = (await ExamResult.distinct("exam", { exam: { $in: exams.map((e) => e._id) }, student: { $in: people.map((e) => e.student._id) } })).map(String);
    chosen = idOf(exams.find((e) => marked.includes(idOf(e))));
  }
  const { rules, error } = readRules({ ...req.query, exam: chosen }, exams);
  if (error) return fail(res, 400, error);
  const [standingOf, lastOfCourse, lastOfStudents] = await Promise.all([
    loadStanding(people, rules.exam),
    BatchCertificate.findOne({ course: idOf(batch.course) }).sort({ createdAt: -1 }).select("courseName courseNameAr").lean(),
    // An Arabic name typed once is offered again for the student's next course.
    BatchCertificate.find({ student: { $in: people.map((e) => e.student._id) } }).sort({ createdAt: 1 }).select("student studentName studentNameAr").lean(),
  ]);
  const byEnrollment = Object.fromEntries(certificates.map((c) => [idOf(c.enrollment), c]));
  const names = Object.fromEntries(lastOfStudents.map((c) => [idOf(c.student), c]));
  const last = certificates[certificates.length - 1];

  const rows = people
    .filter((e) => ["Active", "Completed"].includes(e.status) || byEnrollment[idOf(e)])
    .sort((a, b) => (Number(a.roll) || 0) - (Number(b.roll) || 0))
    .map((e) => {
      const standing = standingOf(e);
      const reason = notPassed(e, rules, standing);
      return {
        _id: e._id,
        roll: e.roll,
        status: e.status,
        student: e.student,
        ...standing,
        passed: !reason,
        reason,
        names: { studentName: names[idOf(e.student)]?.studentName || e.student.name, studentNameAr: names[idOf(e.student)]?.studentNameAr || "" },
        certificate: byEnrollment[idOf(e)] || null,
      };
    });
  // Certificates of students who were later removed from the batch stay listed.
  const listed = new Set(rows.map((r) => idOf(r)));
  const others = certificates.filter((c) => !listed.has(idOf(c.enrollment)));

  res.json({
    batch: { _id: batch._id, name: batch.name, code: batch.code, status: batch.status, course: batch.course },
    exams,
    exam: idOf(rules.exam),
    defaults: {
      courseName: last?.courseName || lastOfCourse?.courseName || batch.course?.name || "",
      courseNameAr: last?.courseNameAr || lastOfCourse?.courseNameAr || "",
      batchName: last ? last.batchName : batch.name,
      batchNameAr: last?.batchNameAr || "",
      startDate: last ? last.startDate : batch.startDate,
      endDate: last ? last.endDate : batch.endDate,
    },
    rows,
    others,
  });
});

// POST /certificates/batch/:batchId { exam, minAttendance, feesPaid, showGrade, courseName..., students: [{ enrollment, studentName, studentNameAr }] }
const issueCertificates = wrap(async (req, res) => {
  const batch = await Batch.findById(req.params.batchId).lean();
  if (!batch) return fail(res, 404, "Batch not found.");
  const { data: shared, error } = readShared(req.body);
  if (error) return fail(res, 400, error);
  const wanted = Array.isArray(req.body.students) ? req.body.students : [];
  if (!wanted.length) return fail(res, 400, "Choose at least one student.");
  if (wanted.length > 300) return fail(res, 400, "Issue at most 300 certificates at a time.");
  if (wanted.some((w) => !mongoose.isValidObjectId(w?.enrollment))) return fail(res, 400, "A chosen student was not found. Refresh the page.");

  const { rules, error: ruleError } = readRules(req.body, await examsOfBatch(batch));
  if (ruleError) return fail(res, 400, ruleError);

  const ids = [...new Set(wanted.map((w) => String(w.enrollment)))];
  const enrollments = await Enrollment.find({ _id: { $in: ids }, batch: batch._id }).populate("student", "studentId name gender").lean();
  const byId = Object.fromEntries(enrollments.filter((e) => e.student).map((e) => [idOf(e), e]));
  const standingOf = await loadStanding(Object.values(byId), rules.exam);
  const already = new Set((await BatchCertificate.find({ enrollment: { $in: ids } }).select("enrollment").lean()).map((c) => idOf(c.enrollment)));

  // Check everybody first, so a mistake in one row does not leave the batch half issued.
  const ready = [];
  for (const id of ids) {
    const e = byId[id];
    if (!e) return fail(res, 400, "A chosen student is not in this batch. Refresh the page.");
    if (already.has(id)) return fail(res, 400, `${e.student.name} already has a certificate for this batch.`);
    const standing = standingOf(e);
    const reason = notPassed(e, rules, standing);
    if (reason) return fail(res, 400, `${e.student.name}: ${reason}.`);
    const names = readNames(wanted.find((w) => String(w.enrollment) === id), e.student.name);
    if (names.error) return fail(res, 400, names.error);
    ready.push({ e, names: names.data, division: rules.exam && req.body.showGrade !== false ? standing.result.division || "" : "" });
  }

  for (const { e, names, division } of ready) {
    await BatchCertificate.create({
      ...shared,
      ...names,
      division,
      token: newToken(),
      certificateNo: await nextCertificateNo(),
      enrollment: e._id,
      student: e.student._id,
      studentCode: e.student.studentId,
      gender: e.student.gender || "Male",
      batch: batch._id,
      course: batch.course,
      exam: rules.exam?._id || null,
      issuedBy: req.user?._id || null,
    });
    await Enrollment.updateOne({ _id: e._id }, { $set: { certificateIssued: true } });
  }
  res.status(201).json({ success: true, message: `${ready.length} certificate(s) issued.` });
});

// PUT /certificates/:id: corrects a certificate. Its number and link stay the same.
const updateCertificate = wrap(async (req, res) => {
  const c = await BatchCertificate.findById(req.params.id);
  if (!c) return fail(res, 404, "Certificate not found.");
  const shared = readShared(req.body);
  if (shared.error) return fail(res, 400, shared.error);
  const names = readNames(req.body, "Student");
  if (names.error) return fail(res, 400, names.error);
  Object.assign(c, shared.data, names.data);
  await c.save();
  res.json({ success: true, message: "Certificate updated.", certificate: c });
});

// PUT /certificates/:id/status { status }: a revoked certificate stops opening from its link.
const setCertificateStatus = wrap(async (req, res) => {
  if (!["Valid", "Revoked"].includes(req.body.status)) return fail(res, 400, "Choose Valid or Revoked.");
  const c = await BatchCertificate.findByIdAndUpdate(req.params.id, { status: req.body.status }, { returnDocument: "after" });
  if (!c) return fail(res, 404, "Certificate not found.");
  await Enrollment.updateOne({ _id: c.enrollment }, { $set: { certificateIssued: c.status === "Valid" } });
  res.json({ success: true, message: c.status === "Valid" ? "Certificate restored." : "Certificate revoked.", certificate: c });
});

const deleteCertificate = wrap(async (req, res) => {
  const c = await BatchCertificate.findByIdAndDelete(req.params.id);
  if (!c) return fail(res, 404, "Certificate not found.");
  await Enrollment.updateOne({ _id: c.enrollment }, { $set: { certificateIssued: false } });
  res.json({ success: true, message: "Certificate deleted." });
});

// GET /public/certificates/:token (the QR code). Every failure looks the same,
// so a guessed link tells nobody whether a certificate exists.
const viewCertificate = wrap(async (req, res) => {
  res.set({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" });
  const token = String(req.params.token || "");
  const c = TOKEN.test(token)
    ? await BatchCertificate.findOne({ token, status: "Valid" })
      .select("-_id token certificateNo studentName studentNameAr studentCode gender courseName courseNameAr batchName batchNameAr startDate endDate division issueDate")
      .lean()
    : null;
  if (!c) return fail(res, 404, "Certificate not found.");
  res.json({ success: true, certificate: c });
});

module.exports = { getBatchCertificates, issueCertificates, updateCertificate, setCertificateStatus, deleteCertificate, viewCertificate };
