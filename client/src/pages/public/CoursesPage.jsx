import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
const logo = "/AlBayanLogo.png";
import { ArrowLeft, GraduationCap, Loader2, User, Clock, Wallet } from "lucide-react";
import { bdYear } from "../../utils/bdTime";
import SEO from "../../components/SEO";
import { SITE_URL } from "../../seo/config";
import { COURSE_TYPES, courseTypeLabel, feeTypeLabel, formatFee } from "../../lib/courseOptions";

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    api
      .get("/courses")
      .then((res) => setCourses(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const shown = filter === "all" ? courses : courses.filter((c) => c.courseType === filter);

  // Only offer filter chips for types that actually have courses
  const typesInUse = COURSE_TYPES.filter((t) => courses.some((c) => c.courseType === t.value));

  const jsonLd = courses.length
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Al Bayan Institue Courses",
        itemListElement: courses.map((course, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "Course",
            name: course.name,
            provider: { "@type": "Organization", name: "Al Bayan Institue", sameAs: SITE_URL },
          },
        })),
      }
    : undefined;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <SEO
        title="Courses"
        description="Courses offered at Al Bayan Institue — instructors, duration and fees."
        keywords="Al Bayan Institue courses, Arabic course Sylhet, Islamic course Sylhet"
        url={`${SITE_URL}/courses`}
        jsonLd={jsonLd}
      />

      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <img src={logo} alt="Al Bayan Institue" className="w-9 h-9 object-contain flex-shrink-0" />
            <span className="text-lg font-bold text-gray-900 truncate">Al Bayan Institue</span>
          </Link>
          <Link
            to="/student-login"
            className="px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 rounded-xl transition whitespace-nowrap"
          >
            Student Login
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-10 flex-1">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>

        <div className="text-center my-10">
          <h3 className="text-sm font-semibold text-indigo-600 uppercase tracking-wider">Learn With Us</h3>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mt-3">Our Courses</h1>
          <p className="text-gray-500 mt-3 max-w-2xl mx-auto text-sm leading-relaxed">
            Find the right course — see who teaches it, how long it runs and what it costs.
          </p>
        </div>

        {typesInUse.length > 1 && (
          <div className="flex flex-wrap justify-center gap-2 mb-8">
            {[{ value: "all", label: "All" }, ...typesInUse].map((t) => (
              <button
                key={t.value}
                onClick={() => setFilter(t.value)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                  filter === t.value
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                    : "bg-white border border-gray-200 text-gray-600 hover:border-indigo-300"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="text-center py-20">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
            <p className="text-sm text-gray-400 mt-4">Loading courses...</p>
          </div>
        ) : shown.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center">
            <GraduationCap className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="text-base font-semibold text-gray-700 mt-4">No courses yet</p>
            <p className="text-sm text-gray-400 mt-1">Check back soon — new courses are on the way.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {shown.map((course) => (
              <article
                key={course._id}
                className="group bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-xl transition-shadow duration-300 flex flex-col"
              >
                <div className="aspect-video bg-gray-100 overflow-hidden relative">
                  {course.thumbnail ? (
                    <img
                      src={course.thumbnail}
                      alt={course.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-100 to-purple-100">
                      <span className="text-5xl font-bold text-indigo-300">{course.name?.charAt(0)?.toUpperCase() || "?"}</span>
                    </div>
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/90 text-xs font-semibold text-indigo-700 shadow-sm">
                    {courseTypeLabel(course.courseType)}
                  </span>
                </div>
                <div className="p-5 flex flex-col gap-3 flex-1">
                  <h2 className="font-bold text-gray-900 leading-snug line-clamp-2">{course.name}</h2>
                  <ul className="space-y-1.5 text-sm text-gray-600 flex-1">
                    <li className="flex items-center gap-2">
                      <User className="w-4 h-4 text-indigo-500" /> {course.instructor}
                    </li>
                    {course.duration && (
                      <li className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-indigo-500" /> {course.duration}
                      </li>
                    )}
                    <li className="flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-indigo-500" /> {feeTypeLabel(course.feeType)}
                    </li>
                  </ul>
                  <div className="pt-3 border-t border-gray-100 flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Fee</span>
                    <span className="text-xl font-bold text-indigo-600">{formatFee(course.feeAmount)}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <footer className="bg-gray-900 text-gray-400 py-8 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src={logo} alt="Al Bayan Institue" className="w-8 h-8 object-contain" />
            <span className="text-sm font-semibold text-white">Al Bayan Institue</span>
          </div>
          <p className="text-xs">&copy; {bdYear()} Al Bayan Institue. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
