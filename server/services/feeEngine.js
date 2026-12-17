// =====================================================================
// FEE ENGINE
// Works out what each enrollment owes, from:
//   FeeCategory        - the fee and its kind (One Time / Monthly / Specific)
//   CourseFeeSetting   - the amount for a course, or one batch of it
//   StudentFeeAssignment - a per-student amount (and switches Specific fees on)
//   StudentFeeDiscount - a discount on one month / one-time instance
//   PaymentItem        - what has already been paid
// Used by fee collection, the student ledger, the student portal,
// admit-card eligibility and the dashboards, so they all agree.
// =====================================================================

const FeeCategory = require("../models/FeeCategory");
const CourseFeeSetting = require("../models/CourseFeeSetting");
const StudentFeeAssignment = require("../models/StudentFeeAssignment");
const StudentFeeDiscount = require("../models/StudentFeeDiscount");
const PaymentItem = require("../models/PaymentItem");
const Enrollment = require("../models/Enrollment");

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const id = (v) => (v && v._id ? v._id.toString() : v ? v.toString() : "");

const monthKey = (enr, cat, y, m) => `${enr}|${cat}|M|${y}|${m}`;
const onceKey = (enr, cat) => `${enr}|${cat}|O`;

// Every (year, month) the enrollment is billed for.
// Start: the later of batch start and enroll date.
// End: batch end date, else start + course.durationMonths - 1, else 12 months.
// A completed / dropped enrollment stops at completedAt.
const billingMonths = (enrollment) => {
  const batch = enrollment.batch || {};
  const course = enrollment.course || {};
  const enrolled = enrollment.enrollDate ? new Date(enrollment.enrollDate) : new Date();
  let start = batch.startDate ? new Date(batch.startDate) : enrolled;
  if (enrolled > start) start = enrolled;

  let end;
  if (batch.endDate) end = new Date(batch.endDate);
  else {
    const span = course.durationMonths > 0 ? course.durationMonths : 12;
    end = new Date(start.getFullYear(), start.getMonth() + span - 1, 1);
  }
  if (enrollment.status !== "Active" && enrollment.status !== "Suspended" && enrollment.completedAt) {
    const stop = new Date(enrollment.completedAt);
    if (stop < end) end = stop;
  }

  const out = [];
  let y = start.getFullYear();
  let m = start.getMonth() + 1;
  const endY = end.getFullYear();
  const endM = end.getMonth() + 1;
  let guard = 0;
  while ((y < endY || (y === endY && m <= endM)) && guard < 120) {
    out.push({ year: y, month: m });
    m += 1;
    if (m > 12) { m = 1; y += 1; }
    guard += 1;
  }
  return out;
};

// Load everything needed for one or more students in a few queries.
const loadContext = async (studentIds, { enrollmentFilter = {} } = {}) => {
  const enrollments = await Enrollment.find({ student: { $in: studentIds }, ...enrollmentFilter })
    .populate("course", "name nameBn code durationMonths")
    .populate("batch", "name code startDate endDate status")
    .sort({ enrollDate: 1 })
    .lean();

  const enrollmentIds = enrollments.map((e) => e._id);
  const courseIds = [...new Set(enrollments.map((e) => id(e.course)))].filter(Boolean);

  const [categories, settings, assignments, discounts, paidItems] = await Promise.all([
    FeeCategory.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
    CourseFeeSetting.find({ course: { $in: courseIds }, isActive: true }).lean(),
    StudentFeeAssignment.find({ enrollment: { $in: enrollmentIds } }).lean(),
    StudentFeeDiscount.find({ enrollment: { $in: enrollmentIds }, discountAmount: { $gt: 0 } }).lean(),
    PaymentItem.find({ enrollment: { $in: enrollmentIds }, paymentStatus: { $in: ["Paid", "Partial"] } }).lean(),
  ]);

  return { enrollments, categories, settings, assignments, discounts, paidItems };
};

// The amount (and frequency) of one fee for one enrollment, or null if the
// fee does not apply to it.
const resolveFee = (cat, enrollment, ctx, maps) => {
  const catId = id(cat);
  const enrId = id(enrollment);
  const assignment = maps.assignment[`${enrId}|${catId}`];

  if (cat.feeType === "Specific") {
    if (!assignment || !assignment.isActive) return null;
    return { amount: Number(assignment.amount || 0), frequency: assignment.frequency || "One Time", source: "Student" };
  }

  if (assignment) {
    if (!assignment.isActive) return null; // fee switched off for this student
    return { amount: Number(assignment.amount || 0), frequency: cat.feeType, source: "Student" };
  }

  const batchSetting = maps.setting[`${id(enrollment.course)}|${id(enrollment.batch)}|${catId}`];
  if (batchSetting) return { amount: Number(batchSetting.amount || 0), frequency: cat.feeType, source: "Batch" };
  const courseSetting = maps.setting[`${id(enrollment.course)}||${catId}`];
  if (courseSetting) return { amount: Number(courseSetting.amount || 0), frequency: cat.feeType, source: "Course" };

  if (cat.scope === "Selected Courses") return null;
  return { amount: Number(cat.defaultAmount || 0), frequency: cat.feeType, source: "Default" };
};

