const mongoose = require("mongoose");

// Institute-wide settings: the institute's profile (used on receipts,
// courier labels and the website), payment methods and their accounts,
// and the current session label used on finance records.
const settingsSchema = new mongoose.Schema(
  {
    instituteName: { type: String, default: "Al Bayan Institute" },
    instituteNameBn: { type: String, default: "আল বায়ান ইনস্টিটিউট" },
    tagline: { type: String, default: "Learn Arabic Language & Islamic Shariah" },
    address: { type: String, default: "Ayub Complex (3rd floor), beside Queens Hospital, Subidbazar, Sylhet" },
    addressBn: { type: String, default: "আইয়ুব কমপ্লেক্স ৩য় তলা, (কুইন্স হসপিটালের পাশে), সুবিদবাজার, সিলেট" },
    phone: { type: String, default: "+880 1733-235384" },
    email: { type: String, default: "" },
    website: { type: String, default: "albayaninstitute.com" },
    facebook: { type: String, default: "https://www.facebook.com/albayanarabi" },
    // Website mode: false = in person now, fully online soon; true = fully online institute.
    websiteOnline: { type: Boolean, default: false },
    expenseCategories: [String],
    incomeCategories: [String],
    examNames: [String],
    paymentMethods: [String],
    academicSessions: [String],
    currentSession: { type: String, default: String(new Date().getFullYear()) },
    paymentMethodAccounts: { type: Object, default: {} },
  },
  { timestamps: true }
);

const DEFAULT_SETTINGS = {
  expenseCategories: ["Salary", "Rent", "Utilities", "Teaching Materials", "Printing", "Marketing", "Maintenance", "Courier", "Other"],
  incomeCategories: ["Book Sales", "Donation", "Event", "Other"],
  paymentMethods: ["Cash", "bKash", "Nagad", "Rocket", "Bank", "Cheque", "Card", "Online", "Other"],
  academicSessions: ["2026", "2027", "2028"],
  paymentMethodAccounts: {},
};

settingsSchema.statics.getSettings = async function () {
  let settings = await this.findOne();
  if (!settings) return this.create(DEFAULT_SETTINGS);

  let changed = false;
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    const v = settings[key];
    const emptyList = Array.isArray(v) && v.length === 0 && Array.isArray(DEFAULT_SETTINGS[key]);
    if (v === undefined || v === null || emptyList) {
      settings[key] = DEFAULT_SETTINGS[key];
      changed = true;
    }
  }
  if (changed) {
    try {
      await settings.save();
    } catch {
      /* keep in-memory corrected copy */
    }
  }
  return settings;
};

module.exports = mongoose.model("Settings", settingsSchema);
