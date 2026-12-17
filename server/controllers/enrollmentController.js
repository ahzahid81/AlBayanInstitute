const Enrollment = require("../models/Enrollment");
const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const PaymentItem = require("../models/PaymentItem");
const { enrollStudent } = require("./studentController");
const { fail, wrap, pick } = require("../utils/http");

const getEnrollments = wrap(async (req, res) => {
  const filter = {};
  ["student", "batch", "course", "status"].forEach((k) => { if (req.query[k]) filter[k] = req.query[k]; });
  const list = await Enrollment.find(filter)
    .populate("student", "studentId name nameBn mobile photo gender status")
    .populate("course", "name nameBn code")
    .populate("batch", "name code status startDate endDate")
    .sort({ enrollDate: -1 })
    .lean();
  res.json(list);
});

const createEnrollment = wrap(async (req, res) => {
  const { student: studentRef, batch, roll, enrollDate, remarks } = req.body;
  const student = await Student.findById(studentRef);
  if (!student) return fail(res, 404, "Student not found.");
  if (!batch) return fail(res, 400, "Please choose a batch.");
  try {
    const enrollment = await enrollStudent(student, batch, { roll, enrollDate, remarks, createdBy: req.user?._id });
    res.status(201).json({ success: true, message: "Student enrolled.", enrollment });
  } catch (err) {
    if (err.code === 11000) return fail(res, 409, "The student is already in this batch.");
    return fail(res, err.status || 500, err.message);
  }
});

const updateEnrollment = wrap(async (req, res) => {
  const enrollment = await Enrollment.findById(req.params.id);
  if (!enrollment) return fail(res, 404, "Enrollment not found.");
  const data = pick(req.body, ["roll", "enrollDate", "status", "remarks", "certificateIssued", "completedAt"]);
  if (data.status && data.status !== enrollment.status) {
    if (["Completed", "Dropped"].includes(data.status) && !data.completedAt) data.completedAt = new Date();
    if (data.status === "Active") data.completedAt = null;
  }
  Object.assign(enrollment, data);
  await enrollment.save();
  res.json({ success: true, message: "Enrollment updated.", enrollment });
});

// Move a student to another batch of the same or another course.
const transferEnrollment = wrap(async (req, res) => {
  const enrollment = await Enrollment.findById(req.params.id).populate("student");
  if (!enrollment) return fail(res, 404, "Enrollment not found.");
  if (!req.body.batch) return fail(res, 400, "Please choose the new batch.");
  const next = await enrollStudent(enrollment.student, req.body.batch, { createdBy: req.user?._id, remarks: `Transferred from batch ${enrollment.batch}` });
  enrollment.status = "Dropped";
  enrollment.completedAt = new Date();
  enrollment.remarks = `${enrollment.remarks ? enrollment.remarks + " " : ""}Transferred.`.trim();
  await enrollment.save();
  res.json({ success: true, message: "Student transferred.", enrollment: next });
});

const deleteEnrollment = wrap(async (req, res) => {
  const [paid, att] = await Promise.all([
    PaymentItem.countDocuments({ enrollment: req.params.id }),
    Attendance.countDocuments({ enrollment: req.params.id }),
  ]);
  if (paid || att) return fail(res, 400, "This enrollment has payments or attendance. Mark it Dropped instead.");
  const enrollment = await Enrollment.findByIdAndDelete(req.params.id);
  if (!enrollment) return fail(res, 404, "Enrollment not found.");
  res.json({ success: true, message: "Enrollment removed." });
});

module.exports = { getEnrollments, createEnrollment, updateEnrollment, transferEnrollment, deleteEnrollment };
