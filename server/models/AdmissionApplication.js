const mongoose = require("mongoose");

// An application sent from the public website. Admin turns it into a
// student + enrollment, or rejects it.
const STATUSES = ["New", "Contacted", "Admitted", "Rejected"];

const admissionApplicationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    email: { type: String, default: "", trim: true },
    gender: { type: String, enum: ["Male", "Female", ""], default: "" },
    age: { type: String, default: "" },
    address: { type: String, default: "" },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", default: null },
    message: { type: String, default: "" },
    status: { type: String, enum: STATUSES, default: "New", index: true },
    adminNote: { type: String, default: "" },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", default: null },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
  },
  { timestamps: true }
);

const AdmissionApplication = mongoose.model("AdmissionApplication", admissionApplicationSchema);
AdmissionApplication.STATUSES = STATUSES;
module.exports = AdmissionApplication;
