const mongoose = require("mongoose");

// A course is the top of the academic structure: Course -> Batch -> Enrollment.
// courseType / feeType / feeAmount are what the public course card shows;
// the fees actually charged come from Fee Settings (FeeCategory + CourseFeeSetting).
const COURSE_TYPES = ["one_time", "monthly", "yearly"];
const FEE_TYPES = ["course_fee_only", "admission_fee", "monthly_fee"];
const CATEGORIES = ["Arabic Language", "Quran", "Islamic Studies", "Shariah", "Spoken Arabic", "Kids", "Other"];
const STATUSES = ["Active", "Archived"];

const courseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    nameBn: { type: String, default: "", trim: true },
    code: { type: String, default: "", uppercase: true, trim: true },
    category: { type: String, enum: CATEGORIES, default: "Other" },
    description: { type: String, default: "" },
    instructor: { type: String, default: "", trim: true },
    courseType: { type: String, enum: COURSE_TYPES, default: "monthly" },
    feeType: { type: String, enum: FEE_TYPES, default: "monthly_fee" },
    thumbnail: { type: String, default: "" },
    duration: { type: String, default: "", trim: true },
    durationMonths: { type: Number, default: 0, min: 0 },
    feeAmount: { type: Number, default: 0, min: 0 },
    subjects: [{ type: String, trim: true }],
    isPublic: { type: Boolean, default: true },
    status: { type: String, enum: STATUSES, default: "Active" },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

courseSchema.index({ code: 1 }, { unique: true, partialFilterExpression: { code: { $type: "string", $gt: "" } } });

const Course = mongoose.model("Course", courseSchema);

Course.COURSE_TYPES = COURSE_TYPES;
Course.FEE_TYPES = FEE_TYPES;
Course.CATEGORIES = CATEGORIES;
Course.STATUSES = STATUSES;

module.exports = Course;
