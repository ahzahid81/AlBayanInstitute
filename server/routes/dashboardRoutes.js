const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const { getSummary } = require("../controllers/dashboardController");
const { getDailySummary } = require("../controllers/dailySummaryController");

router.get("/summary", protect, getSummary);
router.get("/daily", protect, authorizeRoles("admin", "account-manager"), getDailySummary);

module.exports = router;
