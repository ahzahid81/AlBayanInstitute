import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
const logo = "/AlBayanLogo.png";
import { bdYear } from "../../utils/bdTime";
import SEO from "../../components/SEO";
import { useLandingData } from "../../services/resources";
import CourseCard from "../../components/CourseCard";
import BooksSection from "../../components/BooksSection";
import DailyReminder from "../../components/DailyReminder";
import { HowItWorks, PortalPreview } from "../../components/OnlineLearning";
import Ornament from "../../components/Ornament";
import { ArchCover, ArchOutline, ArchWindowDefs, Lantern, Rosette, StarBadge, StarDivider } from "../../components/Motifs";

import { fileUrl } from "../../components/ui";
import {
  Users,
  BookOpen,
  Phone,
  Mail,
  MapPin,
  ChevronRight,
  ChevronLeft,
  GraduationCap,
  Heart,
  ClipboardList,
  IdCard,
  CalendarCheck,
  Wallet,
  Sprout,
  PlayCircle,
  ClipboardCheck,
  QrCode,
  Globe,
  Star,
  Sparkles,
} from "lucide-react";


export default function LandingPage() {
  const { counts: countsQuery, events, gallery, courses } = useLandingData();
  const courseList = courses.data || [];

  // Links like "/#contact" from other pages: scroll to the section once it renders
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const timer = setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    }, 300);
    return () => clearTimeout(timer);
  }, []);
  const countData = countsQuery.data;
  const eventList = events.data || [];
  const galleryList = gallery.data || [];
  const scrolled = useScrolled(12);
  const active = useActiveSection();


  return (
    <div className="min-h-screen bg-white">
      <SEO
        title="Al Bayan Institute — Online Institute for Arabic and Islamic Shariah"
        description="Al Bayan Institute is an online institute for the Arabic language and Islamic Shariah: courses for children and adults, online admission, lesson videos and a student portal. Based in Sylhet, Bangladesh."
        keywords="Al Bayan Institute, online Arabic course, online Islamic institute, learn Arabic online Bangladesh, Arabic course Sylhet, Islamic Shariah course, Arabic language course Bangladesh, Qayedatul Bayan, Tajweedul Bayan"
        image="/AlBayanLogo.png"
        imageAlt="Al Bayan Institute logo"
      />

      {/* Header */}
      <header className={`fixed top-0 left-0 right-0 z-50 backdrop-blur-xl border-b transition-all duration-300 ${scrolled ? "bg-white/90 border-gray-200/80 shadow-[0_6px_24px_-12px_rgb(28_26_24/0.18)]" : "bg-white/70 border-transparent"}`}>
        <div className={`max-w-7xl mx-auto px-4 max-[359px]:px-3 sm:px-6 flex items-center justify-between gap-3 max-[359px]:gap-2 transition-all duration-300 ${scrolled ? "py-2.5" : "py-4"}`}>
          <Link to="/" className="flex items-center gap-2 sm:gap-3 min-w-0">
            <img src={logo} alt="Al Bayan Institute" className="w-9 h-9 max-[359px]:w-8 sm:w-10 sm:h-10 object-contain flex-shrink-0 drop-shadow-sm" />
            <div className="min-w-0">
              <h1 className="text-[15px] sm:text-xl font-bold tracking-tight text-gray-900 leading-tight max-[359px]:text-[13px] sm:truncate">Al Bayan Institute</h1>
              <p className="hidden sm:block text-[11px] font-semibold text-indigo-600 leading-tight">Online Institute</p>
            </div>
          </Link>
          <nav className="hidden xl:flex items-center gap-1">
            {NAV_LINKS.map((l) => (
              <a key={l.name} href={l.href} className={`relative whitespace-nowrap px-2.5 2xl:px-3 py-2 text-sm font-medium hover:text-indigo-700 rounded-xl transition after:absolute after:left-3 after:right-3 after:bottom-1 after:h-0.5 after:rounded-full after:bg-gradient-to-r after:from-indigo-500 after:to-amber-400 after:origin-left after:transition-transform after:duration-300 hover:after:scale-x-100 ${active === l.href ? "text-indigo-700 after:scale-x-100" : "text-gray-600 after:scale-x-0"}`}>
                {l.name}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              to="/student-login"
              className="px-2 max-[359px]:px-1.5 sm:px-4 py-2 text-[13px] sm:text-sm font-semibold text-indigo-600 hover:bg-indigo-50 rounded-xl transition whitespace-nowrap"
            >
              Student Login
            </Link>
            <Link
              to="/login"
              className="px-3 max-[359px]:px-2 sm:px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-[13px] sm:text-sm font-semibold hover:bg-indigo-700 transition shadow-md shadow-indigo-600/20 whitespace-nowrap"
            >
              Staff Login
            </Link>
          </div>
        </div>
        {/* Section links on phones and tablets: same links as the desktop menu, in a scrollable strip */}
        <nav className="xl:hidden border-t border-gray-100/80 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex items-center gap-1 px-3 py-1.5 w-max md:mx-auto">
            {NAV_LINKS.map((l) => (
              <a key={l.name} href={l.href} className={`px-3 py-1.5 text-[13px] font-medium rounded-full hover:text-indigo-700 hover:bg-indigo-50 transition whitespace-nowrap ${active === l.href ? "text-indigo-700 bg-indigo-50" : "text-gray-600"}`}>
                {l.name}
              </a>
            ))}
          </div>
        </nav>
        <span className="scroll-line" aria-hidden="true" />
      </header>

      {/* Motto */}
      <section className="relative pt-40 xl:pt-36 pb-16 px-6 overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[34rem] bg-gradient-to-b from-indigo-50/80 via-white to-white" />
        <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[44rem] h-[28rem] rounded-full bg-indigo-200/30 blur-3xl" />
        <div className="pointer-events-none absolute top-24 -right-24 w-80 h-80 rounded-full bg-amber-200/30 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[30rem] opacity-[0.35] [mask-image:linear-gradient(to_bottom,black,transparent)]"
          style={{ backgroundImage: "radial-gradient(circle at 1px 1px, rgb(184 32 37 / 0.18) 1px, transparent 0)", backgroundSize: "26px 26px" }}
        />
        <Rosette className="spin-slow pointer-events-none absolute -left-44 xl:-left-28 top-44 xl:top-28 w-60 h-60 md:w-72 md:h-72 xl:w-[26rem] xl:h-[26rem] text-indigo-300/25 md:text-indigo-300/40" />
        <Rosette className="spin-slow pointer-events-none absolute -right-44 xl:-right-28 top-44 xl:top-28 w-60 h-60 md:w-72 md:h-72 xl:w-[26rem] xl:h-[26rem] text-amber-400/25 md:text-amber-400/35" />
        <Lantern className="left-3 sm:left-8 xl:left-[13%]" cord="h-28" size="w-9 sm:w-11 xl:w-16" />
        <Lantern className="right-3 sm:right-8 xl:right-[13%]" cord="h-28" size="w-9 sm:w-11 xl:w-16" delay="-2.2s" />
        <Lantern className="hidden xl:flex left-[5%]" cord="h-56" size="w-11" delay="-1.2s" />
        <Lantern className="hidden xl:flex right-[5%]" cord="h-56" size="w-11" delay="-3.4s" />
        <div className="relative max-w-4xl mx-auto text-center animate-hero">
          <p className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white ring-1 ring-indigo-100 shadow-sm text-xs font-semibold text-indigo-700 uppercase tracking-wider">
            <span className="relative flex w-1.5 h-1.5">
              <span className="absolute inset-0 rounded-full bg-indigo-400 animate-ping opacity-60" />
              <span className="relative w-1.5 h-1.5 rounded-full bg-indigo-500" />
            </span>
            Online Institute
            <Ornament className="w-3.5 h-3.5 text-amber-500" />
          </p>
          <h2 className="mt-6 text-4xl sm:text-6xl font-extrabold tracking-tight text-gray-900 leading-[1.08]">
            Learn <span className="relative whitespace-nowrap text-indigo-600">Arabic Language<svg aria-hidden="true" viewBox="0 0 300 12" preserveAspectRatio="none" className="absolute left-0 -bottom-1.5 w-full h-2.5 text-amber-300/90"><path d="M2 9c60-6 160-8 296-3" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /></svg></span> and Islamic Shariah online
          </h2>
          <p className="mt-5 text-base sm:text-lg text-gray-500 max-w-2xl mx-auto leading-relaxed">Study in small batches from wherever you are. Apply online, follow your lessons in your own student portal, and keep every result in one place.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link to="/courses" className="btn-shine group inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 shadow-lg shadow-indigo-600/25 hover:shadow-xl hover:shadow-indigo-600/30 transition active:scale-[0.98]">Courses and admission <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" /></Link>
            <Link to="/order" className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white ring-1 ring-gray-200 shadow-sm text-gray-800 font-semibold hover:ring-indigo-200 hover:text-indigo-700 hover:bg-indigo-50/50 transition active:scale-[0.98]"><BookOpen className="w-4 h-4" /> Order books</Link>
          </div>
        </div>
        <PortalPreview className="max-w-5xl mx-auto mt-14 animate-hero" />
      </section>

      {/* About */}
      <section id="about" className="pt-14 pb-20 px-6 scroll-mt-20">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-16 items-center">
          <div>
            <Eyebrow>About Us</Eyebrow>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mt-3">Arabic and Shariah, taught with care</h2>
            <StarDivider align="left" className="mt-4" />
            <p className="text-gray-600 mt-6 leading-relaxed">
              Al Bayan Institute is an online-based institute that teaches the Arabic language and Islamic Shariah through structured courses. Each
              course runs in batches with a fixed schedule, so children and adults can learn step by step from
              home with a teacher who follows their progress.
            </p>
            <div className="grid grid-cols-2 gap-4 mt-8">
              {[
                { icon: BookOpen, text: "Own book series" },
                { icon: Users, text: "Small batches" },
                { icon: GraduationCap, text: "Experienced teachers" },
                { icon: Heart, text: "Learning with adab" },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="group flex items-center gap-3 rounded-2xl p-3 bg-white ring-1 ring-gray-200/70 shadow-sm shadow-gray-900/[0.03] hover:ring-indigo-200 hover:shadow-md hover:-translate-y-0.5 transition duration-300">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 ring-1 ring-indigo-100 flex items-center justify-center flex-shrink-0 transition duration-300 group-hover:bg-indigo-600 group-hover:ring-indigo-600">
                    <Icon className="w-5 h-5 text-indigo-600 transition-colors duration-300 group-hover:text-white" strokeWidth={1.8} />
                  </div>
                  <span className="text-sm font-semibold text-gray-700">{text}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="relative overflow-hidden bg-gradient-to-br from-indigo-900 via-indigo-900 to-purple-950 rounded-3xl p-10 sm:p-12 text-white shadow-2xl shadow-indigo-900/30 ring-1 ring-white/10">
            <span className="pointer-events-none absolute inset-3 rounded-[1.1rem] border border-amber-300/25" aria-hidden="true" />
            <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-indigo-500/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-28 -left-20 w-64 h-64 rounded-full bg-amber-400/10 blur-3xl" />
            <div className="pointer-events-none absolute inset-0 geo-gold opacity-[0.07]" aria-hidden="true" />
            <Rosette className="pointer-events-none absolute -right-28 -bottom-28 w-56 h-56 sm:-right-36 sm:-bottom-36 sm:w-80 sm:h-80 text-amber-300/30" />
            <p className="relative text-6xl font-black text-amber-300/80 leading-none">&ldquo;</p>
            <p className="relative text-2xl md:text-4xl font-bold leading-snug tracking-tight mt-2" style={{ fontFamily: "var(--font-display)" }}>
              Understand the Quran in its own language.
            </p>
            <p className="relative text-indigo-200/80 mt-6 text-sm leading-relaxed">
              Today <span className="font-bold text-white">{countData?.students ?? "—"}</span> students learn with{" "}
              <span className="font-bold text-white">{countData?.teachers ?? "—"}</span> teachers in{" "}
              <span className="font-bold text-white">{countData?.batches ?? "—"}</span> batches across{" "}
              <span className="font-bold text-white">{countData?.courses ?? "—"}</span> courses.
            </p>
            <p className="relative mt-6 pt-6 border-t border-white/10 text-indigo-300/70 text-sm">&mdash; Al Bayan Institute</p>
          </div>
        </div>
      </section>

      {/* How online learning works */}
      <section id="online" className="py-20 px-6 bg-gray-50 scroll-mt-20">
        <div className="max-w-7xl mx-auto">
          <SectionHeading eyebrow="Online learning" title="From application to results, all online" text="Four steps take you from choosing a course to following your progress." />
          <HowItWorks />
        </div>
      </section>

      {/* Programs */}
      <section id="programs" className="py-20 px-6 scroll-mt-20">
        <div className="max-w-7xl mx-auto">
          <SectionHeading eyebrow="What we teach" title="Three paths of learning" />
          <Reveal className="stagger grid md:grid-cols-3 gap-8">
            {[
              { title: "Arabic Language", tagline: "Read, understand and speak.", desc: "Grammar, vocabulary and reading, from the first letters to classical texts.", icon: BookOpen, color: "from-indigo-500 to-indigo-700" },
              { title: "Islamic Shariah", tagline: "Knowledge that guides daily life.", desc: "Aqidah, fiqh, hadith and seerah taught from the sources, step by step.", icon: Star, color: "from-amber-400 to-amber-600" },
              { title: "Kids Arabic", tagline: "A strong start with Qayedatul Bayan.", desc: "Our own Kids series and Tajweedul Bayan for correct Quran reading.", icon: Sprout, color: "from-purple-500 to-purple-800" },
            ].map(({ title, tagline, desc, icon: Icon, color }, i) => (
              <div key={title} className="card-glow group relative overflow-hidden bg-white rounded-2xl p-8 border border-gray-200/70 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-indigo-100 transition duration-300">
                <Rosette className="pointer-events-none absolute -right-20 -bottom-20 w-40 h-40 text-amber-400/40 transition duration-700 group-hover:text-amber-500/70 group-hover:rotate-45" />
                <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${color} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
                <span className="absolute top-6 right-7 text-5xl font-black text-gray-100 select-none transition-colors group-hover:text-indigo-50" aria-hidden="true">0{i + 1}</span>
                <StarBadge icon={Icon} className={`bg-gradient-to-br ${color}`} iconClass="text-white" />
                <h3 className="mt-5 text-xl font-bold text-gray-900">{title}</h3>
                <p className="text-indigo-600 font-semibold text-sm mt-2">{tagline}</p>
                <p className="text-gray-500 mt-3 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Courses */}
      {(courses.loading || courseList.length > 0) && (
        <section id="courses" className="relative pt-32 pb-24 px-6 scroll-mt-20 overflow-hidden bg-indigo-950">
          {/* Background glow */}
          <div className="pointer-events-none absolute -top-40 -left-32 w-[32rem] h-[32rem] rounded-full bg-indigo-600/40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-48 -right-32 w-[36rem] h-[36rem] rounded-full bg-amber-500/20 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 geo-gold opacity-[0.07]" aria-hidden="true" />
          <div className="arch-edge text-white" aria-hidden="true" />

          <div className="relative max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 ring-1 ring-amber-300/30 text-amber-300 text-xs font-bold uppercase tracking-[0.2em]">
                <Sparkles className="w-3.5 h-3.5" /> Our Courses
              </span>
              <h2 className="mt-5 text-3xl sm:text-5xl font-extrabold text-white leading-tight">
                Learn from{" "}
                <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-amber-500 bg-clip-text text-transparent">
                  dedicated teachers
                </span>
              </h2>
              <p className="text-indigo-100/70 mt-4 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
                Carefully designed courses in Arabic and Islamic studies — pick the one that fits you and start your journey today.
              </p>
            </div>

            <Reveal key={courses.loading ? "loading" : "ready"} className="stagger grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {courses.loading
                ? Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="rounded-3xl bg-white/5 ring-1 ring-white/10 overflow-hidden">
                      <div className="aspect-[16/10] bg-white/10 animate-pulse" />
                      <div className="p-6 flex flex-col gap-4">
                        <div className="h-4 w-2/3 rounded bg-white/10 animate-pulse" />
                        <div className="h-8 w-1/3 rounded bg-white/10 animate-pulse" />
                      </div>
                    </div>
                  ))
                : courseList.map((course) => <CourseCard key={course._id} course={course} />)}
            </Reveal>

            {!courses.loading && (
              <div className="text-center mt-14">
                <Link
                  to="/courses"
                  className="btn-shine group inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-300 to-amber-400 text-indigo-950 text-sm font-extrabold shadow-xl shadow-amber-500/20 hover:from-amber-200 hover:to-amber-300 transition"
                >
                  Explore All Courses <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            )}
          </div>
        </section>
      )}

      <BooksSection />

      {/* Events */}
      {(events.loading || eventList.length > 0) && (
        <section id="events" className="py-20 px-6 bg-gray-50 scroll-mt-20">
          <div className="max-w-7xl mx-auto">
            <SectionHeading eyebrow="What's Happening" title="Events & Activities" text="The moments that make our year memorable, shared with students wherever they are." />

            <Reveal key={events.loading ? "loading" : "ready"} className="stagger grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {events.loading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                      <div className="aspect-video bg-gray-100 animate-pulse" />
                      <div className="p-5 flex flex-col gap-3">
                        <div className="h-4 w-3/4 rounded bg-gray-100 animate-pulse" />
                        <div className="h-3 w-full rounded bg-gray-100 animate-pulse" />
                        <div className="h-3 w-2/3 rounded bg-gray-100 animate-pulse" />
                      </div>
                    </div>
                  ))
                : eventList.map((event) => (
                <Link
                  key={event._id}
                  to={`/events/${event._id}`}
                  className="card-glow group bg-white rounded-2xl border border-gray-200/70 shadow-sm overflow-hidden hover:shadow-xl hover:-translate-y-1 transition duration-300 flex flex-col"
                >
                  <div className="relative aspect-video bg-gray-100 overflow-hidden">
                    {event.thumbnail ? (
                      <img
                        src={fileUrl(event.thumbnail)}
                        alt={event.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <ArchCover letter={event.title?.charAt(0)?.toUpperCase() || "?"} className="bg-gradient-to-br from-indigo-700 via-indigo-800 to-purple-950" />
                    )}
                  </div>
                  <div className="p-5 flex flex-col gap-3 flex-1">
                    <h3 className="font-bold text-gray-900 leading-snug group-hover:text-indigo-600 transition line-clamp-2">
                      {event.title}
                    </h3>
                    <p className="text-sm text-gray-500 leading-relaxed line-clamp-3 flex-1">
                      {event.description || "Click to read more about this event."}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 mt-1">
                      See More
                      <ChevronRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              ))}
            </Reveal>

            {!events.loading && (
              <div className="text-center mt-10">
                <Link
                  to="/events"
                  className="btn-shine inline-flex items-center gap-2 px-8 py-3.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition shadow-lg shadow-indigo-600/20 active:scale-[0.98] group"
                >
                  See All Events <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            )}
          </div>
        </section>
      )}

      <DailyReminder />

      {/* Gallery */}
      {(gallery.loading || galleryList.length > 0) && (
        <section id="gallery" className="py-20 px-6 scroll-mt-20">
          <div className="max-w-7xl mx-auto">
            <SectionHeading eyebrow="Photo Gallery" title="Our Days, in Pictures" text="Assemblies, celebrations and everyday moments — a window into Al Bayan Institute life." />

            {gallery.loading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className={`bg-gray-100 animate-pulse rounded-2xl ${i % 3 === 0 ? "aspect-[3/4]" : "aspect-square"}`}
                  />
                ))}
              </div>
            ) : (
              <GalleryCarousel photos={galleryList} />
            )}

            {!gallery.loading && (
              <div className="text-center mt-10">
                <Link
                  to="/gallery"
                  className="btn-shine inline-flex items-center gap-2 px-8 py-3.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition shadow-lg shadow-indigo-600/20 active:scale-[0.98] group"
                >
                  See All Photos <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Features */}
      <section id="experience" className="py-20 px-6 bg-gray-50 scroll-mt-20">
        <div className="max-w-7xl mx-auto">
          <SectionHeading eyebrow="Your online campus" title="Your learning, always in view" text="Every student gets a personal online portal for lessons, homework, attendance, results and fees." />

          <Reveal className="stagger grid md:grid-cols-3 gap-8">
            {[
              { icon: PlayCircle, title: "Lesson Videos", tagline: "Watch again whenever you need.", desc: "Recorded lessons for your course, open to approved students after sign-in." },
              { icon: ClipboardCheck, title: "Lesson Quizzes", tagline: "Check what you have understood.", desc: "Short quizzes for course lessons, taken online with the result saved in your portal." },
              { icon: CalendarCheck, title: "Attendance", tagline: "Every day counts — and every day is recorded.", desc: "Attendance for every class of your batch, visible in your portal." },
              { icon: GraduationCap, title: "Results", tagline: "Fair grades. Honest words.", desc: "Course exams with a printed report card for every batch." },
              { icon: Wallet, title: "Fees", tagline: "Pay from your phone.", desc: "See your fees, pay by bKash and find a receipt for every approved payment." },
              { icon: ClipboardList, title: "Homework", tagline: "Practice continues at home.", desc: "Homework for each lesson, shared in your portal." },
              { icon: BookOpen, title: "Daily Report", tagline: "Every lesson, captured the same day.", desc: "What was taught in every class, posted by the teacher the same day." },
              { icon: IdCard, title: "Admit Card", tagline: "Ready, even on exam morning.", desc: "Admit cards prepared per batch before each exam." },
              { icon: QrCode, title: "Certificates", tagline: "Proof anyone can check online.", desc: "Course certificates carry a QR code that opens the certificate on this website." },
            ].map(({ icon: Icon, title, tagline, desc }) => (
              <div key={title} className="card-glow group relative overflow-hidden bg-white rounded-2xl p-8 border border-gray-200/70 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-indigo-100 transition duration-300">
                <Rosette className="pointer-events-none absolute -right-20 -bottom-20 w-40 h-40 text-amber-400/40 transition duration-700 group-hover:text-amber-500/70 group-hover:rotate-45" />
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-indigo-400 to-amber-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <StarBadge icon={Icon} className="bg-gradient-to-br from-indigo-100 to-amber-100 group-hover:from-indigo-500 group-hover:to-indigo-700" iconClass="text-indigo-600 group-hover:text-white" />
                <h3 className="mt-5 text-xl font-bold text-gray-900">{title}</h3>
                <p className="text-indigo-600 font-semibold text-sm mt-2">{tagline}</p>
                <p className="text-gray-500 mt-3 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="relative py-20 px-6 scroll-mt-20 overflow-hidden">
        <div className="pointer-events-none absolute -bottom-40 left-1/2 -translate-x-1/2 w-[48rem] h-80 rounded-full bg-indigo-100/50 blur-3xl" />
        <div className="relative max-w-7xl mx-auto">
          <SectionHeading eyebrow="Contact" title="Get in Touch" text="We would love to hear from you — for admission or any question, wherever you live." />
          <Reveal className="stagger grid md:grid-cols-3 gap-8">
            {[
              { icon: Phone, label: "Phone", value: "+880 1733-235384", href: "tel:+8801733235384", color: "text-emerald-600 bg-emerald-50" },
              { icon: Mail, label: "Email", value: "sayeedmd1980@gmail.com", href: "mailto:sayeedmd1980@gmail.com", color: "text-indigo-600 bg-indigo-50" },
              { icon: MapPin, label: "Office", value: "Subidbazar, Sylhet", color: "text-amber-600 bg-amber-50" },
            ].map(({ icon: Icon, label, value, href, color }) => (
              <div key={label} className="card-glow group relative flex items-start gap-4 p-6 bg-white rounded-2xl border border-gray-200/70 shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-indigo-100 transition duration-300">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-110 ${color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{label}</p>
                  <p className="text-gray-800 font-semibold mt-1 break-words">{href ? <a href={href} className="after:absolute after:inset-0">{value}</a> : value}</p>
                </div>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative overflow-hidden bg-gradient-to-b from-gray-950 to-[#1a0a0b] text-gray-400">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500/60 to-transparent" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.05] geo-gold" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-40 -right-24 w-[30rem] h-[30rem] rounded-full bg-indigo-700/15 blur-3xl" aria-hidden="true" />
        <div className="relative max-w-7xl mx-auto px-6 py-14 grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3">
              <img src={logo} alt="Al Bayan Institute" className="w-10 h-10 object-contain" />
              <div>
                <p className="text-base font-bold text-white leading-tight">Al Bayan Institute</p>
                <p className="text-xs text-indigo-400 mt-0.5">Online Institute</p>
              </div>
            </div>
            <p className="mt-5 text-sm leading-relaxed">
              Learn the Arabic language and Islamic Shariah online in structured courses, for children and adults.
            </p>
            <div className="mt-6 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-500/10 text-indigo-400 text-xs font-semibold">
                <Globe className="w-3.5 h-3.5" /> Learn from anywhere
              </span>
            </div>
          </div>

          {/* Explore */}
          <div>
            <h3 className="text-white text-sm font-bold uppercase tracking-wider">Explore</h3>
            <ul className="mt-5 space-y-3 text-sm">
              {[
                { name: "About Us", href: "#about" },
                { name: "Online Learning", href: "#online" },
                { name: "Courses", href: "/courses" },
                { name: "Order Books", href: "/order" },
                { name: "Track Order", href: "/track-order" },
                { name: "Gallery", href: "#gallery" },
                { name: "Contact Us", href: "#contact" },
              ].map((l) => (
                <li key={l.name}>
                  <a href={l.href} className="group hover:text-white transition inline-flex items-center gap-2">
                    <ChevronRight className="w-3.5 h-3.5 text-indigo-500 transition-transform group-hover:translate-x-0.5" /> {l.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Programs */}
          <div>
            <h3 className="text-white text-sm font-bold uppercase tracking-wider">Programs</h3>
            <ul className="mt-5 space-y-3 text-sm">
              <li className="hover:text-indigo-400 transition cursor-default">Arabic Language</li>
              <li className="hover:text-indigo-400 transition cursor-default">Islamic Shariah</li>
              <li className="hover:text-indigo-400 transition cursor-default">Kids Arabic</li>
              <li className="hover:text-indigo-400 transition cursor-default">Qayedatul Bayan series</li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white text-sm font-bold uppercase tracking-wider">Contact</h3>
            <ul className="mt-5 space-y-3 text-sm">
              <li className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-indigo-500 flex-shrink-0 mt-0.5" /> <a href="tel:+8801733235384" className="hover:text-white transition">+880 1733-235384</a>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-indigo-500 flex-shrink-0 mt-0.5" /> <a href="mailto:sayeedmd1980@gmail.com" className="hover:text-white transition">sayeedmd1980@gmail.com</a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-indigo-500 flex-shrink-0 mt-0.5" /> Subidbazar, Sylhet
              </li>
            </ul>
            <Link
              to="/student-login"
              className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition"
            >
              Student Login <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="relative border-t border-white/5">
          <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs">&copy; {bdYear()} Al Bayan Institute. All rights reserved.</p>
            <p className="text-xs text-gray-500">
              "Learn Arabic and Islamic Shariah online"
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

const getVisibleCount = () => {
  if (typeof window === "undefined") return 4;
  const w = window.innerWidth;
  if (w < 640) return 2;
  if (w < 900) return 3;
  if (w < 1280) return 4;
  return 5;
};

// ============ PHOTOS (sliding carousel, no text) ============

function GalleryCarousel({ photos }) {
  const [visible, setVisible] = useState(getVisibleCount());
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const onResize = () => setVisible(getVisibleCount());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const maxIndex = Math.max(0, photos.length - visible);
  const effIndex = Math.min(index, maxIndex);

  useEffect(() => {
    if (paused || photos.length === 0) return;
    const t = setInterval(() => {
      setIndex((i) => (i >= maxIndex ? 0 : i + 1));
    }, 3200);
    return () => clearInterval(t);
  }, [paused, maxIndex, photos.length]);

  if (photos.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center">
        <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto" />
        <p className="text-sm text-gray-400 mt-4">Loading photos...</p>
      </div>
    );
  }

  return (
    <div className="relative" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <ArchWindowDefs />
      <div className="overflow-hidden py-1">
        <div
          className={`flex transition-transform duration-700 ease-out ${maxIndex === 0 ? "justify-center" : ""}`}
          style={{ transform: `translateX(-${effIndex * (100 / visible)}%)` }}
        >
          {photos.map((p) => (
            <div key={p._id} className="flex-shrink-0 px-3" style={{ width: `${100 / visible}%` }}>
              <div className="group relative aspect-square p-1.5 drop-shadow-sm hover:drop-shadow-lg transition duration-300">
                <ArchOutline className="absolute inset-0 w-full h-full overflow-visible text-amber-400/80 transition-colors duration-300 group-hover:text-indigo-500" />
                <div className="arch-window w-full h-full bg-gray-100">
                  <img src={fileUrl(p.photo)} alt={p.altText || "Al Bayan Institute photo"} loading="lazy" decoding="async" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {maxIndex > 0 && (
        <>
          <button
            onClick={() => setIndex((i) => (i <= 0 ? maxIndex : i - 1))}
            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1 md:-translate-x-6 w-11 h-11 rounded-full bg-white shadow-lg ring-1 ring-gray-200/70 flex items-center justify-center text-gray-700 hover:bg-indigo-600 hover:text-white transition-all z-10"
            aria-label="Previous"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => setIndex((i) => (i >= maxIndex ? 0 : i + 1))}
            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1 md:translate-x-6 w-11 h-11 rounded-full bg-white shadow-lg ring-1 ring-gray-200/70 flex items-center justify-center text-gray-700 hover:bg-indigo-600 hover:text-white transition-all z-10"
            aria-label="Next"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}
    </div>
  );
}


const NAV_LINKS = [
  { name: "About", href: "#about" },
  { name: "How it works", href: "#online" },
  { name: "What we teach", href: "#programs" },
  { name: "Courses", href: "#courses" },
  { name: "Books", href: "#books" },
  { name: "Daily Wisdom", href: "#daily" },
  { name: "Gallery", href: "#gallery" },
  { name: "Contact", href: "#contact" },
];

// True once the page has scrolled past `offset` pixels (for the header shadow).
function useScrolled(offset = 12) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > offset);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [offset]);
  return scrolled;
}

// "#id" of the menu section now in the middle of the screen, to highlight its link.
function useActiveSection() {
  const [active, setActive] = useState("");
  useEffect(() => {
    const onScroll = () => {
      const middle = window.innerHeight * 0.45;
      const hit = NAV_LINKS.find(({ href }) => {
        const box = document.getElementById(href.slice(1))?.getBoundingClientRect();
        return box && box.top <= middle && box.bottom > middle;
      });
      setActive(hit?.href || "");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return active;
}

// Fades its children up the first time they scroll into view.
function Reveal({ children, className = "" }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(() => typeof window === "undefined" || !("IntersectionObserver" in window));
  useEffect(() => {
    if (shown || !ref.current) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -60px 0px", threshold: 0.08 }
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [shown]);
  return (
    <div ref={ref} className={`reveal ${shown ? "is-visible" : ""} ${className}`}>
      {children}
    </div>
  );
}

function Eyebrow({ children, className = "" }) {
  return (
    <p className={`inline-flex items-center gap-2 text-xs font-bold text-indigo-600 uppercase tracking-[0.16em] ${className}`}>
      <span className="w-6 h-px bg-gradient-to-r from-transparent to-indigo-300" aria-hidden="true" />
      {children}
    </p>
  );
}

function SectionHeading({ eyebrow, title, text }) {
  return (
    <Reveal className="text-center mb-14">
      <Eyebrow className="justify-center">
        {eyebrow}
        <span className="w-6 h-px bg-gradient-to-l from-transparent to-indigo-300" aria-hidden="true" />
      </Eyebrow>
      <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mt-3">{title}</h2>
      <StarDivider className="mt-4" />
      {text && <p className="text-gray-500 mt-4 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">{text}</p>}
    </Reveal>
  );
}
