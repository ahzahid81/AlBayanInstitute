import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Bi from "../../components/Bi";
import { studentSignedIn, currentStudent } from "../../lib/studentSession";

const logo = "/AlBayanLogo.png";


// Page frame for the quiz pages, in the same style as the other public pages.
export default function QuizShell({ children, back = { to: "/", en: "Back to Home", bn: "হোমে ফিরুন" }, wide = false }) {
  const student = studentSignedIn() ? currentStudent() : null;
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-gray-200/70 shadow-[0_6px_24px_-16px_rgb(28_26_24/0.2)] print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <img src={logo} alt="Al Bayan Institute" className="w-9 h-9 object-contain flex-shrink-0" />
            <span className="text-lg font-bold text-gray-900 truncate">Al Bayan Institute</span>
          </Link>
          {student ? (
            <Link to="/student-portal" className="px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 rounded-xl transition whitespace-nowrap truncate max-w-[50%]">{student.name || "My portal"}</Link>
          ) : (
            <Link to="/student-login" className="px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 rounded-xl transition whitespace-nowrap">Student Login</Link>
          )}
        </div>
      </header>
      <main className={`relative mx-auto w-full px-4 sm:px-6 py-8 flex-1 ${wide ? "max-w-7xl" : "max-w-4xl"}`}>
        {back && (
          <Link to={back.to} className="group inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition print:hidden">
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" /> <Bi en={back.en} bn={back.bn} />
          </Link>
        )}
        {children}
      </main>
    </div>
  );
}
