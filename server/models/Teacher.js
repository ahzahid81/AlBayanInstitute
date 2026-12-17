const mongoose = require("mongoose");

const assignmentSchema = new mongoose.Schema({
  subject: String,
  batch: { type: mongoose.Schema.Types.ObjectId, ref: "Batch" },
});

const teacherSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    password: { type: String, select: false },
    // Old records kept passwords in plain text. Never read or written any more;
    // run scripts/clear-plain-passwords.js once to remove what is left.
    plainPassword: { type: String, select: false },
    passwordChangedAt: { type: Date, default: null },
    lastLogin: { type: Date, default: null },
    lastActive: { type: Date, default: null },
    role: { type: String, enum: ["admin", "teacher", "account-manager"], default: "teacher" },
    assignments: [assignmentSchema],
  },
  { timestamps: true }
);

teacherSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.plainPassword;
    return ret;
  },
});

module.exports = mongoose.model("Teacher", teacherSchema);
