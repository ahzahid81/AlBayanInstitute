const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Teacher = require("../models/Teacher");
const fs = require("fs");
const Student = require("../models/Student");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const AdmissionApplication = require("../models/AdmissionApplication");
const { generatePassword, MIN_STAFF_PASSWORD, MIN_STUDENT_PASSWORD } = require("../utils/password");
const { escapeRegex } = require("../utils/http");
const { removeStoredImage } = require("../utils/imageStore");
const { alertSignup, alertEnrollment } = require("../services/emailAlerts");

const ROLES = ["admin", "teacher", "account-manager"];
const sign = (payload) => jwt.sign(payload, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "7d" });
const str = (v) => (typeof v === "string" ? v.trim() : "");
const exact = (v) => new RegExp("^" + escapeRegex(v) + "$", "i");
const findByEmail = (email, withPassword = false) => {
  const q = Teacher.findOne({ email: exact(email) });
  return withPassword ? q.select("+password") : q;
};
// Compared against when the account does not exist, so the answer and timing are the same.
const DUMMY_HASH = bcrypt.hashSync("no-such-account", 10);

// POST /api/auth/register (admin only). The Teachers page uses /teachers/create.
const registerTeacher = async (req, res) => {
  try {
    const name = str(req.body.name);
    const email = str(req.body.email).toLowerCase();
    const role = ROLES.includes(req.body.role) ? req.body.role : "teacher";
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: "Name and a valid email are required." });
    if (await findByEmail(email)) return res.status(400).json({ message: "This email is already used." });
    const given = str(req.body.password);
    if (given && given.length < MIN_STAFF_PASSWORD) return res.status(400).json({ message: `Password must be at least ${MIN_STAFF_PASSWORD} characters.` });
    const password = given || generatePassword();
    const teacher = await Teacher.create({ name, email, role, password: await bcrypt.hash(password, 10), passwordChangedAt: new Date() });
    return res.status(201).json({ message: "Staff account created", teacher, password: given ? undefined : password });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not create the account." });
  }
};

// POST /api/auth/login
const loginTeacher = async (req, res) => {
  try {
    const email = str(req.body.email);
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (!email || !password) return res.status(400).json({ message: "Email and password are required." });
    const teacher = await findByEmail(email, true);
    const ok = await bcrypt.compare(password, teacher?.password || DUMMY_HASH);
    if (!teacher || !ok) return res.status(401).json({ message: "Wrong email or password." });

    const token = sign({ id: teacher._id, role: teacher.role });
    teacher.lastLogin = new Date();
    await teacher.save();
    return res.status(200).json({ message: "Login Successful", token, teacher: teacher.toJSON() });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not sign in right now." });
  }
};

