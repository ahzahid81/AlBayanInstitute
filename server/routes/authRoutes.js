const express = require("express");

const router = express.Router();
const { protect, authorizeRoles } = require("../middlewares/authMiddleware");

const {
  registerTeacher,
  loginTeacher,
  loginStudent,
} = require("../controllers/authController");

// Staff accounts are created by an admin only.
router.post("/register", protect, authorizeRoles("admin"), registerTeacher);

router.post("/login", loginTeacher);

router.post("/student-login", loginStudent);

module.exports = router;