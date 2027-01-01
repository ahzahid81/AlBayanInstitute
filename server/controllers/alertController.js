const { fail, wrap } = require("../utils/http");
const { isReady, sender, getAlertSettings, saveAlertSettings, sendTest } = require("../services/emailAlerts");

const MAX_RECIPIENTS = 5;
const view = (s) => ({ ready: isReady(), sender: sender(), enabled: s.enabled, recipients: s.recipients, lastSentAt: s.lastSentAt, lastError: s.lastError, lastErrorAt: s.lastErrorAt });

const getAlerts = wrap(async (req, res) => {
  res.json(view(await getAlertSettings()));
});

const updateAlerts = wrap(async (req, res) => {
  const values = {};
  if (req.body.enabled !== undefined) {
    if (typeof req.body.enabled !== "boolean") return fail(res, 400, "Alerts must be on or off.");
    values.enabled = req.body.enabled;
  }
  if (req.body.recipients !== undefined) {
    const list = String(req.body.recipients).split(/[\s,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
    const recipients = [...new Set(list)];
    const wrong = recipients.find((r) => !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(r));
    if (wrong) return fail(res, 400, `"${wrong}" is not a valid email address.`);
    if (recipients.length > MAX_RECIPIENTS) return fail(res, 400, `Please give at most ${MAX_RECIPIENTS} email addresses.`);
    values.recipients = recipients;
  }
  res.json(view(await saveAlertSettings(values)));
});

const testAlert = wrap(async (req, res) => {
  if (!isReady()) return fail(res, 400, "The sending Gmail is not set up on the server yet.");
  try {
    res.json(view(await sendTest()));
  } catch (error) {
    if (!error.expected) throw error;
    fail(res, 502, error.message);
  }
});

module.exports = { getAlerts, updateAlerts, testAlert };
