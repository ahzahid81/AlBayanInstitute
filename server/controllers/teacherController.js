const bcrypt = require("bcryptjs");
const Teacher = require("../models/Teacher");
const Batch = require("../models/Batch");
const { wrap, fail, escapeRegex } = require("../utils/http");
const { generatePassword, MIN_STAFF_PASSWORD } = require("../utils/password");

const ROLES = ["admin", "teacher", "account-manager"];
const str = (v) => (typeof v === "string" ? v.trim() : "");
const emailTaken = (email, exceptId) =>
  Teacher.exists({ email: new RegExp("^" + escapeRegex(email) + "$", "i"), ...(exceptId ? { _id: { $ne: exceptId } } : {}) });

// Attach each teacher's batches (Batch.teachers is the source of truth).
const withBatches = async (teachers) => {
  const batches = await Batch.find({ teachers: { $in: teachers.map((t) => t._id) } }).select("name code status teachers course").populate("course", "name").lean();
  return teachers.map((t) => ({
    ...(t.toJSON ? t.toJSON() : t),
    batches: batches.filter((b) => b.teachers.some((x) => x.toString() === t._id.toString())).map(({ teachers: _t, ...b }) => b),
  }));
};

// GET /teachers (any staff): names and roles, for pickers.
const getTeachers = wrap(async (req, res) => {
  const teachers = await Teacher.find().select("name role").sort({ createdAt: 1 });
  res.json(await withBatches(teachers));
});

// GET /teachers/manage (admin): accounts with last activity. Passwords are never returned.
const getTeachersManage = wrap(async (req, res) => {
  const teachers = await Teacher.find().select("name email role lastLogin lastActive createdAt").sort({ createdAt: 1 });
  res.json(await withBatches(teachers));
});

// POST /teachers/create (admin). Without a password a strong one is generated and shown once.
const createTeacher = wrap(async (req, res) => {
  const name = str(req.body.name);
  const email = str(req.body.email).toLowerCase();
  const role = ROLES.includes(req.body.role) ? req.body.role : "teacher";
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return fail(res, 400, "Name and a valid email are required.");
  if (await emailTaken(email)) return fail(res, 400, "This email is already used.");
  const given = str(req.body.password);
  if (given && given.length < MIN_STAFF_PASSWORD) return fail(res, 400, `Password must be at least ${MIN_STAFF_PASSWORD} characters.`);
  const password = given || generatePassword();
  const teacher = await Teacher.create({ name, email, role, password: await bcrypt.hash(password, 10), passwordChangedAt: new Date() });
  res.status(201).json({ message: "Staff account created", teacher, password });
});

const otherAdmins = (id) => Teacher.countDocuments({ role: "admin", _id: { $ne: id } });

// PUT /teachers/:id (admin)
const updateTeacher = wrap(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) return fail(res, 404, "Staff member not found.");
  const name = str(req.body.name);
  const email = str(req.body.email).toLowerCase();
  const role = req.body.role;
  const password = str(req.body.password);

  if (name) teacher.name = name;
  if (email && email !== teacher.email) {
    if (!/^\S+@\S+\.\S+$/.test(email)) return fail(res, 400, "Please enter a valid email.");
    if (await emailTaken(email, teacher._id)) return fail(res, 400, "This email is already used.");
    teacher.email = email;
  }
  if (role && role !== teacher.role) {
    if (!ROLES.includes(role)) return fail(res, 400, "Unknown role.");
    if (teacher.role === "admin" && !(await otherAdmins(teacher._id))) return fail(res, 400, "The institute needs at least one admin.");
    teacher.role = role;
    teacher.passwordChangedAt = new Date(); // sign out old sessions with the old role
  }
  if (password) {
    if (password.length < MIN_STAFF_PASSWORD) return fail(res, 400, `Password must be at least ${MIN_STAFF_PASSWORD} characters.`);
    teacher.password = await bcrypt.hash(password, 10);
    teacher.passwordChangedAt = new Date();
  }
  await teacher.save();
  res.json({ message: "Saved", teacher });
});

// PUT /teachers/:id/reset-password (admin): new random password, shown once; old sessions end.
const resetTeacherPassword = wrap(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) return fail(res, 404, "Staff member not found.");
  const password = generatePassword();
  teacher.password = await bcrypt.hash(password, 10);
  teacher.passwordChangedAt = new Date();
  await teacher.save();
  res.json({ message: "New password created", password });
});

// DELETE /teachers/:id (admin)
const deleteTeacher = wrap(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) return fail(res, 400, "You cannot delete your own account.");
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) return fail(res, 404, "Staff member not found.");
  if (teacher.role === "admin" && !(await otherAdmins(teacher._id))) return fail(res, 400, "The institute needs at least one admin.");
  await Batch.updateMany({ teachers: teacher._id }, { $pull: { teachers: teacher._id } });
  await teacher.deleteOne();
  res.json({ message: "Deleted" });
});

module.exports = { getTeachers, getTeachersManage, createTeacher, updateTeacher, resetTeacherPassword, deleteTeacher };
