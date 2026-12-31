const Settings = require("../models/Settings");
const Income = require("../models/Income");
const Expense = require("../models/Expense");

// Past records keep a category by its name, so a rename has to reach them too.
const CATEGORY_MODEL = { incomeCategories: Income, expenseCategories: Expense };

const ARRAY_KEYS = [
  "expenseCategories",
  "incomeCategories",
  "paymentMethods",
  "academicSessions",
];

const PROFILE_KEYS = ["instituteName", "instituteNameBn", "tagline", "address", "addressBn", "phone", "email", "website", "facebook"];

// GET /api/settings
exports.getSettings = async (req, res) => {
  try {
    const settings = await Settings.getSettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/settings  (bulk update, kept for compatibility)
exports.updateSettings = async (req, res) => {
  try {
    const allowed = [
      ...PROFILE_KEYS,
      ...ARRAY_KEYS,
      "paymentMethods",
      "academicSessions",
      "currentSession",
      "paymentMethodAccounts",
      "websiteOnline",
    ];
    const update = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        update[key] = req.body[key];
      }
    }

    if (update.websiteOnline !== undefined && typeof update.websiteOnline !== "boolean") {
      return res.status(400).json({ message: "Website mode must be on or off" });
    }

    const settings = await Settings.getSettings();

    if (update.paymentMethodAccounts) {
      settings.paymentMethodAccounts = Object.assign(
        {},
        settings.paymentMethodAccounts || {},
        update.paymentMethodAccounts
      );
      settings.markModified("paymentMethodAccounts");
      delete update.paymentMethodAccounts;
    }

    Object.assign(settings, update);
    await settings.save();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/settings/:key  (add one item)
exports.addSettingItem = async (req, res) => {
  try {
    const { key } = req.params;
    if (!ARRAY_KEYS.includes(key)) {
      return res.status(400).json({ message: "Invalid settings field" });
    }
    const settings = await Settings.getSettings();
    const list = settings[key] || [];

    const name = String(req.body.name || "").trim();
    if (!name) return res.status(400).json({ message: "Name is required" });
    if (list.includes(name)) {
      return res.status(400).json({ message: "Item already exists" });
    }
    list.push(name);

    settings.markModified(key);
    await settings.save();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/settings/:key/:index  (update one item)
exports.updateSettingItem = async (req, res) => {
  try {
    const { key, index } = req.params;
    if (!ARRAY_KEYS.includes(key)) {
      return res.status(400).json({ message: "Invalid settings field" });
    }
    const idx = Number(index);
    const settings = await Settings.getSettings();
    const list = settings[key] || [];
    if (!Number.isInteger(idx) || idx < 0 || idx >= list.length) {
      return res.status(404).json({ message: "Item not found" });
    }

    const name = String(req.body.name || "").trim();
    if (!name) return res.status(400).json({ message: "Name is required" });
    if (list.includes(name)) {
      return res.status(400).json({ message: "Item already exists" });
    }
    const old = list[idx];
    // Receipts, balances and online payments are tied to the account by its name.
    if (key === "paymentMethods") {
      return res.status(400).json({ message: "A payment account cannot be renamed. Add a new one instead." });
    }
    if (key === "incomeCategories" && old === "Book Sales") {
      return res.status(400).json({ message: "Book orders are recorded under Book Sales, so it cannot be renamed." });
    }
    list[idx] = name;
    if (key === "academicSessions" && settings.currentSession === old) settings.currentSession = name;

    settings.markModified(key);
    await settings.save();
    if (CATEGORY_MODEL[key]) await CATEGORY_MODEL[key].updateMany({ category: old }, { $set: { category: name } });
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/settings/:key/:index  (remove one item)
exports.deleteSettingItem = async (req, res) => {
  try {
    const { key, index } = req.params;
    if (!ARRAY_KEYS.includes(key)) {
      return res.status(400).json({ message: "Invalid settings field" });
    }
    const idx = Number(index);
    const settings = await Settings.getSettings();
    const list = settings[key] || [];
    if (!Number.isInteger(idx) || idx < 0 || idx >= list.length) {
      return res.status(404).json({ message: "Item not found" });
    }
    list.splice(idx, 1);
    settings.markModified(key);
    await settings.save();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/settings/current-session
exports.updateCurrentSession = async (req, res) => {
  try {
    const value = String(req.body.currentSession || "").trim();
    if (!value) {
      return res.status(400).json({ message: "Session is required" });
    }
    const settings = await Settings.getSettings();
    settings.currentSession = value;
    await settings.save();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};