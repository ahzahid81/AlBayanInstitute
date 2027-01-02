import { Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { getSettings } from "./services/settingsCache";
import lazyPage from "./lib/lazyPage";
import { Spinner } from "./components/ui";
import PageError from "./components/PageError";
import ProtectedRoute from "./components/ProtectedRoute";
import StaffOrStudentRoute from "./components/StaffOrStudentRoute";
import AuthRedirect from "./components/AuthRedirect";
import WhatsAppButton from "./components/WhatsAppButton";
import AssistantButton from "./components/AssistantButton";
import LandingPage from "./pages/public/LandingPage";

// Only the home page is in the first download. Every other page is fetched when
// it is opened, so visitors do not download the office panel.
const MainLayout = lazyPage(() => import("./layouts/MainLayout"));

// Public website
const EventsPage = lazyPage(() => import("./pages/public/EventsPage"));
const EventDetails = lazyPage(() => import("./pages/public/EventDetails"));
const AllGallery = lazyPage(() => import("./pages/public/AllGallery"));
const CoursesPage = lazyPage(() => import("./pages/public/CoursesPage"));
const AdmissionPage = lazyPage(() => import("./pages/public/AdmissionPage"));
const OrderPage = lazyPage(() => import("./pages/public/OrderPage"));
const TrackOrder = lazyPage(() => import("./pages/public/TrackOrder"));
const CertificateView = lazyPage(() => import("./pages/public/CertificateView"));
const Login = lazyPage(() => import("./pages/Login"));
const StudentLogin = lazyPage(() => import("./pages/student/StudentLogin"));
const StudentRegister = lazyPage(() => import("./pages/student/StudentRegister"));
const StudentPortal = lazyPage(() => import("./pages/student/StudentPortal"));
const CourseVideoPage = lazyPage(() => import("./pages/student/CourseVideoPage"));

// Staff panel
const DashboardHome = lazyPage(() => import("./pages/DashboardHome"));
const DailySummary = lazyPage(() => import("./pages/DailySummary"));
const Courses = lazyPage(() => import("./pages/academics/Courses"));
const CourseForm = lazyPage(() => import("./pages/academics/CourseForm"));
const CourseVideos = lazyPage(() => import("./pages/academics/CourseVideos"));
const Batches = lazyPage(() => import("./pages/academics/Batches"));
const BatchForm = lazyPage(() => import("./pages/academics/BatchForm"));
const BatchDetail = lazyPage(() => import("./pages/academics/BatchDetail"));
const ClassRoutine = lazyPage(() => import("./pages/academics/ClassRoutine"));
const Certificates = lazyPage(() => import("./pages/academics/Certificates"));
const Admissions = lazyPage(() => import("./pages/academics/Admissions"));
const Students = lazyPage(() => import("./pages/students/Students"));
const StudentForm = lazyPage(() => import("./pages/students/StudentForm"));
const StudentDetails = lazyPage(() => import("./pages/students/StudentDetails"));
const SignupRequests = lazyPage(() => import("./pages/students/SignupRequests"));
const FeeSettings = lazyPage(() => import("./pages/finance/FeeSettings"));
const CollectPayment = lazyPage(() => import("./pages/finance/CollectPayment"));
const PaymentHistory = lazyPage(() => import("./pages/finance/PaymentHistory"));
const PaymentReceipt = lazyPage(() => import("./pages/finance/PaymentReceipt"));
const InstituteStatement = lazyPage(() => import("./pages/finance/InstituteStatement"));
const FinanceReports = lazyPage(() => import("./pages/finance/FinanceReports"));
const OnlinePayments = lazyPage(() => import("./pages/finance/OnlinePayments"));
const DailyAttendance = lazyPage(() => import("./pages/attendance/DailyAttendance"));
const AttendanceReport = lazyPage(() => import("./pages/attendance/AttendanceReport"));
const AttendanceManage = lazyPage(() => import("./pages/attendance/AttendanceManage"));
const ClassLog = lazyPage(() => import("./pages/classlog/ClassLog"));
const Homework = lazyPage(() => import("./pages/classlog/Homework"));
const Exams = lazyPage(() => import("./pages/exams/Exams"));
const MarksEntry = lazyPage(() => import("./pages/exams/MarksEntry"));
const ExamResults = lazyPage(() => import("./pages/exams/ExamResults"));
const ReportCardPage = lazyPage(() => import("./pages/exams/ReportCardPage"));
const ProgressReportPage = lazyPage(() => import("./pages/students/ProgressReportPage"));
const AdmitCards = lazyPage(() => import("./pages/exams/AdmitCards"));
const ExamAttendance = lazyPage(() => import("./pages/exam/ExamAttendance"));
const Orders = lazyPage(() => import("./pages/orders/Orders"));
const OrderDetail = lazyPage(() => import("./pages/orders/OrderDetail"));
const OrderPrint = lazyPage(() => import("./pages/orders/OrderPrint"));
const CreateOrder = lazyPage(() => import("./pages/orders/CreateOrder"));
const Books = lazyPage(() => import("./pages/orders/Books"));
const Teachers = lazyPage(() => import("./pages/Teachers"));
const TeacherEdit = lazyPage(() => import("./pages/TeacherEdit"));
const Events = lazyPage(() => import("./pages/admin/Events"));
const EventForm = lazyPage(() => import("./pages/admin/EventForm"));
const Gallery = lazyPage(() => import("./pages/admin/Gallery"));
const GalleryForm = lazyPage(() => import("./pages/admin/GalleryForm"));
const SystemSettings = lazyPage(() => import("./pages/settings/SystemSettings"));
const Quizzes = lazyPage(() => import("./pages/admin/Quizzes"));
const QuizForm = lazyPage(() => import("./pages/admin/QuizForm"));
const QuizResults = lazyPage(() => import("./pages/admin/QuizResults"));
const QuizPoints = lazyPage(() => import("./pages/admin/QuizPoints"));

const ADMIN = ["admin"];
const OFFICE = ["admin", "account-manager"];

// Role gate inside the staff layout.
function Only({ roles, children }) {
  const user = JSON.parse(localStorage.getItem("teacher") || "null");
  if (!user) return <Navigate to="/login" />;
  if (!roles.includes(user.role)) return <Navigate to="/dashboard" />;
  return children;
}

// Old addresses that people may have bookmarked.
const REDIRECTS = {
  "/collect-payment": "/finance/collect",
  "/payment-history": "/finance/payments",
  "/statement": "/finance/statement",
  "/fees/settings": "/finance/fee-settings",
  "/student-admission": "/students/admission",
  "/create-report": "/class-log",
  "/class-report": "/class-log",
  "/admin/courses": "/academics/courses",
  "/exam/management": "/exams",
  "/exam/marks-entry": "/exams/marks",
  "/exam/results": "/exams/results",
  "/exam/admit-card": "/exams/admit-cards",
  "/admin": "/dashboard",
};

function App() {
  useEffect(() => {
    getSettings().catch(() => {});
  }, []);

  return (
    <BrowserRouter>
      <PageError>
      <Suspense fallback={<Spinner />}>
      <Routes>
        {/* Public website */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/:id" element={<EventDetails />} />
        <Route path="/gallery" element={<AllGallery />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/courses/:id/videos" element={<CourseVideoPage />} />
        <Route path="/admission/:courseId" element={<AdmissionPage />} />
        <Route path="/order" element={<OrderPage />} />
        <Route path="/track-order" element={<TrackOrder />} />
        <Route path="/certificate/:token" element={<CertificateView />} />
        <Route path="/login" element={<AuthRedirect><Login /></AuthRedirect>} />
        <Route path="/student-login" element={<StudentLogin />} />
        <Route path="/student-register" element={<StudentRegister />} />
        <Route path="/student-register/:courseId" element={<StudentRegister />} />
        <Route path="/student-portal" element={<StudentPortal />} />
        <Route path="/payment/receipt/:id" element={<StaffOrStudentRoute><PaymentReceipt /></StaffOrStudentRoute>} />

        {/* Printable documents (no sidebar) */}
        <Route path="/orders/print" element={<ProtectedRoute><Only roles={OFFICE}><OrderPrint /></Only></ProtectedRoute>} />

        {/* Staff panel */}
        <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<DashboardHome />} />
          <Route path="/daily-summary" element={<Only roles={OFFICE}><DailySummary /></Only>} />

          <Route path="/academics/courses" element={<Only roles={ADMIN}><Courses /></Only>} />
          <Route path="/academics/courses/new" element={<Only roles={ADMIN}><CourseForm /></Only>} />
          <Route path="/academics/courses/:id/edit" element={<Only roles={ADMIN}><CourseForm /></Only>} />
          <Route path="/academics/courses/:id/videos" element={<Only roles={ADMIN}><CourseVideos /></Only>} />
          <Route path="/academics/batches" element={<Only roles={OFFICE}><Batches /></Only>} />
          <Route path="/academics/batches/new" element={<Only roles={ADMIN}><BatchForm /></Only>} />
          <Route path="/academics/batches/:id" element={<Only roles={OFFICE}><BatchDetail /></Only>} />
          <Route path="/academics/batches/:id/edit" element={<Only roles={ADMIN}><BatchForm /></Only>} />
          <Route path="/academics/routine" element={<ClassRoutine />} />
          <Route path="/academics/certificates" element={<Only roles={ADMIN}><Certificates /></Only>} />
          <Route path="/academics/admissions" element={<Only roles={OFFICE}><Admissions /></Only>} />

          <Route path="/students" element={<Only roles={OFFICE}><Students /></Only>} />
          <Route path="/students/admission" element={<Only roles={OFFICE}><StudentForm /></Only>} />
          <Route path="/students/signups" element={<Only roles={ADMIN}><SignupRequests /></Only>} />
          <Route path="/students/:id" element={<Only roles={OFFICE}><StudentDetails /></Only>} />
          <Route path="/students/:id/edit" element={<Only roles={OFFICE}><StudentForm /></Only>} />
          <Route path="/students/:id/progress-report" element={<Only roles={OFFICE}><ProgressReportPage /></Only>} />

          <Route path="/finance/collect" element={<Only roles={OFFICE}><CollectPayment /></Only>} />
          <Route path="/finance/online" element={<Only roles={OFFICE}><OnlinePayments /></Only>} />
          <Route path="/finance/payments" element={<Only roles={OFFICE}><PaymentHistory /></Only>} />
          <Route path="/finance/statement" element={<Only roles={OFFICE}><InstituteStatement /></Only>} />
          <Route path="/finance/reports" element={<Only roles={OFFICE}><FinanceReports /></Only>} />
          <Route path="/finance/fee-settings" element={<Only roles={OFFICE}><FeeSettings /></Only>} />

          <Route path="/attendance/daily" element={<DailyAttendance />} />
          <Route path="/attendance/report" element={<AttendanceReport />} />
          <Route path="/attendance/manage" element={<Only roles={ADMIN}><AttendanceManage /></Only>} />
          <Route path="/class-log" element={<ClassLog />} />
          <Route path="/class-log/new" element={<ClassLog />} />
          <Route path="/homework" element={<Homework />} />

          <Route path="/exams" element={<Exams />} />
          <Route path="/exams/marks" element={<MarksEntry />} />
          <Route path="/exams/results" element={<ExamResults />} />
          <Route path="/exams/:examId/report-card/:studentId" element={<ReportCardPage />} />
          <Route path="/exams/admit-cards" element={<Only roles={OFFICE}><AdmitCards /></Only>} />
          <Route path="/exam/attendance" element={<ExamAttendance />} />

          <Route path="/orders" element={<Only roles={OFFICE}><Orders /></Only>} />
          <Route path="/orders/new" element={<Only roles={OFFICE}><CreateOrder /></Only>} />
          <Route path="/orders/books" element={<Only roles={ADMIN}><Books /></Only>} />
          <Route path="/orders/:id" element={<Only roles={OFFICE}><OrderDetail /></Only>} />

          <Route path="/teachers" element={<Only roles={ADMIN}><Teachers /></Only>} />
          <Route path="/teachers/:id/edit" element={<Only roles={ADMIN}><TeacherEdit /></Only>} />
          <Route path="/admin/events" element={<Only roles={ADMIN}><Events /></Only>} />
          <Route path="/admin/events/new" element={<Only roles={ADMIN}><EventForm /></Only>} />
          <Route path="/admin/events/:id/edit" element={<Only roles={ADMIN}><EventForm /></Only>} />
          <Route path="/admin/gallery" element={<Only roles={ADMIN}><Gallery /></Only>} />
          <Route path="/admin/gallery/new" element={<Only roles={ADMIN}><GalleryForm /></Only>} />
          <Route path="/admin/gallery/:id/edit" element={<Only roles={ADMIN}><GalleryForm /></Only>} />
          <Route path="/admin/quizzes" element={<Only roles={ADMIN}><Quizzes /></Only>} />
          <Route path="/admin/quizzes/new" element={<Only roles={ADMIN}><QuizForm /></Only>} />
          <Route path="/admin/quizzes/:id/edit" element={<Only roles={ADMIN}><QuizForm /></Only>} />
          <Route path="/admin/quizzes/:id/results" element={<Only roles={ADMIN}><QuizResults /></Only>} />
          <Route path="/admin/quiz-points" element={<Only roles={ADMIN}><QuizPoints /></Only>} />
          <Route path="/admin/settings" element={<Only roles={ADMIN}><SystemSettings /></Only>} />

          {Object.entries(REDIRECTS).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
        </Route>

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      <WhatsAppButton />
      <AssistantButton />
      </Suspense>
      </PageError>
    </BrowserRouter>
  );
}

export default App;
