const crypto = require("crypto");
const Quiz = require("../models/Quiz");
const QuizAttempt = require("../models/QuizAttempt");
const { TEMPLATES, buildFromTemplate } = require("../data/quizBank");

// Ready-made lesson quizzes keep themselves up to date with the question bank
// in data/quizBank.js: when the bank changes, the quiz's title, description and
// questions are replaced. The admin's own settings (time, questions per
// student, published) are kept. A quiz that a student has already started or
// taken is left as it is, so nobody's answers or points change.

// A fingerprint of a template's content, to see when the bank has changed.
const templateHash = (key) => {
  const t = TEMPLATES[key];
  if (!t) return "";
  return crypto.createHash("sha1").update(JSON.stringify([t.title, t.titleBn, t.description, t.questions])).digest("hex");
};

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
// Lesson quizzes added before quizzes remembered their template: find it from
// the title ("Lesson 1 Quiz: …" or "পাঠ ১ কুইজ: …").
const guessTemplate = (q) => {
  const m = `${q.title || ""} ${q.titleBn || ""}`.match(/Lesson\s*(\d+)\s*Quiz|পাঠ\s*([০-৯]+)\s*কুইজ/i);
  if (!m) return null;
  const n = m[1] || [...m[2]].map((d) => BN_DIGITS.indexOf(d)).join("");
  const key = `ilm-lesson-${Number(n)}`;
  return TEMPLATES[key]?.lesson ? key : null;
};

const syncLessonQuizzes = async () => {
  const quizzes = await Quiz.find({ $or: [{ template: { $nin: [null, ""] } }, { video: { $ne: null } }] })
    .select("template templateHash title titleBn video").lean();
  for (const q of quizzes) {
    const key = q.template || guessTemplate(q);
    if (!key || !TEMPLATES[key]) continue;
    const hash = templateHash(key);
    if (q.template === key && q.templateHash === hash) continue;
    const taken = await QuizAttempt.exists({ quiz: q._id });
    if (taken) {
      // Keep its questions; just remember which template it came from.
      if (q.template !== key) await Quiz.updateOne({ _id: q._id }, { $set: { template: key } });
      continue;
    }
    const data = buildFromTemplate(key);
    await Quiz.updateOne({ _id: q._id }, {
      $set: { template: key, templateHash: hash, title: data.title, titleBn: data.titleBn, description: data.description, questions: data.questions },
    });
  }
};

// Runs once per server start (again after a failure).
let running = null;
const ensureLessonQuizzesSynced = () => {
  if (!running) running = syncLessonQuizzes().catch((e) => { running = null; console.error("Lesson quiz sync failed:", e.message); });
  return running;
};

module.exports = { ensureLessonQuizzesSynced, syncLessonQuizzes, templateHash };
