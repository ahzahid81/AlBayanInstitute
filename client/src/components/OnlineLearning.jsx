import { Link } from "react-router-dom";
import { BookOpen, CalendarCheck, ChevronRight, ClipboardCheck, ClipboardList, GraduationCap, Globe, Lock, MapPin, MousePointerClick, Play, PlayCircle, Send, Smartphone, UserCheck, Wallet } from "lucide-react";
import { useSiteOnline, useSiteCopy } from "../lib/siteMode";
import { StarBadge } from "./Motifs";

const TABS = ["Home", "Videos", "Homework", "Class diary", "Attendance", "Results", "Fees"];

const TILES = [
  { icon: ClipboardList, title: "Homework", text: "Given lesson by lesson" },
  { icon: BookOpen, title: "Class diary", text: "What each class covered" },
  { icon: CalendarCheck, title: "Attendance", text: "Every class recorded" },
  { icon: Wallet, title: "Fees", text: "Pay and see receipts" },
];

// Drawing of the student portal in a browser window. It shows the portal's real
// tabs but no real student data, so screen readers get one short description.
export function PortalPreview({ className = "" }) {
  return (
    <div role="img" aria-label="Preview of the online student portal with lesson videos, homework, class diary, attendance and fees" className={`relative text-left ${className}`}>
      <div className="overflow-hidden rounded-2xl sm:rounded-3xl bg-white ring-1 ring-gray-200 shadow-2xl shadow-indigo-950/20">
        <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 border-b border-gray-200/80">
          <span className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-gray-300" />
          </span>
          <span className="flex-1 max-w-sm mx-auto flex items-center justify-center gap-1.5 rounded-lg bg-white ring-1 ring-gray-200 px-3 py-1 text-[11px] sm:text-xs font-medium text-gray-500 truncate">
            <Lock className="w-3 h-3 flex-shrink-0" /> Al Bayan Student Portal
          </span>
          <span className="w-10 hidden sm:block" />
        </div>

        <div className="flex gap-1.5 px-3 sm:px-5 py-3 border-b border-gray-100 overflow-hidden">
          {TABS.map((t) => (
            <span key={t} className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${t === "Videos" ? "bg-indigo-600 text-white" : "text-gray-500"}`}>{t}</span>
          ))}
        </div>

        <div className="grid md:grid-cols-[1.55fr_1fr] gap-4 sm:gap-5 p-3 sm:p-5">
          <div className="relative aspect-video rounded-xl sm:rounded-2xl overflow-hidden bg-gradient-to-br from-indigo-800 via-indigo-900 to-indigo-950 flex items-center justify-center">
            <span className="absolute inset-0 geo-gold opacity-[0.12]" />
            <span className="absolute top-4 left-4 sm:top-5 sm:left-5 text-white">
              <span className="block text-[11px] font-semibold text-amber-300 uppercase tracking-wider">Lesson video</span>
              <span className="block text-sm sm:text-lg font-bold">Arabic Language</span>
            </span>
            <span lang="ar" className="absolute right-5 top-4 sm:top-5 text-2xl sm:text-4xl text-amber-200/80" style={{ fontFamily: "var(--font-arabic)" }}>اقرأ</span>
            <span className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-amber-300 text-indigo-950 flex items-center justify-center shadow-xl shadow-black/30">
              <Play className="w-6 h-6 ml-1" fill="currentColor" />
            </span>
            <span className="absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5 h-1.5 rounded-full bg-white/20">
              <span className="block h-full w-2/5 rounded-full bg-amber-300" />
            </span>
          </div>

          <div className="hidden md:flex flex-col gap-2.5">
            {["Lesson 1", "Lesson 2", "Lesson 3"].map((l, i) => (
              <span key={l} className={`flex items-center gap-3 rounded-xl px-3.5 py-3 ring-1 ${i === 0 ? "bg-indigo-50 ring-indigo-200" : "bg-white ring-gray-200/80"}`}>
                <PlayCircle className={`w-5 h-5 ${i === 0 ? "text-indigo-600" : "text-gray-400"}`} />
                <span className="text-sm font-semibold text-gray-800">{l}</span>
              </span>
            ))}
            <span className="flex items-center gap-3 rounded-xl px-3.5 py-3 bg-amber-50 ring-1 ring-amber-200">
              <ClipboardCheck className="w-5 h-5 text-amber-600" />
              <span className="text-sm font-semibold text-gray-800">Lesson quiz</span>
            </span>
          </div>

          <div className="md:col-span-2 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
            {TILES.map(({ icon: Icon, title, text }) => (
              <span key={title} className="flex items-center gap-3 rounded-xl p-3 ring-1 ring-gray-200/80">
                <span className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0"><Icon className="w-4 h-4" /></span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-gray-900 leading-tight">{title}</span>
                  <span className="hidden sm:block text-xs text-gray-500 mt-0.5">{text}</span>
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  { icon: MousePointerClick, title: "Choose a course", text: "Compare courses, open batches, class times and fees on this website." },
  { icon: Send, title: "Apply online", text: "Fill in one short form. We call you to confirm your seat." },
  { icon: UserCheck, title: "Get your portal", text: "Sign in with your Student ID. Your course, batch and fees are inside." },
  { icon: GraduationCap, title: "Learn and progress", text: "" },
];

const STAGES = [
  { icon: MapPin, when: "Now", title: "Classes in person", text: "Lessons are held in Subidbazar, Sylhet. Admission and the student portal are already online.", box: "bg-white ring-gray-200/80", badge: "bg-indigo-50 text-indigo-700", mark: "bg-indigo-50 text-indigo-600" },
  { icon: Globe, when: "Soon", title: "Fully online institute", text: "Classes will move online too, so you can join from wherever you are.", box: "bg-amber-50 ring-amber-200", badge: "bg-amber-300 text-indigo-950", mark: "bg-white text-amber-700" },
];

export function HowItWorks() {
  const siteOnline = useSiteOnline();
  const copy = useSiteCopy();
  return (
    <>
      {!siteOnline && <div className="grid md:grid-cols-2 gap-5 max-w-4xl mx-auto mb-16">
        {STAGES.map(({ icon: Icon, when, title, text, box, badge, mark }) => (
          <div key={when} className={`flex items-start gap-4 rounded-2xl p-6 ring-1 shadow-sm ${box}`}>
            <span className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${mark}`}><Icon className="w-6 h-6" strokeWidth={1.8} /></span>
            <div>
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${badge}`}>{when}</span>
              <h3 className="mt-2 text-lg font-bold text-gray-900">{title}</h3>
              <p className="mt-1 text-sm text-gray-600 leading-relaxed">{text}</p>
            </div>
          </div>
        ))}
      </div>}
      <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
        {STEPS.map(({ icon, title, text }, i) => (
          <li key={title} className="group relative flex sm:flex-col items-start sm:items-center gap-4 sm:gap-0 sm:text-center">
            {i < STEPS.length - 1 && <span className="hidden lg:block absolute top-9 left-[calc(50%+3rem)] right-[calc(-50%+1rem)] border-t-2 border-dashed border-amber-400/60" aria-hidden="true" />}
            <StarBadge icon={icon} className="bg-gradient-to-br from-indigo-500 to-indigo-700" iconClass="text-white" />
            <div>
              <p className="sm:mt-5 text-xs font-bold text-amber-700 uppercase tracking-wider">Step {i + 1}</p>
              <h3 className="mt-1 text-lg font-bold text-gray-900">{title}</h3>
              <p className="mt-2 text-sm text-gray-500 leading-relaxed sm:max-w-[16rem]">{text || copy.lastStep}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 text-center">
        <Link to="/courses" className="btn-shine group inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-600/20 transition active:scale-[0.98]">
          Apply online <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
        <p className="inline-flex items-center gap-2 text-sm text-gray-600"><Smartphone className="w-4 h-4 text-indigo-600 flex-shrink-0" /> The portal works on your phone, tablet or computer</p>
      </div>
    </>
  );
}
