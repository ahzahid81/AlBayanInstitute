const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const e = require("../controllers/examController");
const r = require("../controllers/examResultController");
const admin = [protect, authorizeRoles("admin")];

router.get("/", protect, e.getExams);
router.post("/", ...admin, e.createExam);
router.get("/:id", protect, e.getExam);
router.put("/:id", ...admin, e.updateExam);
router.delete("/:id", ...admin, e.deleteExam);

router.get("/:examId/subjects", protect, e.getSubjects);
router.post("/:examId/subjects/bulk", ...admin, e.bulkSetSubjects);
router.post("/:examId/subjects", ...admin, e.createSubject);
router.put("/:examId/subjects/:subjectId", ...admin, e.updateSubject);
router.delete("/:examId/subjects/:subjectId", ...admin, e.deleteSubject);

router.get("/:examId/students", protect, r.getStudentsForMarks);
router.post("/:examId/results/save", protect, r.saveMarks);
router.get("/:examId/results", protect, r.getResults);
router.get("/:examId/results/export", protect, r.exportResults);
router.get("/:examId/results/student/:studentId", protect, r.getResult);
router.post("/:examId/results/publish", ...admin, r.publishResults);
router.delete("/:examId/results/:resultId", ...admin, r.deleteResult);
module.exports = router;
