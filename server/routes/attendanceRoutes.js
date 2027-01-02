const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const c = require("../controllers/attendanceController");

router.get("/batch", protect, c.getBatchAttendance);
router.post("/mark", protect, c.markAttendance);
router.post("/:id/messaged", protect, authorizeRoles("admin", "account-manager"), c.markMessaged);
router.get("/monthly-report", protect, c.getMonthlyReport);
router.get("/today", protect, c.getTodaySummary);
router.get("/student/:studentId", protect, c.getAttendanceByStudent);
router.get("/admin", protect, authorizeRoles("admin"), c.listAllAttendance);
router.put("/admin/:id", protect, authorizeRoles("admin"), c.updateAttendanceRecord);
router.delete("/admin/:id", protect, authorizeRoles("admin"), c.deleteAttendanceRecord);
router.delete("/admin", protect, authorizeRoles("admin"), c.deleteAttendanceByBatchDate);
module.exports = router;
