const express = require("express");
const router = express.Router();

const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const { listCourseVideos, createCourseVideo, updateCourseVideo, deleteCourseVideo } = require("../controllers/courseVideoController");

// Admin only. Students watch through /api/student-portal/videos.
router.use(protect, authorizeRoles("admin"));
router.get("/", listCourseVideos);
router.post("/", createCourseVideo);
router.put("/:id", updateCourseVideo);
router.delete("/:id", deleteCourseVideo);

module.exports = router;
