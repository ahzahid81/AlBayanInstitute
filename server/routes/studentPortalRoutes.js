const express = require("express");
const router = express.Router();

const { protectStudent } = require("../middlewares/studentAuthMiddleware");
const {
  getDashboard,
  getAttendance,
  getResults,
  getPaymentInfo,
  getDailyDiary,
  getRoutine,
} = require("../controllers/studentPortalController");
const { changeStudentPassword } = require("../controllers/authController");
const { passwordLimiter } = require("../middlewares/security");
const { getStudentVideos } = require("../controllers/courseVideoController");
const { getMyApplications } = require("../controllers/admissionController");
const { getNotifications, markNotificationsRead } = require("../controllers/notificationController");
const { lessonQuiz, startLessonQuiz, submitLessonQuiz, myQuizPoints } = require("../controllers/quizController");

router.get("/dashboard", protectStudent, getDashboard);
router.post("/password", passwordLimiter, protectStudent, changeStudentPassword);
router.get("/attendance", protectStudent, getAttendance);
router.get("/results", protectStudent, getResults);
router.get("/payments", protectStudent, getPaymentInfo);
router.get("/diary", protectStudent, getDailyDiary);
router.get("/routine", protectStudent, getRoutine);
router.get("/videos", protectStudent, getStudentVideos);
// Lesson quizzes under a course video (no certificate).
router.get("/quiz-points", protectStudent, myQuizPoints);
router.get("/lesson-quizzes/:id", protectStudent, lessonQuiz);
router.post("/lesson-quizzes/:id/start", protectStudent, startLessonQuiz);
router.post("/lesson-quizzes/:id/submit", protectStudent, submitLessonQuiz);
router.get("/enroll-requests", protectStudent, getMyApplications);
// Notification bell (homework, videos, quizzes, enrollment).
router.get("/notifications", protectStudent, getNotifications);
router.post("/notifications/read", protectStudent, markNotificationsRead);

module.exports = router;
