const Enrollment = require("../models/Enrollment");
const Report = require("../models/Report");
const CourseVideo = require("../models/CourseVideo");
const Course = require("../models/Course");
const Quiz = require("../models/Quiz");
const AdmissionApplication = require("../models/AdmissionApplication");
const NotificationState = require("../models/NotificationState");
const { holidaysFor } = require("../utils/holidays");
const { ymd } = require("../utils/dayRange");
const { wrap } = require("../utils/http");
const { phaseOf, bnWindow } = require("../utils/quizWindow");

// Student portal notification bell. Notifications are built on the fly from
// what is already saved (class log homework, course videos, published lesson
// quizzes, enrollments and approved requests), so nothing else in the app has
// to change to send them. Only the student's read marks are stored.

const WINDOW_DAYS = 30;
const MAX_ITEMS = 40;
const MAX_READ_KEYS = 300;

const dayText = (day, year) => new Date(`${day}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}) });
const time = (d) => (d ? new Date(d).getTime() : 0);

const buildNotifications = async (student) => {
  const since = new Date(Date.now() - WINDOW_DAYS * 864e5);
  const enrollments = await Enrollment.find({ student: student._id })
    .populate("course", "name nameBn")
    .populate("batch", "name code")
    .select("course batch status enrollDate createdAt")
    .lean();
  const running = enrollments.filter((e) => ["Active", "Suspended"].includes(e.status));
  const batchIds = running.map((e) => e.batch?._id).filter(Boolean);
  const courseIds = [...new Set(running.map((e) => String(e.course?._id || "")).filter(Boolean))];

  const activeBatches = enrollments.filter((e) => e.status === "Active" && e.batch).map((e) => e.batch._id);
  const [reports, videos, quizzes, requests, holidays] = await Promise.all([
    batchIds.length
      ? Report.find({ batch: { $in: batchIds }, updatedAt: { $gte: since } }).populate("batch", "name").populate("course", "name").select("batch course date entries updatedAt").lean()
      : [],
    CourseVideo.find({ isPublished: true, updatedAt: { $gte: since }, ...(courseIds.length ? { course: { $in: courseIds } } : {}) })
      .select("course title createdAt updatedAt").lean(),
    courseIds.length
      ? Quiz.find({ isPublished: true, video: { $ne: null }, course: { $in: courseIds }, $or: [{ updatedAt: { $gte: since } }, { opensAt: { $gte: since } }] }).select("course title titleBn opensAt closesAt createdAt updatedAt").lean()
      : [],
    AdmissionApplication.find({ existingStudent: student._id, status: { $in: ["Approved", "Admitted"] }, updatedAt: { $gte: since } })
      .populate("course", "name").select("course status approvedAt updatedAt").lean(),
    activeBatches.length ? holidaysFor(activeBatches, ymd(new Date())) : [],
  ]);

  const videoCourseIds = [...new Set(videos.map((v) => String(v.course)))];
  const courses = videoCourseIds.length ? await Course.find({ _id: { $in: videoCourseIds }, status: { $ne: "Archived" } }).select("name").lean() : [];
  const courseName = Object.fromEntries(courses.map((c) => [String(c._id), c.name]));

  const items = [];
  reports.forEach((r) => {
    (r.entries || []).forEach((e) => {
      if (!e.homeWork?.trim()) return;
      items.push({
        key: `hw:${e._id}`,
        type: "homework",
        title: `New homework: ${e.subject || "Class"}`,
        text: e.homeWork.trim().slice(0, 140),
        meta: [r.course?.name, r.batch?.name].filter(Boolean).join(" · "),
        at: e._id.getTimestamp ? e._id.getTimestamp() : r.updatedAt, // when the entry was added
        tab: "homework",
      });
    });
  });
  videos.forEach((v) => {
    if (!courseName[String(v.course)]) return; // archived course
    items.push({ key: `video:${v._id}`, type: "video", title: "New lesson video", text: v.title, meta: courseName[String(v.course)], at: v.createdAt > since ? v.createdAt : v.updatedAt, tab: "videos" });
  });
  quizzes.forEach((q) => {
    // A quiz with a fixed time: first its time, then a new note when it opens.
    if (q.opensAt && q.closesAt) {
      const phase = phaseOf(q);
      if (phase === "closed") return;
      const soon = phase === "soon";
      items.push({ key: `quiz:${q._id}:${soon ? "soon" : "open"}:${time(q.opensAt)}`, type: "quiz", title: soon ? "কুইজের সময় ঠিক হয়েছে" : "কুইজ শুরু হয়েছে", text: q.titleBn || q.title, meta: bnWindow(q), at: soon ? q.updatedAt : q.opensAt, tab: "videos" });
      return;
    }
    items.push({ key: `quiz:${q._id}`, type: "quiz", title: "নতুন কুইজ", text: q.titleBn || q.title, meta: "", at: q.updatedAt, tab: "videos" });
  });
  enrollments.forEach((e) => {
    const at = e.createdAt || e.enrollDate;
    if (time(at) < since.getTime()) return;
    items.push({ key: `enroll:${e._id}`, type: "enrollment", title: "Enrollment confirmed", text: `You are enrolled in ${e.course?.name || "a course"}${e.batch?.name ? ` (${e.batch.name})` : ""}.`, meta: "", at, tab: "home" });
  });
  requests.forEach((a) => {
    if (a.status === "Admitted") return; // the enrollment above already says so
    items.push({ key: `request:${a._id}`, type: "enrollment", title: "Enrollment request approved", text: `Your request for ${a.course?.name || "a course"} was approved. The office will contact you soon.`, meta: "", at: a.approvedAt || a.updatedAt, tab: "home" });
  });
  holidays.forEach((h) => {
    if (time(h.updatedAt) < since.getTime()) return;
    // The dates are in the key, so a changed date shows as new again.
    items.push({ key: `holiday:${h._id}:${h.from}:${h.to}`, type: "holiday", title: `Holiday: ${h.title}`, text: h.from === h.to ? `No class on ${dayText(h.from, true)}.` : `No class from ${dayText(h.from)} to ${dayText(h.to, true)}.`, meta: h.note || "", at: h.updatedAt, tab: "routine" });
  });
  if (student.approvalAt && time(student.approvalAt) >= since.getTime()) {
    items.push({ key: `account:${student._id}`, type: "enrollment", title: "Account approved", text: "Welcome! Your student account was approved by the office.", meta: "", at: student.approvalAt, tab: "home" });
  }

  return items.sort((a, b) => time(b.at) - time(a.at)).slice(0, MAX_ITEMS);
};

const loadState = (student) => NotificationState.findOne({ student: student._id }).lean();

// GET /student-portal/notifications
const getNotifications = wrap(async (req, res) => {
  const [items, state] = await Promise.all([buildNotifications(req.student), loadState(req.student)]);
  const seenAt = time(state?.seenAt);
  const read = new Set(state?.readKeys || []);
  const list = items.map((n) => ({ ...n, read: time(n.at) <= seenAt || read.has(n.key) }));
  res.json({ success: true, unread: list.filter((n) => !n.read).length, notifications: list });
});

// POST /student-portal/notifications/read  { key } marks one, no key marks all.
const markNotificationsRead = wrap(async (req, res) => {
  const key = typeof req.body?.key === "string" ? req.body.key.slice(0, 80) : "";
  // Marking all keeps every current key too, so an item edited later does not come back as new.
  const update = key
    ? { $addToSet: { readKeys: key } }
    : { seenAt: new Date(), $addToSet: { readKeys: { $each: (await buildNotifications(req.student)).map((n) => n.key) } } };
  const state = await NotificationState.findOneAndUpdate({ student: req.student._id }, update, { upsert: true, returnDocument: "after" });
  if (state.readKeys.length > MAX_READ_KEYS) {
    state.readKeys = state.readKeys.slice(-MAX_READ_KEYS);
    await state.save();
  }
  res.json({ success: true });
});

module.exports = { getNotifications, markNotificationsRead, buildNotifications };
