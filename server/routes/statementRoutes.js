const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const c = require("../controllers/statementController");
const r = require("../controllers/financeReportController");
const { getMonthRecord } = require("../controllers/monthRecordController");
const finance = [protect, authorizeRoles("admin", "account-manager")];

router.get("/", ...finance, c.getStatement);
router.get("/month", ...finance, getMonthRecord);
router.get("/export", ...finance, c.exportStatement);
router.get("/export-json", ...finance, c.exportStatementJson);
router.post("/income", ...finance, c.addIncome);
router.put("/income/:id", ...finance, c.updateIncome);
router.delete("/income/:id", ...finance, c.deleteIncome);
router.post("/expense", ...finance, c.addExpense);
router.put("/expense/:id", ...finance, c.updateExpense);
router.delete("/expense/:id", ...finance, c.deleteExpense);
router.post("/fund-transfer", ...finance, c.addFundTransfer);
router.put("/fund-transfer/:id", protect, authorizeRoles("admin"), c.updateFundTransfer);
router.delete("/fund-transfer/:id", ...finance, c.deleteFundTransfer);
router.post("/reset", protect, authorizeRoles("admin"), c.resetAccount);

router.get("/reports/summary", ...finance, r.getFinanceSummary);
router.get("/reports/dues", ...finance, r.getDuesReport);
router.post("/reports/dues/:studentId/reminded", ...finance, r.markReminded);
module.exports = router;
