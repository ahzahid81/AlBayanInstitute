const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const { protectStudent } = require("../middlewares/studentAuthMiddleware");
const c = require("../controllers/onlinePaymentController");

// bKash / Nagad fee payments reported from the student portal.
const admin = [protect, authorizeRoles("admin")];
const finance = [protect, authorizeRoles("admin", "account-manager")];

router.get("/my", protectStudent, c.getMine);
router.post("/my", protectStudent, c.submit);

router.get("/accounts", ...finance, c.getAccounts);
router.put("/accounts", ...finance, c.saveAccounts);
router.get("/pending-count", ...finance, c.pendingCount);
router.get("/", ...finance, c.list);
router.post("/:id/approve", ...finance, c.approve);
router.post("/:id/reject", ...finance, c.reject);
router.put("/:id", ...admin, c.update);
router.delete("/:id", ...admin, c.remove);

module.exports = router;
