const FeeCategory = require("../models/FeeCategory");
const CourseFeeSetting = require("../models/CourseFeeSetting");
const StudentFeeAssignment = require("../models/StudentFeeAssignment");
const StudentFeeDiscount = require("../models/StudentFeeDiscount");
const PaymentItem = require("../models/PaymentItem");
const Enrollment = require("../models/Enrollment");
const Student = require("../models/Student");
const { computeDues } = require("../services/feeEngine");
const { fail, wrap, pick } = require("../utils/http");

// =====================================================
// FEE SETTINGS (categories): One Time / Monthly / Specific
// =====================================================
const getCategories = wrap(async (req, res) => {
  const filter = req.query.active === "1" ? { isActive: true } : {};
  res.json(await FeeCategory.find(filter).sort({ sortOrder: 1, name: 1 }).lean());
});

const CAT_FIELDS = ["name", "code", "description", "feeType", "scope", "defaultAmount", "allowDiscount", "requiredForAdmitCard", "isActive", "sortOrder", "remarks"];

const createCategory = wrap(async (req, res) => {
  const data = pick(req.body, CAT_FIELDS);
  if (!data.name) return fail(res, 400, "Fee name is required.");
  if (!data.code) data.code = data.name.replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase() || `FEE${Date.now() % 1000}`;
  res.status(201).json({ success: true, category: await FeeCategory.create(data) });
});

const updateCategory = wrap(async (req, res) => {
  const cat = await FeeCategory.findByIdAndUpdate(req.params.id, pick(req.body, CAT_FIELDS), { returnDocument: "after", runValidators: true });
  if (!cat) return fail(res, 404, "Fee not found.");
  res.json({ success: true, category: cat });
});

const deleteCategory = wrap(async (req, res) => {
  if (await PaymentItem.exists({ feeCategory: req.params.id })) {
    return fail(res, 400, "Payments exist for this fee. Turn it off (inactive) instead of deleting.");
  }
  await Promise.all([
    FeeCategory.findByIdAndDelete(req.params.id),
    CourseFeeSetting.deleteMany({ feeCategory: req.params.id }),
    StudentFeeAssignment.deleteMany({ feeCategory: req.params.id }),
  ]);
  res.json({ success: true });
});

// =====================================================
// COURSE / BATCH AMOUNTS
// =====================================================
const getCourseSettings = wrap(async (req, res) => {
  const filter = {};
  if (req.query.course) filter.course = req.query.course;
  const list = await CourseFeeSetting.find(filter)
    .populate("course", "name code")
    .populate("batch", "name code")
    .populate("feeCategory", "name code feeType")
    .sort({ course: 1, batch: 1 })
    .lean();
  res.json(list);
});

// Upsert: one row per (course, batch|null, fee).
const saveCourseSetting = wrap(async (req, res) => {
  const { course, batch, feeCategory, amount, isActive = true, remarks = "" } = req.body;
  if (!course || !feeCategory) return fail(res, 400, "Course and fee are required.");
  const n = Number(amount);
  if (!Number.isFinite(n) || n < 0) return fail(res, 400, "Enter a valid amount.");
  const setting = await CourseFeeSetting.findOneAndUpdate(
    { course, batch: batch || null, feeCategory },
    { amount: n, isActive, remarks, createdBy: req.user?._id },
    { returnDocument: "after", upsert: true, runValidators: true }
  );
  res.json({ success: true, setting });
});

