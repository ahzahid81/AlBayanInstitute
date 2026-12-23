const mongoose = require("mongoose");

// The certificate of one student for one finished batch. The names, course and
// dates are copied in when it is issued, so a later change elsewhere does not
// alter a certificate that was already given.
const batchCertificateSchema = new mongoose.Schema(
  {
    // The secret part of the public link (256 random bits). The only way to open
    // a certificate from the website; the certificate number is never accepted.
    token: { type: String, required: true, unique: true },
    certificateNo: { type: String, required: true, unique: true },
    enrollment: { type: mongoose.Schema.Types.ObjectId, ref: "Enrollment", required: true, unique: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    exam: { type: mongoose.Schema.Types.ObjectId, ref: "ExamSetting", default: null },

    studentName: { type: String, required: true },
    studentNameAr: { type: String, required: true },
    studentCode: { type: String, default: "" },
    gender: { type: String, enum: ["Male", "Female"], default: "Male" },
    courseName: { type: String, required: true },
    courseNameAr: { type: String, required: true },
    batchName: { type: String, default: "" },
    batchNameAr: { type: String, default: "" },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    division: { type: String, default: "" }, // from the exam result, empty = not shown
    issueDate: { type: Date, required: true },

    status: { type: String, enum: ["Valid", "Revoked"], default: "Valid" },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("BatchCertificate", batchCertificateSchema);
