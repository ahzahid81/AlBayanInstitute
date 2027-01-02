const mongoose = require("mongoose");
const XLSX = require("xlsx");
const bcrypt = require("bcryptjs");

const Student = require("../models/Student");
const Counter = require("../models/Counter");
const Enrollment = require("../models/Enrollment");
const Batch = require("../models/Batch");
const { fail, wrap, pick, escapeRegex } = require("../utils/http");
const { generatePassword } = require("../utils/password");
const { removeStoredUrls } = require("../utils/imageStore");

// Student ID: AB + 2-digit year + 4-digit serial, e.g. AB260001.
// Portal passwords are random and shown to the office once (admission, reset, import).
const generateStudentId = async (date = new Date()) => {
  const yy = String(new Date(date).getFullYear()).slice(-2);
  const key = `AB-${yy}`;
  const counter = await Counter.findOneAndUpdate({ key }, { $inc: { value: 1 } }, { returnDocument: "after", upsert: true });
  return `AB${yy}${String(counter.value).padStart(4, "0")}`;
};

const PROFILE_FIELDS = [
  "name", "nameBn", "mobile", "email", "gender", "dateOfBirth", "bloodGroup", "nationality",
  "occupation", "education", "fatherName", "motherName", "guardianName", "guardianRelation",
  "guardianMobile", "emergencyContact", "presentAddress", "permanentAddress", "admissionDate",
  "admissionNo", "status", "remarks",
];

const cleanMobile = (v = "") => String(v).replace(/[^\d+]/g, "");

// Enroll a student in a batch (used by admission, applications and the profile page).
const enrollStudent = async (student, batchId, { roll = "", enrollDate, createdBy = null, remarks = "" } = {}) => {
  const batch = await Batch.findById(batchId);
  if (!batch) {
    const err = new Error("Batch not found.");
    err.status = 404;
    throw err;
  }
  if (batch.capacity > 0) {
    const count = await Enrollment.countDocuments({ batch: batch._id, status: "Active" });
    if (count >= batch.capacity) {
      const err = new Error(`Batch ${batch.name} is full (${batch.capacity} seats).`);
      err.status = 400;
      throw err;
    }
  }
  if (!roll) {
    const n = await Enrollment.countDocuments({ batch: batch._id });
    roll = String(n + 1);
  }
  return Enrollment.create({
    student: student._id,
    studentId: student.studentId,
    course: batch.course,
    batch: batch._id,
    roll,
    enrollDate: enrollDate || new Date(),
    createdBy,
    remarks,
  });
};

// =====================================================
// CREATE (admission): profile + optional enrollment in one batch
// =====================================================
const createStudent = wrap(async (req, res) => {
  const data = pick(req.body, PROFILE_FIELDS);
  data.mobile = cleanMobile(data.mobile);
  if (!data.name) return fail(res, 400, "Student name is required.");
  if (!data.mobile) return fail(res, 400, "Mobile number is required.");
  if (!["Male", "Female"].includes(data.gender)) return fail(res, 400, "Please choose gender.");
  if (req.file) data.photo = `/uploads/students/${req.file.filename}`;

  data.studentId = await generateStudentId(data.admissionDate || new Date());
  const password = generatePassword(8);
  data.password = await bcrypt.hash(password, 10);
  data.passwordChangedAt = new Date();

  const student = await Student.create(data);

  let enrollment = null;
  if (req.body.batch) {
    try {
      enrollment = await enrollStudent(student, req.body.batch, {
        roll: req.body.roll,
        enrollDate: data.admissionDate,
        createdBy: req.user?._id,
      });
    } catch (err) {
      return res.status(201).json({ success: true, student, enrollment: null, password, warning: err.message });
    }
  }

  res.status(201).json({ success: true, message: "Student admitted.", student, enrollment, password });
});

