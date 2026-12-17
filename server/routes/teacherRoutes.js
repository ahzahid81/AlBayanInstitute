const express = require("express");
const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const c = require("../controllers/teacherController");

const router = express.Router();
const admin = [protect, authorizeRoles("admin")];

router.get("/", protect, c.getTeachers);
router.get("/manage", ...admin, c.getTeachersManage);
router.post("/create", ...admin, c.createTeacher);
router.put("/:id/reset-password", ...admin, c.resetTeacherPassword);
router.put("/:id", ...admin, c.updateTeacher);
router.delete("/:id", ...admin, c.deleteTeacher);

module.exports = router;