// POST /api/auth/student-login
const loginStudent = async (req, res) => {
  try {
    const studentId = str(req.body.studentId);
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (!studentId || !password) return res.status(400).json({ message: "Student ID and password are required." });
    const student = await Student.findOne({ studentId: exact(studentId), status: "Active" }).select("+password");
    const ok = await bcrypt.compare(password, student?.password || DUMMY_HASH);
    if (!student || !ok) return res.status(401).json({ message: "Wrong student ID or password." });
    if (student.approval === "Pending") return res.status(403).json({ message: "Your account is waiting for admin approval. Please try again after the office approves it." });
    if (student.approval === "Rejected") return res.status(403).json({ message: "Your account request was not approved. Please contact the office." });

    const token = sign({ id: student._id, role: "student" });
    return res.status(200).json({
      message: "Login Successful",
      token,
      student: { _id: student._id, studentId: student.studentId, name: student.name, mobile: student.mobile, photo: student.photo },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not sign in right now." });
  }
};

// POST /api/auth/student-register (public, multipart with a "photo" file)
// A new student creates their own portal account: the Student ID is made by the system
// (same AB + year + serial series as office admissions) and the student picks the password.
const COURSE_STATUSES = ["Studying", "Want to study"];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const registerStudent = async (req, res) => {
  // The photo is saved before we check the form; remove it again if the sign-up fails.
  const dropPhoto = () => {
    if (req.file?.path) fs.unlink(req.file.path, () => {});
    if (req.file?.storedKey) removeStoredImage(req.file).catch(() => {});
  };
  const reject = (status, message) => {
    dropPhoto();
    return res.status(status).json({ message });
  };
  try {
    // Loaded here to avoid a require cycle at startup.
    const { generateStudentId } = require("./studentController");
    const name = str(req.body.name).slice(0, 100);
    const mobile = str(req.body.mobile).replace(/[^\d+]/g, "");
    const gender = ["Male", "Female"].includes(req.body.gender) ? req.body.gender : "";
    const email = str(req.body.email).toLowerCase().slice(0, 120);
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const courseId = str(req.body.course);
    const courseStatus = COURSE_STATUSES.includes(req.body.courseStatus) ? req.body.courseStatus : "";

    if (!name) return reject(400, "Please write your full name.");
    if (!/^\+?\d{10,15}$/.test(mobile)) return reject(400, "Please give a valid mobile number.");
    if (!gender) return reject(400, "Please choose your gender.");
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return reject(400, "Please give a valid email or leave it empty.");
    // Photo is required for men; women may leave it out.
    if (!req.file && gender !== "Female") return reject(400, "Please upload your photo.");
    if (!courseStatus) return reject(400, "Please say if you are studying this course now or want to study it.");
    if (!/^[a-f\d]{24}$/i.test(courseId)) return reject(400, "Please choose your course.");
    const course = await Course.findOne({ _id: courseId, isPublic: { $ne: false }, status: { $ne: "Archived" } }).select("name");
    if (!course) return reject(400, "Please choose your course.");
    if (password.length < MIN_STUDENT_PASSWORD || password.length > 100) {
      return reject(400, `Password must be at least ${MIN_STUDENT_PASSWORD} characters.`);
    }

    // Same name and mobile already has an account: send them to sign in instead of making a second one.
    const existing = await Student.findOne({ mobile, name: exact(name) }).select("studentId approval");
    if (existing?.approval === "Pending") {
      // The Student ID is never shown here: anyone could type a name and mobile.
      return reject(409, "You already sent an account request. For another course, choose \"I have a Student ID\" on that course's page. / আপনি আগেই আবেদন করেছেন। অন্য কোর্সের জন্য \"আমার স্টুডেন্ট আইডি আছে\" বাছাই করুন।");
    }
    if (existing?.approval === "Rejected") {
      return reject(409, "Your earlier account request was not approved. Please contact the office.");
    }
    if (existing) {
      return reject(409, "You already have an account. To add this course, choose \"I have a Student ID\" above. If you forgot your ID or password, contact the office. / আপনার অ্যাকাউন্ট আছে। এই কোর্স যোগ করতে উপরে \"আমার স্টুডেন্ট আইডি আছে\" বাছাই করুন।");
    }

    const dob = req.body.dateOfBirth ? new Date(req.body.dateOfBirth) : null;
    const optional = (key, max = 200) => str(req.body[key]).slice(0, max);
    const student = await Student.create({
      studentId: await generateStudentId(),
      password: await bcrypt.hash(password, 10),
      passwordChangedAt: new Date(),
      name,
      mobile,
      gender,
      email,
      photo: req.file ? `/uploads/students/${req.file.filename}` : "",
      dateOfBirth: dob && !Number.isNaN(dob.getTime()) ? dob : undefined,
      nameBn: optional("nameBn", 100),
      bloodGroup: BLOOD_GROUPS.includes(req.body.bloodGroup) ? req.body.bloodGroup : "",
      occupation: optional("occupation", 100),
      education: optional("education", 100),
      fatherName: optional("fatherName", 100),
      motherName: optional("motherName", 100),
      guardianName: optional("guardianName", 100),
      guardianRelation: optional("guardianRelation", 50),
      guardianMobile: optional("guardianMobile", 20).replace(/[^\d+]/g, ""),
      emergencyContact: optional("emergencyContact", 50),
      presentAddress: optional("presentAddress", 300),
      permanentAddress: optional("permanentAddress", 300),
      selfRegistered: true,
      approval: "Pending",
      signupCourse: course._id,
      signupCourseStatus: courseStatus,
      remarks: [
        `Self-registered online. ${courseStatus === "Studying" ? "Studying now" : "Wants to study"}: ${course.name}`,
        optional("remarks", 500),
      ].filter(Boolean).join("\n"),
    });

    alertSignup(student, course, courseStatus);
    // No sign-in yet: an admin approves the account first.
    return res.status(201).json({
      message: "Account request sent",
      pending: true,
      student: { studentId: student.studentId, name: student.name },
    });
  } catch (error) {
    console.error(error);
    dropPhoto();
    return res.status(500).json({ message: "Could not create your account right now. Please try again." });
  }
};

// POST /api/auth/student-add-course  body: { studentId, password, course, courseStatus }
// A student who already has an account opens another course's sign-up link. Their ID and
// password prove who they are; the course goes to Enrollment Requests for the office to
// approve. No second account is made and nothing about the account is sent back.
const requestCourse = async (req, res) => {
  try {
    const studentId = str(req.body.studentId);
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const courseId = str(req.body.course);
    const courseStatus = COURSE_STATUSES.includes(req.body.courseStatus) ? req.body.courseStatus : "";
    if (!studentId || !password) return res.status(400).json({ message: "Student ID and password are required." });
    if (!courseStatus) return res.status(400).json({ message: "Please say if you are studying this course now or want to study it." });
    if (!/^[a-f\d]{24}$/i.test(courseId)) return res.status(400).json({ message: "Please choose your course." });

    const student = await Student.findOne({ studentId: exact(studentId), status: "Active" }).select("+password");
    const ok = await bcrypt.compare(password, student?.password || DUMMY_HASH);
    if (!student || !ok) return res.status(401).json({ message: "Wrong student ID or password. / আইডি বা পাসওয়ার্ড ভুল।" });
    if (student.approval === "Rejected") return res.status(403).json({ message: "Your account request was not approved. Please contact the office." });

    const course = await Course.findOne({ _id: courseId, isPublic: { $ne: false }, status: { $ne: "Archived" } }).select("name");
    if (!course) return res.status(400).json({ message: "This course is not open for sign-up now." });

    if (await Enrollment.exists({ student: student._id, course: course._id, status: "Active" })) {
      return res.json({ state: "enrolled" });
    }
    const waiting = (student.approval === "Pending" && String(student.signupCourse || "") === String(course._id))
      || (await AdmissionApplication.exists({ existingStudent: student._id, course: course._id, status: { $in: ["New", "Approved", "Contacted"] } }));
    if (waiting) return res.json({ state: "waiting" });

    const application = await AdmissionApplication.create({
      name: student.name,
      mobile: student.mobile,
      email: student.email,
      gender: student.gender,
      address: student.presentAddress,
      course: course._id,
      existingStudent: student._id,
      message: `From the course sign-up link. ${courseStatus === "Studying" ? "Says they study this course now." : "Wants to study this course."}`,
    });
    alertEnrollment(application);
    return res.status(201).json({ state: "sent" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not send your request right now. Please try again." });
  }
};

// POST /api/student-portal/password  body: { currentPassword, newPassword }
// A signed-in student changes their own password. Other devices are signed out;
// this one gets a new token.
const changeStudentPassword = async (req, res) => {
  try {
    const current = typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";
    const next = typeof req.body.newPassword === "string" ? req.body.newPassword : "";
    if (next.length < MIN_STUDENT_PASSWORD || next.length > 100) {
      return res.status(400).json({ message: `New password must be at least ${MIN_STUDENT_PASSWORD} characters. / নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।` });
    }
    const student = await Student.findById(req.student._id).select("+password");
    // 400, not 401: the portal signs the student out on a 401.
    if (!(await bcrypt.compare(current, student.password))) return res.status(400).json({ message: "Current password is wrong. / বর্তমান পাসওয়ার্ড ভুল।" });
    if (current === next) return res.status(400).json({ message: "Choose a different new password. / আগেরটি থেকে আলাদা পাসওয়ার্ড দিন।" });
    await Student.updateOne({ _id: student._id }, { $set: { password: await bcrypt.hash(next, 10), passwordChangedAt: new Date() } });
    return res.json({ message: "Password changed. / পাসওয়ার্ড বদলানো হয়েছে।", token: sign({ id: student._id, role: "student" }) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not change the password right now. Please try again." });
  }
};

module.exports = { registerTeacher, loginTeacher, loginStudent, registerStudent, requestCourse, changeStudentPassword };
