// Small helpers shared by controllers.
const fail = (res, status, message, extra = {}) => res.status(status).json({ success: false, message, ...extra });

const wrap = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {}).join(", ") || "value";
      return fail(res, 409, `Duplicate ${field}: that record already exists.`);
    }
    if (error.name === "CastError") return fail(res, 404, "Not found.");
    if (error.name === "ValidationError") return fail(res, 400, Object.values(error.errors).map((e) => e.message).join(" "));
    console.log(error);
    return fail(res, 500, error.message);
  }
};

const pick = (body, keys) => {
  const out = {};
  keys.forEach((k) => {
    if (body[k] !== undefined) out[k] = typeof body[k] === "string" ? body[k].trim() : body[k];
  });
  return out;
};

const escapeRegex = (s = "") => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = { fail, wrap, pick, escapeRegex };
