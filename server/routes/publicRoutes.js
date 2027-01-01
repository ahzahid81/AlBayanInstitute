const express = require("express");
const router = express.Router();

const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const Course = require("../models/Course");
const Batch = require("../models/Batch");
const Settings = require("../models/Settings");
const { getOpenBatches } = require("../controllers/batchController");
const { submitApplication } = require("../controllers/admissionController");
const { createOrder, trackOrder, getCatalog } = require("../controllers/orderController");
const { assistantStatus, askAssistant } = require("../controllers/assistantController");
const { viewCertificate } = require("../controllers/batchCertificateController");

// Real institute counts for the website.
router.get("/counts", async (req, res) => {
  try {
    const [students, teachers, courses, batches] = await Promise.all([
      Student.countDocuments({ status: { $in: ["Active", "Alumni"] } }),
      Teacher.countDocuments(),
      Course.countDocuments({ status: "Active", isPublic: { $ne: false } }),
      Batch.countDocuments({ status: { $in: ["Running", "Upcoming"] } }),
    ]);
    res.json({ students, teachers, courses, batches });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Institute profile (name, address, phone...) for the website footer, receipts, labels.
router.get("/institute", async (req, res) => {
  try {
    const s = await Settings.getSettings();
    res.json({
      instituteName: s.instituteName, instituteNameBn: s.instituteNameBn, tagline: s.tagline,
      address: s.address, addressBn: s.addressBn, phone: s.phone, email: s.email, website: s.website, facebook: s.facebook,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/batches", getOpenBatches);
router.post("/apply", submitApplication);

router.get("/orders/catalog", getCatalog);
router.post("/orders", createOrder);
router.get("/orders/track", trackOrder);
router.get("/certificates/:token", viewCertificate);

// The website assistant (the answers that need Gemini).
router.get("/assistant", assistantStatus);
router.post("/assistant", askAssistant);

module.exports = router;
