const express = require("express");
const router = express.Router();

const { protectStudent } = require("../middlewares/studentAuthMiddleware");
const {
  getDashboard,
  getAttendance,
  getResults,
  getPaymentInfo,
  getDailyDiary,
} = require("../controllers/studentPortalController");
const { getStudentVideos } = require("../controllers/courseVideoController");
const { studentQuizList, studentQuiz, startQuiz, submitQuiz, studentCertificate } = require("../controllers/quizController");
const { getMyApplications } = require("../controllers/admissionController");

router.get("/dashboard", protectStudent, getDashboard);
router.get("/attendance", protectStudent, getAttendance);
router.get("/results", protectStudent, getResults);
router.get("/payments", protectStudent, getPaymentInfo);
router.get("/diary", protectStudent, getDailyDiary);
router.get("/videos", protectStudent, getStudentVideos);
router.get("/quizzes", protectStudent, studentQuizList);
router.get("/quizzes/:id", protectStudent, studentQuiz);
router.post("/quizzes/:id/start", protectStudent, startQuiz);
router.post("/quizzes/:id/submit", protectStudent, submitQuiz);
router.get("/certificates/:id", protectStudent, studentCertificate);
router.get("/enroll-requests", protectStudent, getMyApplications);

module.exports = router;
