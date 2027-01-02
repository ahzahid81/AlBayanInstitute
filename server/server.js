// Force Bangladesh timezone (Asia/Dhaka, UTC+6) for every date/time in the server
process.env.TZ = "Asia/Dhaka";

const express = require("express");
const path = require("path");
const os = require("os");
const cors = require("cors");
const dotenv = require("dotenv");
const compression = require("compression");
const security = require("./middlewares/security");
const { serveStoredImage } = require("./utils/imageStore");

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const reportRoutes = require("./routes/reportRoutes");
const teacherRoutes = require("./routes/teacherRoutes");
const studentRoutes = require("./routes/studentRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const examSettingRoutes = require("./routes/examSettingRoutes");
const feeRoutes = require("./routes/feeRoutes");
const studentLedgerRoutes = require("./routes/studentLedgerRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const examAttendanceRoutes = require("./routes/examAttendanceRoutes");
const studentPortalRoutes = require("./routes/studentPortalRoutes");
const publicRoutes = require("./routes/publicRoutes");
const eventRoutes = require("./routes/eventRoutes");
const galleryRoutes = require("./routes/galleryRoutes");
const examNameRoutes = require("./routes/examNameRoutes");
const statementRoutes = require("./routes/statementRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const courseRoutes = require("./routes/courseRoutes");
const batchRoutes = require("./routes/batchRoutes");
const enrollmentRoutes = require("./routes/enrollmentRoutes");
const admissionRoutes = require("./routes/admissionRoutes");
const orderRoutes = require("./routes/orderRoutes");
const bookCatalogRoutes = require("./routes/bookCatalogRoutes");
const courseVideoRoutes = require("./routes/courseVideoRoutes");
const quizRoutes = require("./routes/quizRoutes");
const progressReportRoutes = require("./routes/progressReportRoutes");
const onlinePaymentRoutes = require("./routes/onlinePaymentRoutes");
const batchCertificateRoutes = require("./routes/batchCertificateRoutes");
const alertRoutes = require("./routes/alertRoutes");
const holidayRoutes = require("./routes/holidayRoutes");


dotenv.config();

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET must be set.");
}
if (process.env.JWT_SECRET.length < 32) {
  console.warn("Warning: JWT_SECRET is short. Use a random value of 32+ characters.");
}

const app = express();

// Vercel sits in front of the app: trust its proxy so rate limits see the real client address.
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(security.headers);
app.use(cors(security.corsOptions()));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));
app.use(security.sanitize);
app.use("/api", security.apiLimiter);
app.use(["/api/auth/login", "/api/auth/student-login", "/api/auth/student-add-course"], security.loginLimiter);
app.use(["/api/public/apply", "/api/public/orders", "/api/auth/student-register"], (req, res, next) => (req.method === "POST" ? security.publicFormLimiter(req, res, next) : next()));
app.use("/api/public/orders/track", security.trackLimiter);
app.use("/api/public/certificates", security.certificateLimiter);

const uploadsDir = process.env.VERCEL
  ? path.join(os.tmpdir(), "al-bayan-uploads")
  : path.join(__dirname, "uploads");

// Uploaded pictures are kept in the database; the disk folder is only a fallback
// for pictures saved there before.
app.get("/uploads/:folder/:filename", serveStoredImage);
app.use(
  "/uploads",
  express.static(uploadsDir)
);

app.use(compression());

app.use("/api/auth", authRoutes);

app.use("/api/reports", reportRoutes);

app.use("/api/teachers", teacherRoutes);

app.use("/api/students", studentRoutes);

app.use("/api/payments", paymentRoutes);

app.use("/api/exams", examSettingRoutes);

app.use("/api/fees", feeRoutes);

app.use("/api/ledger", studentLedgerRoutes);

app.use("/api/settings", settingsRoutes);

app.use("/api/attendance", attendanceRoutes);

app.use("/api/exam-attendance", examAttendanceRoutes);

app.use("/api/student-portal", studentPortalRoutes);

app.use("/api/public", publicRoutes);

app.use("/api/events", eventRoutes);

app.use("/api/gallery", galleryRoutes);

app.use("/api/exam-names", examNameRoutes);

app.use("/api/statement", statementRoutes);

app.use("/api/dashboard", dashboardRoutes);

app.use("/api/courses", courseRoutes);

app.use("/api/batches", batchRoutes);

app.use("/api/enrollments", enrollmentRoutes);

app.use("/api/admissions", admissionRoutes);

app.use("/api/orders", orderRoutes);

app.use("/api/book-catalog", bookCatalogRoutes);

app.use("/api/course-videos", courseVideoRoutes);

app.use("/api/quizzes", quizRoutes);

app.use("/api/progress-report", progressReportRoutes);

app.use("/api/online-payments", onlinePaymentRoutes);

app.use("/api/certificates", batchCertificateRoutes);

app.use("/api/alerts", alertRoutes);

app.use("/api/holidays", holidayRoutes);

app.get("/", (req, res) => {
  res.send("API Running");
});

app.use("/api", (req, res) => res.status(404).json({ message: "Not found" }));
app.use(security.errorHandler);

if (require.main === module) {
  connectDB().then(() => {
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Server running on ${PORT}`);
    });
  });
}

module.exports = app;
