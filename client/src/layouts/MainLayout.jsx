import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import StudentSearch from "../components/StudentSearch";
import { Suspense, useState, useEffect } from "react";
import { Spinner } from "../components/ui";
const logo = "/AlBayanLogo.png";
import {
  LayoutDashboard,
  FileText,
  Users,
  GraduationCap,
  Library,
  Wallet,
  IdCard,
  Settings,
  Search,
  LogOut,
  Menu,
  X,
  ChevronDown,
  User,
  BookOpen,
  NotebookPen,
  BarChart3,
  CheckSquare,
  ClipboardList,
  Database,
  Receipt,
  BadgePercent,
  Landmark,
  CalendarDays,
  CalendarClock,
  Image as ImageIcon,
  ScanLine,
  Layers,
  Award,
  Inbox,
  Package,
  ShoppingCart,
  PenLine,
  UserCheck,
  ClipboardCheck,
  Trophy,
  Smartphone,
  ClipboardPen,
} from "lucide-react";

const ALL = ["admin", "teacher", "account-manager"];
const OFFICE = ["admin", "account-manager"];
const navGroups = [
  {
    label: "Main",
    items: [
      { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard, roles: ALL },
      { name: "Daily Summary", path: "/daily-summary", icon: ClipboardPen, roles: OFFICE },
      { name: "Daily Attendance", path: "/attendance/daily", icon: CheckSquare, roles: ALL },
      { name: "Class Log", path: "/class-log", icon: BookOpen, roles: ALL },
      { name: "Homework", path: "/homework", icon: NotebookPen, roles: ALL },
    ],
  },
  {
    label: "Academics",
    items: [
      { name: "Courses", path: "/academics/courses", icon: Library, roles: ["admin"] },
      { name: "Batches", path: "/academics/batches", icon: Layers, roles: OFFICE },
      { name: "Class Routine", path: "/academics/routine", icon: CalendarClock, roles: ALL },
      { name: "Certificates", path: "/academics/certificates", icon: Award, roles: ["admin"] },
      { name: "Enrollment Requests", path: "/academics/admissions", icon: Inbox, roles: OFFICE },
      { name: "Attendance Report", path: "/attendance/report", icon: ClipboardList, roles: ALL },
      { name: "Manage Attendance", path: "/attendance/manage", icon: Database, roles: ["admin"] },
    ],
  },
  {
    label: "Students",
    items: [
      { name: "All Students", path: "/students", icon: Users, roles: OFFICE },
      { name: "New Admission", path: "/students/admission", icon: GraduationCap, roles: OFFICE },
      { name: "Student Sign-ups", path: "/students/signups", icon: UserCheck, roles: ["admin"] },
    ],
  },
  {
    label: "Finance",
    items: [
      { name: "Collect Payment", path: "/finance/collect", icon: Wallet, roles: OFFICE },
      { name: "Online Payments", path: "/finance/online", icon: Smartphone, roles: OFFICE },
      { name: "Payment History", path: "/finance/payments", icon: Receipt, roles: OFFICE },
      { name: "Institute Statement", path: "/finance/statement", icon: Landmark, roles: OFFICE },
      { name: "Finance Reports", path: "/finance/reports", icon: BarChart3, roles: OFFICE },
      { name: "Fee Settings", path: "/finance/fee-settings", icon: BadgePercent, roles: OFFICE },
    ],
  },
  {
    label: "Exams",
    items: [
      { name: "Exams", path: "/exams", icon: FileText, roles: ALL },
      { name: "Marks Entry", path: "/exams/marks", icon: PenLine, roles: ALL },
      { name: "Results", path: "/exams/results", icon: BarChart3, roles: ALL },
      { name: "Admit Cards", path: "/exams/admit-cards", icon: IdCard, roles: OFFICE },
      { name: "Exam Attendance", path: "/exam/attendance", icon: ScanLine, roles: ALL },
      { name: "Website Quizzes", path: "/admin/quizzes", icon: ClipboardCheck, roles: ["admin"] },
      { name: "Quiz Points", path: "/admin/quiz-points", icon: Trophy, roles: ["admin"] },
    ],
  },
  {
    label: "Book Orders",
    items: [
      { name: "Orders", path: "/orders", icon: Package, roles: OFFICE },
      { name: "New Phone Order", path: "/orders/new", icon: ShoppingCart, roles: OFFICE },
      { name: "Books and Prices", path: "/orders/books", icon: Library, roles: ["admin"] },
    ],
  },
  {
    label: "Website and Admin",
    items: [
      { name: "Teachers and Staff", path: "/teachers", icon: User, roles: ["admin"] },
      { name: "Events", path: "/admin/events", icon: CalendarDays, roles: ["admin"] },
      { name: "Gallery", path: "/admin/gallery", icon: ImageIcon, roles: ["admin"] },
      { name: "System Settings", path: "/admin/settings", icon: Settings, roles: ["admin"] },
    ],
  },
];

const MainLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState({});
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);

  const teacher = JSON.parse(localStorage.getItem("teacher"));
  const navigate = useNavigate();
  const isOffice = ["admin", "account-manager"].includes(teacher?.role);

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/";
  };

  const filteredGroups = navGroups
    .map((group) => {
      const filteredItems = group.items.filter((item) =>
        item.roles.includes(teacher?.role)
      );
      if (!group.roles) {
        return { ...group, items: filteredItems };
      }
      if (group.roles.includes(teacher?.role) && filteredItems.length > 0) {
        return { ...group, items: filteredItems };
      }
      return null;
    })
    .filter((group) => group && group.items.length > 0);

  useEffect(() => {
    const defaultExpanded = {};
    filteredGroups.forEach((group) => {
      const isActive = group.items.some((item) => location.pathname === item.path);
      if (isActive) defaultExpanded[group.label] = true;
    });
    setExpandedGroups((prev) => ({ ...prev, ...defaultExpanded }));
  }, []);

  const toggleGroup = (label) => {
    setExpandedGroups((prev) => ({ ...prev, [label]: prev[label] === false }));
  };

  const getBreadcrumbs = () => {
    const parts = location.pathname.split("/").filter(Boolean);
    return parts;
  };

  const pageTitle = () => {
    // Sub-pages (a student's profile, an exam's marks) use their menu page's name.
    const match = filteredGroups
      .flatMap((group) => group.items)
      .filter((item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`))
      .sort((a, b) => b.path.length - a.path.length)[0];
    return match?.name || "Dashboard";
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="relative flex items-center gap-3 px-5 py-5 border-b border-gray-100 bg-gradient-to-b from-indigo-50/60 to-white">
        <div className="w-11 h-11 rounded-2xl bg-white ring-1 ring-indigo-100 shadow-md shadow-indigo-900/5 flex items-center justify-center flex-shrink-0">
          <img src={logo} alt="Al Bayan Institute" className="w-8 h-8 object-contain" />
        </div>
        <div className="min-w-0">
          <h1 className="text-[17px] font-bold tracking-tight text-gray-900 leading-tight truncate">Al Bayan Institute</h1>
          <p className="text-[11px] text-gray-400 font-medium mt-0.5">Institute Management</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {filteredGroups.map((group) => (
          <div key={group.label}>
            <button
              onClick={() => toggleGroup(group.label)}
              className="flex items-center justify-between w-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400 hover:text-gray-600 transition-colors"
            >
              {group.label}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  expandedGroups[group.label] === false ? "" : "rotate-180"
                }`}
              />
            </button>
            <div
              className={`mt-1 space-y-0.5 overflow-hidden transition-all duration-300 ${
                expandedGroups[group.label] === false ? "max-h-0 opacity-0" : "max-h-96 opacity-100"
              }`}
            >
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`group relative flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? "bg-gradient-to-r from-indigo-50 via-indigo-50/70 to-white text-indigo-700 ring-1 ring-indigo-100 shadow-sm shadow-indigo-600/5"
                        : "text-gray-600 hover:bg-gray-100/70 hover:text-gray-900"
                    }`}
                  >
                    <Icon
                      className={`w-4.5 h-4.5 flex-shrink-0 transition-colors ${
                        isActive ? "text-indigo-600" : "text-gray-400 group-hover:text-gray-600"
                      }`}
                      strokeWidth={1.8}
                    />
                    <span className="truncate">{item.name}</span>
                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-indigo-600" aria-hidden="true" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User Profile */}
      <div className="border-t border-gray-100 p-4">
        <div className="flex items-center gap-3 px-3 py-3 rounded-2xl bg-gray-50 ring-1 ring-gray-200/70">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 ring-2 ring-white flex items-center justify-center text-white font-bold text-sm shadow-sm flex-shrink-0">
            {teacher?.name?.charAt(0)?.toUpperCase() || "T"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{teacher?.name}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider ${
                  teacher?.role === "admin"
                    ? "bg-purple-100 text-purple-700"
                    : teacher?.role === "account-manager"
                    ? "bg-amber-100 text-amber-700"
                    : "bg-blue-100 text-blue-700"
                }`}
              >
                {teacher?.role}
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
            title="Logout"
            aria-label="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen app-canvas">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex fixed left-0 top-0 h-full w-64 bg-white border-r border-gray-200/70 shadow-[4px_0_24px_-20px_rgb(28_26_24/0.3)] z-30 flex-col">
        {sidebarContent}
      </aside>

      {/* Main Content Area */}
      <div className="md:ml-64 flex flex-col min-h-screen">
        {/* Topbar */}
        <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-xl border-b border-gray-200/70 shadow-[0_1px_0_0_rgb(255_255_255/0.6),0_8px_24px_-18px_rgb(28_26_24/0.25)]">
          <div className="flex items-center justify-between px-4 md:px-6 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                aria-label="Open menu"
                className="md:hidden p-2 rounded-xl text-gray-600 hover:bg-gray-100 transition-colors"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-gray-400 min-w-0">
                  <span className="text-gray-400">Pages</span>
                  {getBreadcrumbs().map((crumb, i) => (
                    <span key={crumb} className={`flex items-center gap-2 ${/^[0-9a-f]{24}$/.test(crumb) ? "min-w-0" : "whitespace-nowrap"}`}>
                      <span>/</span>
                      <span className={i === getBreadcrumbs().length - 1 ? "text-gray-700 font-medium truncate" : "truncate"}>
                        {crumb.charAt(0).toUpperCase() + crumb.slice(1).replace(/-/g, " ")}
                      </span>
                    </span>
                  ))}
                </div>
                <h1 className="text-lg font-bold tracking-tight text-gray-900 -mt-0.5 truncate">{pageTitle()}</h1>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Search */}
              <div className="hidden sm:block w-56 lg:w-72">
                {isOffice && <StudentSearch placeholder="Find a student..." onSelect={(st) => navigate(`/students/${st._id}`)} />}
              </div>
              <button
                className={`${isOffice ? "" : "hidden "}sm:hidden p-2 rounded-xl text-gray-500 hover:bg-gray-100 transition-colors`}
                aria-label="Find a student"
                onClick={() => setSearchOpen(!searchOpen)}
              >
                <Search className="w-5 h-5" />
              </button>

              
              {/* Profile */}
              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-gray-200">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 ring-2 ring-white flex items-center justify-center text-white font-bold text-xs shadow-sm">
                  {teacher?.name?.charAt(0)?.toUpperCase() || "T"}
                </div>
                <div className="hidden lg:block">
                  <p className="text-sm font-semibold text-gray-900 leading-tight">{teacher?.name}</p>
                  <p className="text-[11px] text-gray-400">{teacher?.email}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile search expand */}
          {searchOpen && (
            <div className="sm:hidden px-4 pb-3">
              {isOffice && <StudentSearch autoFocus placeholder="Find a student..." onSelect={(st) => { setSearchOpen(false); navigate(`/students/${st._id}`); }} />}
            </div>
          )}
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <Suspense fallback={<Spinner />}><Outlet /></Suspense>
        </main>
      </div>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm animate-fade-in" onClick={() => setSidebarOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-72 bg-white shadow-2xl flex flex-col animate-drawer-in">
            <button
              aria-label="Close menu"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-3 z-10 p-2 rounded-xl text-gray-400 hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex-1 overflow-y-auto">{sidebarContent}</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MainLayout;
