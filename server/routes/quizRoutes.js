const express = require("express");
const router = express.Router();

const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const { listQuizzes, getQuiz, createQuiz, listTemplates, createFromTemplate, updateQuiz, setPublished, setSchedule, deleteQuiz, listAttempts, allowRetry, quizPoints } = require("../controllers/quizController");

// Admin only. Students take quizzes through /api/student-portal/quizzes.
router.use(protect, authorizeRoles("admin"));
router.get("/", listQuizzes);
router.post("/", createQuiz);
router.get("/templates", listTemplates);
router.get("/points", quizPoints);
router.post("/from-template", createFromTemplate);
router.get("/:id", getQuiz);
router.put("/:id", updateQuiz);
router.patch("/:id/publish", setPublished);
router.patch("/:id/schedule", setSchedule);
router.delete("/:id", deleteQuiz);
router.get("/:id/attempts", listAttempts);
router.post("/:id/attempts/:attemptId/retry", allowRetry);

module.exports = router;
