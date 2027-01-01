const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

// Drop keys that MongoDB treats as operators ($gt, $where...) or paths (a.b)
// from anything a client sends, so a JSON body can never turn into a query operator.
const clean = (value, depth = 0) => {
  if (depth > 20 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => clean(v, depth + 1));
  if (Buffer.isBuffer(value) || value instanceof Date) return value;
  for (const key of Object.keys(value)) {
    if (key.startsWith("$") || key.includes(".") || key === "__proto__" || key === "constructor" || key === "prototype") delete value[key];
    else value[key] = clean(value[key], depth + 1);
  }
  return value;
};
const sanitize = (req, res, next) => {
  if (req.body && typeof req.body === "object") clean(req.body);
  if (req.params && typeof req.params === "object") clean(req.params);
  next();
};

const limiter = (windowMinutes, max, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message },
  });

// Sign-in: 10 tries per 15 minutes from one address (only failed tries count).
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many sign-in attempts. Please wait 15 minutes and try again." },
});
// A student changing their own password: only failed tries count.
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many tries. Please wait 15 minutes and try again. / ১৫ মিনিট পর আবার চেষ্টা করুন।" },
});
// Public forms (admission applications, book orders).
const publicFormLimiter = limiter(60, 20, "Too many submissions from this connection. Please try again later or call us.");
// Order tracking lookups.
const trackLimiter = limiter(15, 30, "Too many lookups. Please wait a few minutes.");
// Opening certificates from their QR code. Only failed lookups count, so a class
// scanning its certificates together is fine but guessing links is not.
const certificateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many lookups. Please wait a few minutes." },
});
// Questions to the website assistant that go to Gemini, which costs money.
const assistantLimiter = limiter(60, 30, "Too many questions. Please wait a while.");
// Everything else under /api, generous enough for normal office use.
const apiLimiter = limiter(15, 1500, "Too many requests. Please slow down.");

// CORS: set CORS_ORIGINS (comma separated, e.g. https://albayaninstitute.com,https://www.albayaninstitute.com)
// to allow only those sites. Without it every origin is allowed, which is safe for bearer
// tokens but less strict.
const corsOptions = () => {
  const list = String(process.env.CORS_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!list.length) return {};
  return {
    origin: (origin, cb) => {
      if (!origin || list.includes(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin)) return cb(null, true);
      return cb(null, false);
    },
  };
};

const headers = helmet({
  // The API serves JSON and uploaded pictures that the website shows from another origin.
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: false,
});

// Last-resort error handler: log the details, never send stack traces to the browser.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err?.type === "entity.too.large") return res.status(413).json({ message: "Request is too large." });
  if (err?.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid request body." });
  if (err?.name === "MulterError") return res.status(400).json({ message: err.code === "LIMIT_FILE_SIZE" ? "File is too large." : "Upload failed." });
  console.error(err);
  res.status(err?.status || 500).json({ message: err?.status && err.status < 500 ? err.message : "Something went wrong on the server." });
};

module.exports = { sanitize, headers, corsOptions, loginLimiter, passwordLimiter, publicFormLimiter, trackLimiter, certificateLimiter, assistantLimiter, apiLimiter, errorHandler };
