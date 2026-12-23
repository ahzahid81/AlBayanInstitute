const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const uploadBook = require("../middlewares/uploadBook");
const c = require("../controllers/bookCatalogController");

router.use(protect, authorizeRoles("admin"));
router.get("/", c.getCatalog);
router.post("/books", uploadBook.single("cover"), c.createBook);
router.put("/books/:id", uploadBook.single("cover"), c.updateBook);
router.delete("/books/:id", c.deleteBook);
router.put("/delivery", c.updateDelivery);

module.exports = router;
