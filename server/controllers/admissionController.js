const AdmissionApplication = require("../models/AdmissionApplication");
const Student = require("../models/Student");
const bcrypt = require("bcryptjs");
const { generatePassword } = require("../utils/password");
const { generateStudentId, enrollStudent } = require("./studentController");
const { fail, wrap, pick } = require("../utils/http");

// Public: the website's Apply form.
const submitApplication = wrap(async (req, res) => {
  const raw = pick(req.body, ["name", "mobile", "email", "gender", "age", "address", "course", "batch", "message"]);
  const LIMIT = { message: 1000, address: 300 };
  const data = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, LIMIT[k] || 120) : ""]));
  const isId = (v) => /^[a-f\d]{24}$/i.test(v || "");
  if (!isId(data.course)) data.course = "";
  if (!isId(data.batch)) data.batch = "";
  if (!data.name || String(data.name).length < 2) return fail(res, 400, "Please write your name.");
  const mobile = String(data.mobile || "").replace(/[^\d+]/g, "");
  if (mobile.replace(/\D/g, "").length < 10) return fail(res, 400, "Please write a valid mobile number.");
  data.mobile = mobile;
  if (!data.course) data.course = null;
  if (!data.batch) data.batch = null;
  if (!["Male", "Female"].includes(data.gender)) data.gender = "";
  // Ignore an identical application sent again within a day.
  const dup = await AdmissionApplication.findOne({ mobile, course: data.course, createdAt: { $gte: new Date(Date.now() - 864e5) } });
  if (dup) return res.status(200).json({ success: true, message: "We already have your application. We will call you soon." });
  await AdmissionApplication.create(data);
  res.status(201).json({ success: true, message: "Application received. We will call you soon." });
});

const getApplications = wrap(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.course) filter.course = req.query.course;
  const list = await AdmissionApplication.find(filter)
    .populate("course", "name nameBn")
    .populate("batch", "name code")
    .populate("student", "studentId name")
    .sort({ createdAt: -1 })
    .limit(500)
    .lean();
  res.json(list);
});

const updateApplication = wrap(async (req, res) => {
  const data = pick(req.body, ["status", "adminNote", "course", "batch"]);
  const app = await AdmissionApplication.findByIdAndUpdate(req.params.id, { ...data, handledBy: req.user?._id }, { returnDocument: "after" });
  if (!app) return fail(res, 404, "Application not found.");
  res.json({ success: true, application: app });
});

// Turn an application into a student (+ enrollment when a batch is chosen).
const admitApplication = wrap(async (req, res) => {
  const app = await AdmissionApplication.findById(req.params.id);
  if (!app) return fail(res, 404, "Application not found.");
  if (app.student) return fail(res, 400, "This application is already admitted.");
  const gender = req.body.gender || app.gender;
  if (!["Male", "Female"].includes(gender)) return fail(res, 400, "Please choose gender before admitting.");
  const batch = req.body.batch || app.batch;

  const studentId = await generateStudentId();
  const password = generatePassword(8);
  const student = await Student.create({
    studentId,
    name: app.name,
    mobile: app.mobile,
    email: app.email,
    gender,
    presentAddress: app.address,
    password: await bcrypt.hash(password, 10),
    passwordChangedAt: new Date(),
    remarks: app.message,
  });
  let enrollment = null;
  let warning = "";
  if (batch) {
    try {
      enrollment = await enrollStudent(student, batch, { createdBy: req.user?._id });
    } catch (err) {
      warning = err.message;
    }
  }
  app.status = "Admitted";
  app.student = student._id;
  app.handledBy = req.user?._id;
  await app.save();
  res.json({ success: true, message: "Student admitted.", student, enrollment, password, warning });
});

const deleteApplication = wrap(async (req, res) => {
  await AdmissionApplication.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

module.exports = { submitApplication, getApplications, updateApplication, admitApplication, deleteApplication };
