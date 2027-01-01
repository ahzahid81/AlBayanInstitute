const mongoose = require("mongoose");

// Where the office's email alerts go, and how the last one went. Kept apart from
// Settings because GET /api/settings is public. The Gmail password is never stored
// here: it lives only in the server's environment variables.
const alertSettingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: "office" },
    enabled: { type: Boolean, default: true },
    recipients: { type: [String], default: [] },
    lastSentAt: { type: Date, default: null },
    lastError: { type: String, default: "" },
    lastErrorAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AlertSettings", alertSettingsSchema);
