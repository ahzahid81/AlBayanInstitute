import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { getSettings } from "./services/settingsCache";

import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import StaffOrStudentRoute from "./components/StaffOrStudentRoute";
import AuthRedirect from "./components/AuthRedirect";

// Public website
import LandingPage from "./pages/public/LandingPage";
import EventsPage from "./pages/public/EventsPage";
import EventDetails from "./pages/public/EventDetails";
import AllGallery from "./pages/public/AllGallery";
import CoursesPage from "./pages/public/CoursesPage";
import OrderPage from "./pages/public/OrderPage";
import TrackOrder from "./pages/public/TrackOrder";
import Login from "./pages/Login";
import StudentLogin from "./pages/student/StudentLogin";
import StudentRegister from "./pages/student/StudentRegister";
import StudentPortal from "./pages/student/StudentPortal";
import CourseVideoPage from "./pages/student/CourseVideoPage";

// Staff panel
import DashboardHome from "./pages/DashboardHome";
import Courses from "./pages/academics/Courses";
import CourseForm from "./pages/academics/CourseForm";
import CourseVideos from "./pages/academics/CourseVideos";
import Batches from "./pages/academics/Batches";
import BatchForm from "./pages/academics/BatchForm";
import BatchDetail from "./pages/academics/BatchDetail";
import Admissions from "./pages/academics/Admissions";
import Students from "./pages/students/Students";
import StudentForm from "./pages/students/StudentForm";
import StudentDetails from "./pages/students/StudentDetails";
import SignupRequests from "./pages/students/SignupRequests";
import FeeSettings from "./pages/finance/FeeSettings";
import CollectPayment from "./pages/finance/CollectPayment";
import PaymentHistory from "./pages/finance/PaymentHistory";
import PaymentReceipt from "./pages/finance/PaymentReceipt";
import InstituteStatement from "./pages/finance/InstituteStatement";
import FinanceReports from "./pages/finance/FinanceReports";
import OnlinePayments from "./pages/finance/OnlinePayments";
import DailyAttendance from "./pages/attendance/DailyAttendance";
import AttendanceReport from "./pages/attendance/AttendanceReport";
import AttendanceManage from "./pages/attendance/AttendanceManage";
import ClassLog from "./pages/classlog/ClassLog";
import Homework from "./pages/classlog/Homework";
import Exams from "./pages/exams/Exams";
import MarksEntry from "./pages/exams/MarksEntry";
import ExamResults from "./pages/exams/ExamResults";
import ReportCardPage from "./pages/exams/ReportCardPage";
import ProgressReportPage from "./pages/students/ProgressReportPage";
import AdmitCards from "./pages/exams/AdmitCards";
import ExamAttendance from "./pages/exam/ExamAttendance";
import Orders from "./pages/orders/Orders";
import OrderDetail from "./pages/orders/OrderDetail";
import OrderPrint from "./pages/orders/OrderPrint";
import PhoneOrder from "./pages/orders/PhoneOrder";
import Teachers from "./pages/Teachers";
import TeacherEdit from "./pages/TeacherEdit";
import Events from "./pages/admin/Events";
import EventForm from "./pages/admin/EventForm";
import Gallery from "./pages/admin/Gallery";
import GalleryForm from "./pages/admin/GalleryForm";
import SystemSettings from "./pages/settings/SystemSettings";
import Quizzes from "./pages/admin/Quizzes";
import QuizForm from "./pages/admin/QuizForm";
import QuizResults from "./pages/admin/QuizResults";
import QuizPoints from "./pages/admin/QuizPoints";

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
      <Routes>
        {/* Public website */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/:id" element={<EventDetails />} />
        <Route path="/gallery" element={<AllGallery />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/courses/:id/videos" element={<CourseVideoPage />} />
        <Route path="/order" element={<OrderPage />} />
        <Route path="/track-order" element={<TrackOrder />} />
        <Route path="/login" element={<AuthRedirect><Login /></AuthRedirect>} />
        <Route path="/student-login" element={<StudentLogin />} />
        <Route path="/student-register" element={<StudentRegister />} />
        <Route path="/student-portal" element={<StudentPortal />} />
        <Route path="/payment/receipt/:id" element={<StaffOrStudentRoute><PaymentReceipt /></StaffOrStudentRoute>} />

        {/* Printable documents (no sidebar) */}
        <Route path="/orders/print" element={<ProtectedRoute><Only roles={OFFICE}><OrderPrint /></Only></ProtectedRoute>} />

        {/* Staff panel */}
        <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<DashboardHome />} />

          <Route path="/academics/courses" element={<Only roles={ADMIN}><Courses /></Only>} />
          <Route path="/academics/courses/new" element={<Only roles={ADMIN}><CourseForm /></Only>} />
          <Route path="/academics/courses/:id/edit" element={<Only roles={ADMIN}><CourseForm /></Only>} />
          <Route path="/academics/courses/:id/videos" element={<Only roles={ADMIN}><CourseVideos /></Only>} />
          <Route path="/academics/batches" element={<Only roles={OFFICE}><Batches /></Only>} />
          <Route path="/academics/batches/new" element={<Only roles={ADMIN}><BatchForm /></Only>} />
          <Route path="/academics/batches/:id" element={<Only roles={OFFICE}><BatchDetail /></Only>} />
          <Route path="/academics/batches/:id/edit" element={<Only roles={ADMIN}><BatchForm /></Only>} />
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
          <Route path="/orders/new" element={<Only roles={OFFICE}><PhoneOrder /></Only>} />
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
    </BrowserRouter>
  );
}

export default App;
