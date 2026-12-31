const multer = require("multer");
const { DatabaseImageStorage } = require("../utils/imageStore");

// Pictures are saved in the database (Vercel's disk is temporary and loses them).
const storage = new DatabaseImageStorage("courses");

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      Object.assign(new Error("Only JPG, JPEG, PNG and WEBP images are allowed"), { status: 400 })
    );
  }
};

const uploadCourseImage = multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024,
  },

  fileFilter,
});

module.exports = uploadCourseImage;