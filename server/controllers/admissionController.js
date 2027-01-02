const AdmissionApplication = require("../models/AdmissionApplication");
const Student = require("../models/Student");
const Batch = require("../models/Batch");
const bcrypt = require("bcryptjs");
const { generatePassword } = require("../utils/password");
const { generateStudentId, enrollStudent } = require("./studentController");
const { fail, wrap, pick } = require("../utils/http");
const { phoneKey, studentsByNumber } = require("../utils/sameNumber");
const { alertEnrollment } = require("../services/emailAlerts");
const { verify, bearer, loadStudent } = require("../middlewares/authMiddleware");

// A signed-in student sending the form (optional; visitors need no sign-in).
const optionalStudent = async (req) => {
  try {
    return await loadStudent(verify(bearer(req)));
  } catch {
    return null;
  }
};

// Public: the website's Enroll form.
const submitApplication = wrap(async (req, res) => {
  const me = await optionalStudent(req);
  if (me) {
    // Fill from the profile; the student may still give another mobile to call.
    for (const k of ["name", "email", "gender"]) if (!req.body[k] && me[k]) req.body[k] = me[k];
    if (!req.body.mobile && me.mobile) req.body.mobile = me.mobile;
    if (!req.body.address && me.presentAddress) req.body.address = me.presentAddress;
  }
  const raw = pick(req.body, ["name", "mobile", "email", "gender", "age", "address", "course", "batch", "message", "quranTilawat", "arabicLevel"]);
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
  const LEVELS = ["Very good", "Good", "Medium"];
  if (!LEVELS.includes(data.quranTilawat)) data.quranTilawat = "";
  if (!LEVELS.includes(data.arabicLevel)) data.arabicLevel = "";
  if (me) data.existingStudent = me._id;
  // Ignore the same request sent again while it is still open (or within a day).
  const who = me ? { $or: [{ existingStudent: me._id }, { mobile }] } : { mobile };
  const dup = await AdmissionApplication.findOne({
    ...who,
    course: data.course,
    $and: [{ $or: [{ status: { $in: ["New", "Approved", "Contacted"] } }, { createdAt: { $gte: new Date(Date.now() - 864e5) } }] }],
  });
  if (dup) return res.status(200).json({ success: true, message: "We already have your request. We will call you soon." });
  alertEnrollment(await AdmissionApplication.create(data));
  res.status(201).json({ success: true, message: "Request received. We will call you soon." });
});

const getApplications = wrap(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.course) filter.course = req.query.course;
  const list = await AdmissionApplication.find(filter)
    .populate("course", "name nameBn")
    .populate("batch", "name code")
    .populate("student", "studentId name")
    .populate("existingStudent", "studentId name photo")
    .sort({ createdAt: -1 })
    .limit(500)
    .lean();
  // Warn the office when an open request's number already belongs to a student.
  const open = list.filter((a) => !a.student && !a.existingStudent && a.status !== "Rejected");
  const found = await studentsByNumber(open.map((a) => a.mobile));
  for (const a of open) a.sameNumber = found[phoneKey(a.mobile)] || [];
  res.json(list);
});

const updateApplication = wrap(async (req, res) => {
  const data = pick(req.body, ["status", "adminNote", "course", "batch"]);
  if (data.status !== undefined && !AdmissionApplication.STATUSES.includes(data.status)) return fail(res, 400, "Unknown status.");
  if (data.status === "Admitted") return fail(res, 400, "Use Admit to admit a student.");
  if (data.status === "Approved") data.approvedAt = new Date();
  if (data.status === "Contacted") data.calledAt = new Date();
  const app = await AdmissionApplication.findByIdAndUpdate(req.params.id, { ...data, handledBy: req.user?._id }, { returnDocument: "after" });
  if (!app) return fail(res, 404, "Application not found.");
  res.json({ success: true, application: app });
});

