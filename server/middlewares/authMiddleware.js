const jwt = require("jsonwebtoken");
const Teacher = require("../models/Teacher");
const Student = require("../models/Student");
const { tokenIsStale } = require("../utils/password");

const bearer = (req) => {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : "";
};

const verify = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
};

const loadStaff = async (decoded) => {
  if (!decoded || decoded.role === "student") return null;
  const teacher = await Teacher.findById(decoded.id);
  if (!teacher || tokenIsStale(decoded, teacher.passwordChangedAt)) return null;
  return teacher;
};

const loadStudent = async (decoded) => {
  if (!decoded || decoded.role !== "student") return null;
  const student = await Student.findById(decoded.id);
  if (!student || student.status !== "Active" || (student.approval && student.approval !== "Approved") || tokenIsStale(decoded, student.passwordChangedAt)) return null;
  return student;
};

// Staff sign-in required (admin, teacher, account manager).
const protect = async (req, res, next) => {
  try {
    const teacher = await loadStaff(verify(bearer(req)));
    if (!teacher) return res.status(401).json({ message: "Please sign in again." });
    req.user = teacher;
    // "Last active", at most once a minute; never blocks the request.
    const now = Date.now();
    if (!teacher.lastActive || now - new Date(teacher.lastActive).getTime() > 60000) {
      Teacher.updateOne({ _id: teacher._id }, { $set: { lastActive: new Date(now) } }).catch(() => {});
    }
    return next();
  } catch {
    return res.status(401).json({ message: "Please sign in again." });
  }
};

const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: "You do not have access to this." });
  }
  return next();
};

// Pages opened from both portals (a receipt). Sets req.user or req.student;
// the controller still checks that a student only sees their own record.
const protectStaffOrStudent = async (req, res, next) => {
  try {
    const decoded = verify(bearer(req));
    if (decoded?.role === "student") {
      const student = await loadStudent(decoded);
      if (!student) return res.status(401).json({ message: "Please sign in again." });
      req.student = student;
      return next();
    }
    const teacher = await loadStaff(decoded);
    if (!teacher) return res.status(401).json({ message: "Please sign in again." });
    req.user = teacher;
    return next();
  } catch {
    return res.status(401).json({ message: "Please sign in again." });
  }
};

module.exports = { protect, authorizeRoles, protectStaffOrStudent, verify, bearer, loadStudent };
