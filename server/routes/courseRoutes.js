const express = require("express");

const router = express.Router();

const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const uploadCourseImage = require("../middlewares/uploadCourse");

const {
  createCourse,
  getCourses,
  getCourse,
  updateCourse,
  deleteCourse,
} = require("../controllers/courseController");

// =====================================
// PUBLIC: LIST COURSES (recent first)
// Supports ?limit=N
// =====================================

router.get("/", getCourses);

// =====================================
// PUBLIC: SINGLE COURSE
// =====================================

router.get("/:id", getCourse);

// =====================================
// ADMIN: CREATE COURSE
// =====================================

router.post(
  "/",
  protect,
  authorizeRoles("admin"),
  uploadCourseImage.single("thumbnail"),
  createCourse
);

// =====================================
// ADMIN: UPDATE COURSE
// =====================================

router.put(
  "/:id",
  protect,
  authorizeRoles("admin"),
  uploadCourseImage.single("thumbnail"),
  updateCourse
);

// =====================================
// ADMIN: DELETE COURSE
// =====================================

router.delete(
  "/:id",
  protect,
  authorizeRoles("admin"),
  deleteCourse
);

module.exports = router;
