const Course = require("../models/Course");

const imagePath = (filename) => `/uploads/courses/${filename}`;

// =====================================
// VALIDATE + NORMALISE BODY
// Returns { data } or { error }. With partial=true only the
// fields that were sent are checked (used by update).
// =====================================

const readCourseBody = (body = {}, partial = false) => {
  const data = {};
  const has = (key) => body[key] !== undefined;

  const requiredText = [
    ["name", "Course name is required"],
    ["instructor", "Course instructor is required"],
  ];

  for (const [key, message] of requiredText) {
    if (!partial || has(key)) {
      const value = String(body[key] ?? "").trim();
      if (!value) return { error: message };
      data[key] = value;
    }
  }

  if (!partial || has("courseType")) {
    if (!Course.COURSE_TYPES.includes(body.courseType)) {
      return { error: "Choose a valid course type" };
    }
    data.courseType = body.courseType;
  }

  if (!partial || has("feeType")) {
    if (!Course.FEE_TYPES.includes(body.feeType)) {
      return { error: "Choose a valid fee type" };
    }
    data.feeType = body.feeType;
  }

  if (!partial || has("feeAmount")) {
    const raw = String(body.feeAmount ?? "").trim();
    const amount = Number(raw);
    if (raw === "" || !Number.isFinite(amount) || amount < 0) {
      return { error: "Enter a valid fee amount" };
    }
    data.feeAmount = amount;
  }

  if (has("duration")) {
    data.duration = String(body.duration).trim();
  }

  return { data };
};

// =====================================
// CREATE COURSE
// =====================================

const createCourse = async (req, res) => {
  try {
    const { data, error } = readCourseBody(req.body);
    if (error) return res.status(400).json({ message: error });

    if (req.file) data.thumbnail = imagePath(req.file.filename);

    const course = await Course.create(data);

    res.status(201).json({ success: true, course });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// =====================================
// LIST COURSES (recent first)
// Supports ?limit=N
// =====================================

const getCourses = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit, 10);

    let query = Course.find().sort({ createdAt: -1 });

    if (!Number.isNaN(limit) && limit > 0) {
      query = query.limit(limit);
    }

    const courses = await query.lean();

    res.status(200).json(courses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// =====================================
// SINGLE COURSE
// =====================================

const getCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).lean();

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    res.status(200).json(course);
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(404).json({ message: "Course not found" });
    }
    res.status(500).json({ message: error.message });
  }
};

// =====================================
// UPDATE COURSE
// Send removeThumbnail=true to clear the photo.
// =====================================

const updateCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    const { data, error } = readCourseBody(req.body, true);
    if (error) return res.status(400).json({ message: error });

    Object.assign(course, data);

    if (req.file) {
      course.thumbnail = imagePath(req.file.filename);
    } else if (req.body.removeThumbnail === "true") {
      course.thumbnail = "";
    }

    await course.save();

    res.status(200).json({ success: true, course });
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(404).json({ message: "Course not found" });
    }
    res.status(500).json({ message: error.message });
  }
};

// =====================================
// DELETE COURSE
// =====================================

const deleteCourse = async (req, res) => {
  try {
    const course = await Course.findByIdAndDelete(req.params.id);

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    res.status(200).json({ success: true, message: "Course deleted" });
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(404).json({ message: "Course not found" });
    }
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createCourse,
  getCourses,
  getCourse,
  updateCourse,
  deleteCourse,
};