// =====================================================
// LIST: filter by course / batch / status / search
// =====================================================
// Website sign-ups that an admin has not approved are not students yet.
const NOT_APPROVED = ["Pending", "Rejected"];
const buildListFilter = async (q) => {
  const filter = { approval: { $nin: NOT_APPROVED } };
  if (q.status) filter.status = q.status;
  if (q.gender) filter.gender = q.gender;
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), "i");
    filter.$or = [{ name: rx }, { studentId: rx }, { mobile: rx }, { guardianMobile: rx }, { nameBn: rx }];
  }
  if (q.batch || q.course) {
    const enrFilter = {};
    if (q.batch) enrFilter.batch = q.batch;
    if (q.course) enrFilter.course = q.course;
    if (q.enrollmentStatus) enrFilter.status = q.enrollmentStatus;
    const ids = await Enrollment.distinct("student", enrFilter);
    filter._id = { $in: ids };
  }
  return filter;
};

const attachEnrollments = async (students) => {
  const ids = students.map((s) => s._id);
  const enrollments = await Enrollment.find({ student: { $in: ids } })
    .populate("course", "name nameBn code")
    .populate("batch", "name code status")
    .sort({ enrollDate: -1 })
    .lean();
  const map = {};
  enrollments.forEach((e) => {
    const k = e.student.toString();
    (map[k] = map[k] || []).push(e);
  });
  return students.map((s) => ({ ...s, enrollments: map[s._id.toString()] || [] }));
};

const getStudents = wrap(async (req, res) => {
  const filter = await buildListFilter(req.query);
  const students = await Student.find(filter).sort({ studentId: 1 }).lean();
  res.json(await attachEnrollments(students));
});

const getStudentsManage = wrap(async (req, res) => {
  const filter = await buildListFilter(req.query);
  const students = await Student.find(filter).sort({ studentId: 1 }).lean();
  res.json(await attachEnrollments(students));
});

const getStudent = wrap(async (req, res) => {
  const student = await Student.findById(req.params.id).lean();
  if (!student) return fail(res, 404, "Student not found.");
  const [withEnr] = await attachEnrollments([student]);
  res.json(withEnr);
});

const updateStudent = wrap(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return fail(res, 404, "Student not found.");
  const data = pick(req.body, PROFILE_FIELDS);
  if (data.mobile !== undefined) data.mobile = cleanMobile(data.mobile);
  if (data.name === "") return fail(res, 400, "Student name is required.");
  if (data.mobile === "") return fail(res, 400, "Mobile number is required.");
  if (req.file) data.photo = `/uploads/students/${req.file.filename}`;
  const oldPhoto = student.photo;
  Object.assign(student, data);
  await student.save();
  if (student.photo !== oldPhoto) await removeStoredUrls(oldPhoto);
  res.json({ success: true, message: "Student updated.", student });
});

const deleteStudent = wrap(async (req, res) => {
  const PaymentItem = require("../models/PaymentItem");
  const paid = await PaymentItem.countDocuments({ student: req.params.id });
  if (paid > 0) {
    return fail(res, 400, "This student has payment records. Mark the student Inactive instead of deleting.");
  }
  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) return fail(res, 404, "Student not found.");
  await Enrollment.deleteMany({ student: student._id });
  await removeStoredUrls(student.photo);
  res.json({ success: true, message: "Student deleted." });
});

const resetPassword = wrap(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return fail(res, 404, "Student not found.");
  const password = generatePassword(8);
  student.password = await bcrypt.hash(password, 10);
  student.passwordChangedAt = new Date();
  await student.save();
  res.json({ success: true, message: "New portal password created.", password });
});

const searchStudents = wrap(async (req, res) => {
  const q = String(req.query.q || req.query.search || "").trim();
  if (!q) return res.json([]);
  const rx = new RegExp(escapeRegex(q), "i");
  const students = await Student.find({ approval: { $nin: NOT_APPROVED }, $or: [{ name: rx }, { studentId: rx }, { mobile: rx }] })
    .select("studentId name mobile photo gender status")
    .limit(20)
    .lean();
  res.json(await attachEnrollments(students));
});

