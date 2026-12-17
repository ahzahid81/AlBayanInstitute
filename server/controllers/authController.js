const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Teacher = require("../models/Teacher");
const Student = require("../models/Student");
const { generatePassword, MIN_STAFF_PASSWORD } = require("../utils/password");
const { escapeRegex } = require("../utils/http");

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

module.exports = { registerTeacher, loginTeacher, loginStudent };
