const express = require("express");
const router = express.Router();

const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const { protectStudent } = require("../middlewares/studentAuthMiddleware");
const { myProgressReport, studentProgressReport } = require("../controllers/progressReportController");

// Student portal: the signed-in student's own report.
router.get("/me", protectStudent, myProgressReport);
// Office: any student's report.
router.get("/student/:id", protect, authorizeRoles("admin", "account-manager"), studentProgressReport);

module.exports = router;