const buildMaps = (ctx) => {
  const assignment = {};
  ctx.assignments.forEach((a) => { assignment[`${id(a.enrollment)}|${id(a.feeCategory)}`] = a; });
  const setting = {};
  ctx.settings.forEach((s) => { setting[`${id(s.course)}|${s.batch ? id(s.batch) : ""}|${id(s.feeCategory)}`] = s; });
  const discount = {};
  ctx.discounts.forEach((d) => {
    const k = d.applicableType === "Month"
      ? monthKey(id(d.enrollment), id(d.feeCategory), d.year, d.month)
      : onceKey(id(d.enrollment), id(d.feeCategory));
    discount[k] = d;
  });
  // Money already settled per fee instance = paid + discount given at payment.
  const settled = {};
  ctx.paidItems.forEach((p) => {
    const k = p.applicableType === "Month"
      ? monthKey(id(p.enrollment), id(p.feeCategory), p.year, p.month)
      : onceKey(id(p.enrollment), id(p.feeCategory));
    settled[k] = (settled[k] || 0) + Number(p.paidAmount || 0) + Number(p.discount || 0);
  });
  return { assignment, setting, discount, settled };
};

// Fee position of each enrollment of the given students.
// Returns { byEnrollment: [{ enrollment, fees: [...] }], dueItems: [...] }
const computeDues = async (studentIds, opts = {}) => {
  const ctx = await loadContext(studentIds, opts);
  const maps = buildMaps(ctx);
  const byEnrollment = [];
  const dueItems = [];

  for (const enr of ctx.enrollments) {
    const enrId = id(enr);
    const base = {
      student: id(enr.student),
      enrollment: enrId,
      course: id(enr.course),
      batch: id(enr.batch),
      courseName: enr.course?.name || "",
      batchName: enr.batch ? `${enr.batch.name}${enr.batch.code ? ` (${enr.batch.code})` : ""}` : "",
    };
    const fees = [];
    const months = billingMonths(enr);

    for (const cat of ctx.categories) {
      const fee = resolveFee(cat, enr, ctx, maps);
      if (!fee || fee.amount <= 0) continue;
      const catId = id(cat);

      const instance = (key, extra) => {
        const d = maps.discount[key];
        const settled = maps.settled[key] || 0;
        const afterPaid = Math.max(0, fee.amount - settled);
        const discount = d ? Math.min(Number(d.discountAmount || 0), afterPaid) : 0;
        const due = Math.max(0, afterPaid - discount);
        const status = afterPaid <= 0 ? "Paid" : due <= 0 ? "Waived" : settled > 0 ? "Partial" : "Due";
        const row = {
          ...base,
          feeCategory: catId,
          feeName: cat.name,
          amount: fee.amount,
          paidAmount: Math.min(settled, fee.amount),
          discount,
          discountId: d ? id(d) : null,
          discountReason: d?.reason || "",
          dueAmount: due,
          status,
          ...extra,
        };
        if (due > 0) {
          row.dueIndex = dueItems.length;
          dueItems.push({ ...row });
        } else row.dueIndex = -1;
        return row;
      };

      if (fee.frequency === "Monthly") {
        fees.push({
          feeCategory: catId,
          feeName: cat.name,
          feeType: cat.feeType,
          frequency: "Monthly",
          amount: fee.amount,
          source: fee.source,
          months: months.map(({ year, month }) =>
            instance(monthKey(enrId, catId, year, month), {
              applicableType: "Month",
              month,
              year,
              label: `${MONTHS[month - 1]} ${year}`,
            })
          ),
        });
      } else {
        const row = instance(onceKey(enrId, catId), { applicableType: "One Time", month: null, year: null, label: "One time" });
        fees.push({
          feeCategory: catId,
          feeName: cat.name,
          feeType: cat.feeType,
          frequency: "One Time",
          amount: fee.amount,
          source: fee.source,
          ...row,
        });
      }
    }

    byEnrollment.push({
      ...base,
      enrollmentId: enrId,
      enrollment: enr,
      fees,
      totalDue: fees.reduce((s, f) => s + (f.months ? f.months.reduce((a, m) => a + m.dueAmount, 0) : f.dueAmount), 0),
    });
  }

  return { byEnrollment, dueItems };
};

// Dues that have actually fallen due by a date (monthly instances whose
// month has started, plus one-time fees). Used for "outstanding" figures.
const isFallenDue = (item, asOf = new Date()) => {
  if (item.applicableType !== "Month") return true;
  return item.year < asOf.getFullYear() || (item.year === asOf.getFullYear() && item.month <= asOf.getMonth() + 1);
};

module.exports = { computeDues, billingMonths, isFallenDue, monthKey, onceKey, MONTHS };
