const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const c = require("../controllers/reportController");

router.post("/create", protect, c.createEntry);
router.get("/batch", protect, c.getBatchReport);
router.get("/all", protect, c.getAllReports);
router.get("/pending-summary", protect, c.getPendingSummary);
router.put("/:reportId/:entryId", protect, c.updateEntry);
router.delete("/:reportId/:entryId", protect, c.deleteEntry);
module.exports = router;
