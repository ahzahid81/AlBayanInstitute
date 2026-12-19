const express = require("express");

const router = express.Router();
const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const uploadImage = require("../middlewares/uploadImage");

const {
  registerTeacher,
  loginTeacher,
  loginStudent,
  registerStudent,
} = require("../controllers/authController");

// Staff accounts are created by an admin only.
router.post("/register", protect, authorizeRoles("admin"), registerTeacher);

router.post("/login", loginTeacher);

router.post("/student-login", loginStudent);

// Students create their own portal account; no office step needed.
router.post("/student-register", uploadImage.single("photo"), registerStudent);

module.exports = router;