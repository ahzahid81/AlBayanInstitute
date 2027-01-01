const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const c = require("../controllers/alertController");

router.use(protect, authorizeRoles("admin"));
router.get("/", c.getAlerts);
router.put("/", c.updateAlerts);
router.post("/test", c.testAlert);

module.exports = router;
