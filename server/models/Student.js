const mongoose = require("mongoose");

// A student is a person profile. What they study lives in Enrollment
// (student -> batch -> course), so one student can take several courses.
const studentSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true, select: false },
    // Old records kept passwords in plain text; never read or written any more.
    plainPassword: { type: String, select: false },
    passwordChangedAt: { type: Date, default: null },
    name: { type: String, required: true, trim: true },
    nameBn: { type: String, default: "", trim: true },
    photo: { type: String, default: "" },
    admissionNo: { type: String, default: "" },
    mobile: { type: String, required: true, trim: true },
    email: { type: String, default: "", trim: true },
    gender: { type: String, enum: ["Male", "Female"], required: true },
    dateOfBirth: Date,
    bloodGroup: { type: String, default: "" },
    nationality: { type: String, default: "Bangladeshi" },
    occupation: { type: String, default: "" },
    education: { type: String, default: "" },
    fatherName: { type: String, default: "" },
    motherName: { type: String, default: "" },
    guardianName: { type: String, default: "" },
    guardianRelation: { type: String, default: "" },
    guardianMobile: { type: String, default: "" },
    emergencyContact: { type: String, default: "" },
    presentAddress: { type: String, default: "" },
    permanentAddress: { type: String, default: "" },
    admissionDate: { type: Date, default: Date.now },
    status: { type: String, enum: ["Active", "Inactive", "Alumni"], default: "Active" },
    remarks: { type: String, default: "" },
    // When the office last opened a WhatsApp fee reminder for this student.
    feeRemindedAt: { type: Date, default: null },
    // Filled when a student creates their own account on the website.
    selfRegistered: { type: Boolean, default: false },
    signupCourse: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null },
    signupCourseStatus: { type: String, enum: ["", "Studying", "Want to study"], default: "" },
    // Website sign-ups wait for an admin. Office-made students are Approved from the start.
    approval: { type: String, enum: ["Approved", "Pending", "Rejected"], default: "Approved", index: true },
    approvalBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
    approvalAt: { type: Date, default: null },
  },
  { timestamps: true }
);

studentSchema.index({ name: "text", studentId: "text", mobile: "text" });

studentSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.plainPassword;
    return ret;
  },
});

module.exports = mongoose.model("Student", studentSchema);
