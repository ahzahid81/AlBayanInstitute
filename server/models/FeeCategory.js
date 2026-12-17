const mongoose = require("mongoose");

// A fee the institute charges. Three kinds:
//   One Time - charged once per enrollment (admission, course fee, certificate)
//   Monthly  - charged every month the student's batch runs
//   Specific - charged only to students it is assigned to, with an amount
//              set per student (one time or monthly, see StudentFeeAssignment)
// Amount: student assignment -> batch/course setting (CourseFeeSetting) -> defaultAmount.
const FEE_TYPES = ["One Time", "Monthly", "Specific"];
const SCOPES = ["All Courses", "Selected Courses"];

const feeCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String, default: "" },
    feeType: { type: String, enum: FEE_TYPES, default: "Monthly" },
    scope: { type: String, enum: SCOPES, default: "All Courses" },
    defaultAmount: { type: Number, default: 0, min: 0 },
    allowDiscount: { type: Boolean, default: true },
    requiredForAdmitCard: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    remarks: { type: String, default: "" },
  },
  { timestamps: true }
);

const FeeCategory = mongoose.model("FeeCategory", feeCategorySchema);
FeeCategory.FEE_TYPES = FEE_TYPES;
FeeCategory.SCOPES = SCOPES;
module.exports = FeeCategory;
