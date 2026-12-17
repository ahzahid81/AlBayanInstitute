const { verify, bearer, loadStudent } = require("./authMiddleware");

// Student portal sign-in required.
const protectStudent = async (req, res, next) => {
  try {
    const student = await loadStudent(verify(bearer(req)));
    if (!student) return res.status(401).json({ message: "Please sign in again." });
    req.student = student;
    return next();
  } catch {
    return res.status(401).json({ message: "Please sign in again." });
  }
};

module.exports = { protectStudent };
