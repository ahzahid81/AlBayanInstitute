const crypto = require("crypto");

// Readable random password: no 0/O, 1/l/I so it can be read out over the phone.
const CHARS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const generatePassword = (length = 10) => {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i += 1) out += CHARS[bytes[i] % CHARS.length];
  return out;
};

const MIN_STAFF_PASSWORD = 8;
const MIN_STUDENT_PASSWORD = 6;

// A token issued before the last password change is no longer accepted.
const tokenIsStale = (decoded, passwordChangedAt) =>
  Boolean(passwordChangedAt && decoded?.iat && decoded.iat * 1000 < new Date(passwordChangedAt).getTime() - 1000);

module.exports = { generatePassword, tokenIsStale, MIN_STAFF_PASSWORD, MIN_STUDENT_PASSWORD };
