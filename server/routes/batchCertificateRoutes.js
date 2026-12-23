const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const c = require("../controllers/batchCertificateController");
const admin = [protect, authorizeRoles("admin")];

router.get("/batch/:batchId", ...admin, c.getBatchCertificates);
router.post("/batch/:batchId", ...admin, c.issueCertificates);
router.put("/:id", ...admin, c.updateCertificate);
router.put("/:id/status", ...admin, c.setCertificateStatus);
router.delete("/:id", ...admin, c.deleteCertificate);
module.exports = router;
