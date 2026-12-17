const express = require("express");
const router = express.Router();
const { protect, authorizeRoles, protectStaffOrStudent } = require("../middlewares/authMiddleware");
const admin = [protect, authorizeRoles("admin")];
const finance = [protect, authorizeRoles("admin", "account-manager")];
const office = [protect, authorizeRoles("admin", "account-manager")];
const c = require("../controllers/feeController");
router.get("/categories", protect, c.getCategories);
router.post("/categories", ...finance, c.createCategory);
router.put("/categories/:id", ...finance, c.updateCategory);
router.delete("/categories/:id", ...admin, c.deleteCategory);

router.get("/course-settings", ...office, c.getCourseSettings);
router.post("/course-settings", ...finance, c.saveCourseSetting);
router.delete("/course-settings/:id", ...finance, c.deleteCourseSetting);

router.get("/students/:studentId/assignments", ...office, c.getStudentAssignments);
router.post("/assignments", ...finance, c.saveStudentAssignment);
router.delete("/assignments/:id", ...finance, c.deleteStudentAssignment);

router.get("/students/:studentId/discounts", ...office, c.getStudentDiscounts);
router.post("/discounts", ...finance, c.saveDiscount);
router.delete("/discounts/:id", ...finance, c.deleteDiscount);

router.get("/students/:studentId/dues", ...office, c.getStudentDues);
module.exports = router;