// Turn an application into a student (+ enrollment when a batch is chosen).
const admitApplication = wrap(async (req, res) => {
  const app = await AdmissionApplication.findById(req.params.id);
  if (!app) return fail(res, 404, "Application not found.");
  if (app.student) return fail(res, 400, "This application is already admitted.");

  // The number already belongs to a student: staff must say if this is the same person,
  // so nobody gets a second Student ID by mistake.
  if (!app.existingStudent) {
    const matches = (await studentsByNumber([app.mobile]))[phoneKey(app.mobile)] || [];
    const same = req.body.sameStudent && matches.find((s) => String(s._id) === String(req.body.sameStudent));
    if (same) app.existingStudent = same._id;
    else if (matches.length && req.body.differentPerson !== true) {
      return fail(res, 409, "This mobile number already belongs to a student. Please choose if it is the same person.", { sameNumber: matches });
    } else if (req.body.sameStudent) return fail(res, 400, "This student no longer has the same mobile number. Please refresh the page.");
  }

  // A current student asking for another course: enroll them, no new profile.
  if (app.existingStudent) {
    const existing = await Student.findById(app.existingStudent);
    if (!existing) return fail(res, 404, "This student's profile was not found.");
    if (["Pending", "Rejected"].includes(existing.approval)) return fail(res, 400, "This student's account is not approved yet. Approve it in Student Sign-ups first.");
    const batchId = req.body.batch || app.batch;
    if (!batchId) return fail(res, 400, "Please choose a batch for this student.");
    let enrollment;
    try {
      enrollment = await enrollStudent(existing, batchId, { createdBy: req.user?._id });
    } catch (err) {
      if (err.code === 11000) return fail(res, 400, `${existing.name} (${existing.studentId}) is already in this batch. You can reject this request.`);
      return fail(res, err.status || 400, err.message);
    }
    app.status = "Admitted";
    app.student = existing._id;
    app.batch = batchId;
    app.handledBy = req.user?._id;
    await app.save();
    return res.json({ success: true, message: "Student enrolled.", student: existing, enrollment, existing: true });
  }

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
    remarks: [app.message, app.quranTilawat && `Quran tilawat: ${app.quranTilawat}`, app.arabicLevel && `Arabic: ${app.arabicLevel}`].filter(Boolean).join("\n"),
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
  if (enrollment) app.batch = batch;
  app.handledBy = req.user?._id;
  await app.save();
  res.json({ success: true, message: "Student admitted.", student, enrollment, password, warning });
});

// Admin: read the request form (a phone or walk-in request, or a correction).
const readRequest = async (body) => {
  const data = pick(body, ["name", "mobile", "email", "gender", "age", "address", "course", "batch", "message", "quranTilawat", "arabicLevel"]);
  Object.keys(data).forEach((k) => { data[k] = String(data[k] ?? "").trim().slice(0, k === "message" ? 1000 : 300); });
  if (!data.name || data.name.length < 2) return { error: "Please write the name." };
  data.mobile = String(data.mobile || "").replace(/[^\d+]/g, "");
  if (data.mobile.replace(/\D/g, "").length < 10) return { error: "Please write a valid mobile number." };
  if (data.gender && !["Male", "Female"].includes(data.gender)) return { error: "Choose a valid gender." };
  data.course = data.course || null;
  data.batch = data.batch || null;
  if (data.batch) {
    const batch = await Batch.findById(data.batch).select("course").lean();
    if (!batch || String(batch.course) !== String(data.course)) return { error: "This batch does not belong to the chosen course." };
  }
  return { data };
};

const createApplication = wrap(async (req, res) => {
  const { data, error } = await readRequest(req.body || {});
  if (error) return fail(res, 400, error);
  const application = await AdmissionApplication.create({ ...data, handledBy: req.user?._id });
  res.status(201).json({ success: true, message: "Request added.", application });
});

const editApplication = wrap(async (req, res) => {
  const app = await AdmissionApplication.findById(req.params.id);
  if (!app) return fail(res, 404, "Application not found.");
  if (app.student) return fail(res, 400, "This person is already admitted. Edit the student's profile instead.");
  const { data, error } = await readRequest(req.body || {});
  if (error) return fail(res, 400, error);
  Object.assign(app, data, { handledBy: req.user?._id });
  await app.save();
  res.json({ success: true, message: "Request saved.", application: app });
});

const deleteApplication = wrap(async (req, res) => {
  await AdmissionApplication.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

// Student portal: the student's own enrollment requests.
const getMyApplications = wrap(async (req, res) => {
  const list = await AdmissionApplication.find({ existingStudent: req.student._id })
    .select("course batch status createdAt approvedAt calledAt")
    .populate("course", "name nameBn")
    .populate("batch", "name code")
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();
  res.json(list);
});

module.exports = { getMyApplications, submitApplication, getApplications, createApplication, editApplication, updateApplication, admitApplication, deleteApplication };
