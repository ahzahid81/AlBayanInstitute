const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const { protectStudent } = require("../middlewares/studentAuthMiddleware");
const c = require("../controllers/onlinePaymentController");

// bKash / Nagad fee payments reported from the student portal.
const finance = [protect, authorizeRoles("admin", "account-manager")];

router.get("/my", protectStudent, c.getMine);
router.post("/my", protectStudent, c.submit);

router.get("/accounts", ...finance, c.getAccounts);
router.put("/accounts", ...finance, c.saveAccounts);
router.get("/pending-count", ...finance, c.pendingCount);
router.get("/", ...finance, c.list);
router.post("/:id/approve", ...finance, c.approve);
router.post("/:id/reject", ...finance, c.reject);

module.exports = router;
