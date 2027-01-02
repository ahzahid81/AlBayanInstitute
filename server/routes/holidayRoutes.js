const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const admin = [protect, authorizeRoles("admin")];
const c = require("../controllers/holidayController");

router.get("/", protect, c.getHolidays);
router.post("/", ...admin, c.createHoliday);
router.put("/:id", ...admin, c.updateHoliday);
router.delete("/:id", ...admin, c.deleteHoliday);

module.exports = router;