const deleteCourseSetting = wrap(async (req, res) => {
  await CourseFeeSetting.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

// =====================================================
// PER-STUDENT FEES (assignments)
// =====================================================
const getStudentAssignments = wrap(async (req, res) => {
  const list = await StudentFeeAssignment.find({ student: req.params.studentId })
    .populate("feeCategory", "name code feeType")
    .populate({ path: "enrollment", select: "course batch status", populate: [{ path: "course", select: "name" }, { path: "batch", select: "name code" }] })
    .lean();
  res.json(list);
});

const saveStudentAssignment = wrap(async (req, res) => {
  const { enrollment: enrollmentId, feeCategory, amount, frequency, isActive = true, reason = "" } = req.body;
  const enrollment = await Enrollment.findById(enrollmentId);
  if (!enrollment) return fail(res, 404, "Enrollment not found.");
  const cat = await FeeCategory.findById(feeCategory);
  if (!cat) return fail(res, 404, "Fee not found.");
  const n = Number(amount || 0);
  if (!Number.isFinite(n) || n < 0) return fail(res, 400, "Enter a valid amount.");
  const doc = await StudentFeeAssignment.findOneAndUpdate(
    { enrollment: enrollment._id, feeCategory: cat._id },
    {
      student: enrollment.student,
      studentId: enrollment.studentId,
      amount: n,
      frequency: cat.feeType === "Specific" ? (frequency === "Monthly" ? "Monthly" : "One Time") : cat.feeType,
      isActive,
      reason,
      modifiedBy: req.user?._id,
      $setOnInsert: { createdBy: req.user?._id },
    },
    { returnDocument: "after", upsert: true, runValidators: true }
  );
  res.json({ success: true, assignment: doc });
});

const deleteStudentAssignment = wrap(async (req, res) => {
  await StudentFeeAssignment.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

// =====================================================
// DISCOUNTS (one month / one-time instance)
// =====================================================
const getStudentDiscounts = wrap(async (req, res) => {
  res.json(await StudentFeeDiscount.find({ student: req.params.studentId }).sort({ year: 1, month: 1 }).lean());
});

const saveDiscount = wrap(async (req, res) => {
  const { enrollment: enrollmentId, feeCategory, applicableType, month = null, year = null, discountAmount, reason = "" } = req.body;
  const enrollment = await Enrollment.findById(enrollmentId);
  if (!enrollment) return fail(res, 404, "Enrollment not found.");
  const cat = await FeeCategory.findById(feeCategory);
  if (!cat) return fail(res, 404, "Fee not found.");
  if (!cat.allowDiscount) return fail(res, 400, `${cat.name} does not allow discounts.`);
  const type = applicableType === "Month" ? "Month" : "One Time";
  const amount = Number(discountAmount);
  const key = { enrollment: enrollment._id, feeCategory: cat._id, applicableType: type, month: type === "Month" ? Number(month) : null, year: type === "Month" ? Number(year) : null };
  if (!amount || amount <= 0) {
    await StudentFeeDiscount.deleteOne(key);
    return res.json({ success: true, removed: true });
  }
  const doc = await StudentFeeDiscount.findOneAndUpdate(
    key,
    { student: enrollment.student, studentId: enrollment.studentId, feeName: cat.name, discountAmount: amount, reason, modifiedBy: req.user?._id, $setOnInsert: { createdBy: req.user?._id } },
    { returnDocument: "after", upsert: true, runValidators: true }
  );
  res.json({ success: true, discount: doc });
});

const deleteDiscount = wrap(async (req, res) => {
  await StudentFeeDiscount.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

// =====================================================
// DUES of one student, per enrollment
// =====================================================
const getStudentDues = wrap(async (req, res) => {
  const student = await Student.findById(req.params.studentId).select("studentId name mobile photo").lean();
  if (!student) return fail(res, 404, "Student not found.");
  const filter = req.query.includeClosed === "1" ? {} : { status: { $in: ["Active", "Suspended", "Completed"] } };
  const { byEnrollment, dueItems } = await computeDues([student._id], { enrollmentFilter: filter });
  res.json({ success: true, student, enrollments: byEnrollment, dueItems });
});

module.exports = {
  getCategories, createCategory, updateCategory, deleteCategory,
  getCourseSettings, saveCourseSetting, deleteCourseSetting,
  getStudentAssignments, saveStudentAssignment, deleteStudentAssignment,
  getStudentDiscounts, saveDiscount, deleteDiscount,
  getStudentDues,
};
