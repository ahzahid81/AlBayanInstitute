const Student = require("../models/Student");
const Enrollment = require("../models/Enrollment");

// The last 10 digits, so 01712-345678, +8801712345678 and ০১৭১২৩৪৫৬৭৮ all compare equal.
const phoneKey = (v = "") => {
  const digits = String(v ?? "").replace(/[০-৯]/g, (d) => d.charCodeAt(0) - 0x09e6).replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : "";
};

// Students who already use any of these mobile numbers, as { key: [student, ...] }.
// Families share numbers, so a match may be a brother or sister: staff decide.
const studentsByNumber = async (mobiles) => {
  const wanted = new Set(mobiles.map(phoneKey).filter(Boolean));
  const found = {};
  if (!wanted.size) return found;
  const students = await Student.find({ approval: { $ne: "Rejected" } })
    .select("studentId name photo gender mobile guardianMobile emergencyContact approval status")
    .sort({ createdAt: 1 })
    .lean();
  const ids = [];
  for (const s of students) {
    const own = phoneKey(s.mobile);
    const keys = new Set([own, phoneKey(s.guardianMobile), phoneKey(s.emergencyContact)]);
    for (const key of keys) {
      if (!wanted.has(key)) continue;
      ids.push(s._id);
      (found[key] ||= []).push({
        _id: s._id, studentId: s.studentId, name: s.name, photo: s.photo, gender: s.gender, status: s.status,
        pending: s.approval === "Pending", ownNumber: key === own, courses: [],
      });
    }
  }
  if (!ids.length) return found;
  const enrollments = await Enrollment.find({ student: { $in: ids } }).select("student course").populate("course", "name").lean();
  for (const s of Object.values(found).flat()) {
    s.courses = [...new Set(enrollments.filter((e) => String(e.student) === String(s._id)).map((e) => e.course?.name).filter(Boolean))];
  }
  return found;
};

module.exports = { phoneKey, studentsByNumber };
