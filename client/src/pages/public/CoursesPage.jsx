import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ApplyModal from "../../components/ApplyModal";
import api from "../../services/api";
const logo = "/AlBayanLogo.png";
import { ArrowLeft, GraduationCap, Sparkles, Phone, ChevronRight } from "lucide-react";
import { bdYear } from "../../utils/bdTime";
import SEO from "../../components/SEO";
import { Lantern } from "../../components/Motifs";
import CourseCard from "../../components/CourseCard";
import { SITE_URL } from "../../seo/config";

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [params, setParams] = useSearchParams();
  const [applying, setApplying] = useState(null);

  useEffect(() => {
    api
      .get("/courses?withBatches=1")
      .then((res) => setCourses(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Links from the home page: /courses?apply=<courseId>
  const applyId = params.get("apply");
  const applyCourse = applying || (applyId ? courses.find((c) => c._id === applyId) || null : null);
  const closeApply = () => { setApplying(null); if (applyId) setParams({}, { replace: true }); };

  const shown = filter === "all" ? courses : courses.filter((c) => c.category === filter);
  const typesInUse = [...new Set(courses.map((c) => c.category).filter(Boolean))].map((c) => ({ value: c, label: c }));

  const jsonLd = courses.length
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Al Bayan Institute Courses",
        itemListElement: courses.map((course, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "Course",
            name: course.name,
            provider: { "@type": "Organization", name: "Al Bayan Institute", sameAs: SITE_URL },
          },
        })),
      }
    : undefined;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <SEO
        title="Online Courses"
        description="Arabic language and Islamic Shariah courses at Al Bayan Institute, an online institute: open batches, schedules, fees and online admission."
        keywords="Al Bayan Institute courses, online Arabic course, online Islamic course, Arabic course Sylhet, Islamic course Sylhet"
        url={`${SITE_URL}/courses`}
        jsonLd={jsonLd}
      />

      {/* Hero */}
      <section className="relative overflow-hidden bg-indigo-950 pb-28">
        <div className="pointer-events-none absolute -top-40 -left-32 w-[32rem] h-[32rem] rounded-full bg-indigo-600/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-56 -right-24 w-[34rem] h-[34rem] rounded-full bg-amber-500/20 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 geo-gold opacity-[0.07]" aria-hidden="true" />

        <header className="relative z-10 border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-3 min-w-0">
              <img src={logo} alt="Al Bayan Institute" className="w-9 h-9 object-contain flex-shrink-0 rounded-lg bg-white p-0.5" />
              <span className="text-base sm:text-lg font-bold text-white leading-tight">Al Bayan Institute</span>
            </Link>
            <Link
              to="/student-login"
              className="px-4 py-2 text-sm font-semibold text-amber-300 hover:bg-white/10 rounded-xl transition whitespace-nowrap"
            >
              Student Login
            </Link>
          </div>
        </header>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-8">
          <Lantern className="hidden lg:flex left-[15%]" cord="h-24" size="w-14" />
          <Lantern className="hidden lg:flex right-[15%]" cord="h-24" size="w-14" delay="-2.2s" />
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-100/70 hover:text-white transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>

          <div className="text-center mt-10">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 ring-1 ring-amber-300/30 text-amber-300 text-xs font-bold uppercase tracking-[0.2em]">
              <Sparkles className="w-3.5 h-3.5" /> Online Institute
            </span>
            <h1 className="mt-5 text-4xl sm:text-6xl font-extrabold text-white leading-tight">
              Our{" "}
              <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-amber-500 bg-clip-text text-transparent">
                Courses
              </span>
            </h1>
            <p className="text-indigo-100/70 mt-4 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
              See open batches, class times and fees, then apply online from anywhere. We will call you to confirm your seat.
            </p>

            {typesInUse.length > 1 && (
              <div className="mt-8 inline-flex flex-wrap justify-center gap-1.5 p-1.5 rounded-2xl bg-white/5 ring-1 ring-white/10 backdrop-blur">
                {[{ value: "all", label: "All Courses" }, ...typesInUse].map((t) => (
                  <button
                    key={t.value}
                    onClick={() => setFilter(t.value)}
                    className={`px-5 py-2 rounded-xl text-sm font-bold transition ${
                      filter === t.value
                        ? "bg-gradient-to-r from-amber-300 to-amber-400 text-indigo-950 shadow-lg shadow-amber-500/20"
                        : "text-indigo-100/80 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Course grid (overlaps the hero) */}
      <main className="relative -mt-16 max-w-7xl mx-auto w-full px-4 sm:px-6 pb-20 flex-1">
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-3xl bg-white ring-1 ring-black/5 shadow-xl overflow-hidden">
                <div className="aspect-[16/10] bg-gray-100 animate-pulse" />
                <div className="p-6 flex flex-col gap-4">
                  <div className="h-4 w-2/3 rounded bg-gray-100 animate-pulse" />
                  <div className="h-8 w-1/3 rounded bg-gray-100 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : shown.length === 0 ? (
          <div className="bg-white rounded-3xl ring-1 ring-black/5 shadow-xl p-16 text-center">
            <GraduationCap className="w-12 h-12 text-indigo-200 mx-auto" />
            <p className="text-lg font-bold text-gray-800 mt-4">No courses yet</p>
            <p className="text-sm text-gray-400 mt-1">Check back soon. New courses are on the way.</p>
          </div>
        ) : (
          <div className="reveal stagger is-visible grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {shown.map((course) => (
              <CourseCard key={course._id} course={course} onApply={setApplying} />
            ))}
          </div>
        )}

        {/* Call to action */}
        <div className="mt-20 relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-800 to-indigo-950 px-8 py-12 sm:px-14 flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl shadow-indigo-950/30">
          <div className="pointer-events-none absolute -right-20 -top-20 w-72 h-72 rounded-full bg-amber-400/20 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 geo-gold opacity-[0.07]" aria-hidden="true" />
          <div className="relative text-center md:text-left">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">Ready to enroll?</h2>
            <p className="text-indigo-100/80 mt-2 text-sm sm:text-base">
              Contact us for admission, class times or any question about a course.
            </p>
          </div>
          <div className="relative flex flex-col sm:flex-row gap-3">
            <a
              href="tel:+8801733235384"
              className="btn-shine inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-300 to-amber-400 text-indigo-950 text-sm font-extrabold shadow-xl shadow-amber-500/20 hover:from-amber-200 hover:to-amber-300 transition"
            >
              <Phone className="w-4 h-4" /> Call Now
            </a>
            <Link
              to="/#contact"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white/10 ring-1 ring-white/20 text-white text-sm font-bold hover:bg-white/20 transition"
            >
              Contact Details <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </main>

      {applyCourse && <ApplyModal course={applyCourse} courses={courses} onClose={closeApply} />}

      <footer className="relative bg-gray-950 text-gray-400 py-8 px-6">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500/60 to-transparent" />
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src={logo} alt="Al Bayan Institute" className="w-8 h-8 object-contain" />
            <span className="text-sm font-semibold text-white">Al Bayan Institute</span>
          </div>
          <p className="text-xs">&copy; {bdYear()} Al Bayan Institute. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
