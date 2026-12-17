import { Link } from "react-router-dom";
import { Clock, ArrowUpRight, BadgeCheck } from "lucide-react";
import { courseTypeLabel, feeTypeLabel, formatFee, priceSuffix } from "../lib/courseOptions";

// Premium course card used on the home page and the /courses page.
export default function CourseCard({ course }) {
  const initial = course.instructor?.trim()?.charAt(0)?.toUpperCase() || "?";

  return (
    <article className="group relative flex flex-col rounded-3xl bg-white ring-1 ring-black/5 shadow-xl shadow-indigo-950/10 overflow-hidden transition-all duration-500 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-indigo-950/20">
      {/* Thumbnail */}
      <div className="relative aspect-[16/10] overflow-hidden bg-indigo-950">
        {course.thumbnail ? (
          <img
            src={course.thumbnail}
            alt={course.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-700 via-indigo-900 to-indigo-950">
            <span className="text-7xl font-black text-amber-300/80 drop-shadow-lg">
              {course.name?.charAt(0)?.toUpperCase() || "?"}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

        <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-300 to-amber-400 text-indigo-950 text-[11px] font-bold uppercase tracking-wider shadow-lg shadow-black/20">
          <BadgeCheck className="w-3.5 h-3.5" />
          {courseTypeLabel(course.courseType)}
        </span>

        {course.duration && (
          <span className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 backdrop-blur-md text-white text-xs font-semibold ring-1 ring-white/20">
            <Clock className="w-3.5 h-3.5" />
            {course.duration}
          </span>
        )}

        <h3 className="absolute bottom-4 left-5 right-5 text-xl font-bold text-white leading-snug line-clamp-2 drop-shadow">
          {course.name}
        </h3>
      </div>

      {/* Body */}
      <div className="flex flex-col flex-1 p-6 gap-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-800 ring-2 ring-amber-300/70 flex items-center justify-center text-white font-bold flex-shrink-0">
            {initial}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Instructor</p>
            <p className="text-sm font-semibold text-gray-800 truncate">{course.instructor}</p>
          </div>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 pt-5 border-t border-dashed border-gray-200">
          <div>
            <p className="text-[11px] font-semibold text-amber-600 uppercase tracking-wider">
              {feeTypeLabel(course.feeType)}
            </p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-gray-900">{formatFee(course.feeAmount)}</span>
              <span className="text-xs font-medium text-gray-400">{priceSuffix(course.courseType)}</span>
            </p>
          </div>
          <Link
            to="/#contact"
            onClick={() => {
              // Already on the home page: scroll straight to the contact section
              const el = document.getElementById("contact");
              if (el) el.scrollIntoView({ behavior: "smooth" });
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 group-hover:shadow-indigo-600/50"
          >
            Enroll
            <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