// =====================================================
// IMPORT FROM EXCEL
// Columns: Name, Mobile, Gender, Father Name, Address, Email, Batch Code
// =====================================================
const importStudents = wrap(async (req, res) => {
  if (!req.file) return fail(res, 400, "Please upload an Excel file.");
  const wb = XLSX.read(req.file.buffer, { type: "buffer" });
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
  const get = (row, ...names) => {
    for (const n of names) {
      const key = Object.keys(row).find((k) => k.trim().toLowerCase() === n);
      if (key && String(row[key]).trim()) return String(row[key]).trim();
    }
    return "";
  };
  const batches = await Batch.find().select("code").lean();
  const batchByCode = Object.fromEntries(batches.map((b) => [b.code.toUpperCase(), b._id]));

  let created = 0;
  const errors = [];
  const credentials = [];
  for (const [i, row] of rows.entries()) {
    const name = get(row, "name", "student name");
    const mobile = cleanMobile(get(row, "mobile", "phone", "mobile number"));
    const g = get(row, "gender").toLowerCase();
    const gender = ["female", "f", "girl"].includes(g) ? "Female" : "Male";
    if (!name || !mobile) {
      errors.push(`Row ${i + 2}: name and mobile are required.`);
      continue;
    }
    let password = "";
    try {
      const studentId = await generateStudentId();
      const student = await Student.create({
        studentId,
        name,
        mobile,
        gender,
        fatherName: get(row, "father name", "father"),
        presentAddress: get(row, "address", "present address"),
        email: get(row, "email"),
        password: await bcrypt.hash((password = generatePassword(8)), 10),
        passwordChangedAt: new Date(),
      });
      credentials.push({ studentId, name, mobile, password });
      const code = get(row, "batch code", "batch").toUpperCase();
      if (code && batchByCode[code]) await enrollStudent(student, batchByCode[code], { createdBy: req.user?._id });
      created += 1;
    } catch (err) {
      errors.push(`Row ${i + 2}: ${err.message}`);
    }
  }
  res.json({ success: true, message: `${created} students imported.`, created, errors, credentials });
});

// =====================================================
// WEBSITE SIGN-UPS (admin approves or rejects)
// =====================================================
const getSignups = wrap(async (req, res) => {
  const approval = ["Pending", "Rejected", "Approved"].includes(req.query.approval) ? req.query.approval : "Pending";
  const filter = { selfRegistered: true };
  // ?course=<id> shows one course's sign-ups only.
  if (/^[a-f\d]{24}$/i.test(String(req.query.course || ""))) filter.signupCourse = new mongoose.Types.ObjectId(String(req.query.course));
  const students = await Student.find({ ...filter, approval })
    .populate("signupCourse", "name nameBn")
    .populate("approvalBy", "name")
    .sort({ createdAt: -1 })
    .limit(500)
    .lean();
  const counts = await Student.aggregate([{ $match: filter }, { $group: { _id: "$approval", n: { $sum: 1 } } }]);
  // How many accounts wait in each course (shown beside that course's sign-up link).
  const waiting = await Student.aggregate([
    { $match: { selfRegistered: true, approval: "Pending", signupCourse: { $ne: null } } },
    { $group: { _id: "$signupCourse", n: { $sum: 1 } } },
  ]);
  res.json({
    students,
    counts: Object.fromEntries(counts.map((c) => [c._id, c.n])),
    waiting: Object.fromEntries(waiting.map((w) => [String(w._id), w.n])),
  });
});

const setApproval = (approval) => wrap(async (req, res) => {
  const student = await Student.findOne({ _id: req.params.id, selfRegistered: true });
  if (!student) return fail(res, 404, "Sign-up not found.");
  student.approval = approval;
  student.approvalBy = req.user?._id || null;
  student.approvalAt = new Date();
  await student.save();
  res.json({ success: true, message: approval === "Approved" ? "Student approved." : "Sign-up rejected.", student });
});
const approveSignup = setApproval("Approved");
const rejectSignup = setApproval("Rejected");

module.exports = {
  getSignups,
  approveSignup,
  rejectSignup,
  createStudent,
  getStudents,
  getStudentsManage,
  getStudent,
  updateStudent,
  deleteStudent,
  resetPassword,
  importStudents,
  searchStudents,
  enrollStudent,
  generateStudentId,
};
