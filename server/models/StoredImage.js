const mongoose = require("mongoose");

// Uploaded pictures (gallery, courses, events, student photos) are kept in the database,
// because the Vercel server's own disk is temporary and loses files.
// "key" is the path after /uploads/, e.g. "courses/1734600000000-123456789.jpg".
const storedImageSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    contentType: { type: String, required: true },
    size: { type: Number, default: 0 },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("StoredImage", storedImageSchema);
