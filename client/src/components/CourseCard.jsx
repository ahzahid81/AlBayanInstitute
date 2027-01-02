import { Link } from "react-router-dom";
import { Clock, ArrowUpRight, BadgeCheck, CalendarDays, Users, PlayCircle, Globe, MapPin } from "lucide-react";
import { courseTypeLabel, formatFee, priceSuffix } from "../lib/courseOptions";
import { fileUrl, scheduleText } from "./ui";
import { useSiteOnline } from "../lib/siteMode";
import { ArchCover } from "./Motifs";

// Course card used on the home page and the /courses page.
// `onApply` (courses page) opens the enrollment form; otherwise the button links there.
export default function CourseCard({ course, onApply }) {
  const initial = course.instructor?.trim()?.charAt(0)?.toUpperCase() || "?";
  const batches = course.batches || [];
  const next = batches[0];
  // A fully online site shows every course as online; otherwise use the Mode of the open batches.
  const siteOnline = useSiteOnline();
  const has = (mode) => batches.some((b) => b.mode === mode);
  const online = siteOnline || has("Online") || has("Hybrid");
  const inPerson = !siteOnline && (has("Offline") || has("Hybrid"));
  const mode = online && inPerson ? "Online + in person" : online ? "Online" : inPerson ? "In person" : "";
  const ModeIcon = online ? Globe : MapPin;

  return (
    <article className="card-glow group relative flex flex-col rounded-3xl bg-white ring-1 ring-black/5 shadow-xl shadow-indigo-950/10 overflow-hidden transition-all duration-500 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-indigo-950/20">
      {/* With a thumbnail the box takes the image's own shape, so the whole banner shows uncropped. */}
      <div className={`relative overflow-hidden ${course.thumbnail ? "bg-white" : "aspect-[16/10] bg-indigo-950"}`}>
        {course.thumbnail ? (
          <img src={fileUrl(course.thumbnail)} alt={course.name} loading="lazy" decoding="async" className="block w-full h-auto transition-transform duration-700 group-hover:scale-[1.03]" />
        ) : (
          <ArchCover letter={course.name?.charAt(0)?.toUpperCase() || "?"} className="bg-gradient-to-br from-indigo-700 via-indigo-900 to-indigo-950" />
        )}
      </div>

      <div className="flex flex-col flex-1 p-6 gap-4">
        <div>
          {/* Tags sit here, not on the picture, so nothing covers the thumbnail. */}
          <div className="flex flex-wrap items-center gap-1.5 mb-3">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-300 to-amber-400 text-indigo-950 text-[10px] font-bold uppercase tracking-wide">
              <BadgeCheck className="w-3.5 h-3.5" />
              {course.category || courseTypeLabel(course.courseType)}
            </span>
            {mode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-semibold">
                <ModeIcon className="w-3.5 h-3.5" />
                {mode}
              </span>
            )}
            {course.duration && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 text-[11px] font-semibold">
                <Clock className="w-3.5 h-3.5" />
                {course.duration}
              </span>
            )}
          </div>
          <h3 className="text-xl font-bold text-gray-900 leading-snug line-clamp-2">{course.name}</h3>
          {course.nameBn && <p className="text-sm text-gray-500">{course.nameBn}</p>}
        </div>

        {course.instructor && (
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-800 ring-2 ring-amber-300/70 flex items-center justify-center text-white font-bold flex-shrink-0">{initial}</div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Instructor</p>
              <p className="text-sm font-semibold text-gray-800 truncate">{course.instructor}</p>
            </div>
          </div>
        )}

        {course.description && <p className="text-sm text-gray-500 line-clamp-3">{course.description}</p>}

        {next ? (
          <div className="rounded-2xl bg-emerald-50 ring-1 ring-emerald-100 px-4 py-3 text-sm">
            <p className="font-bold text-emerald-800 flex items-center gap-2"><Users className="w-4 h-4" />Admission open · {batches.length} batch{batches.length > 1 ? "es" : ""}</p>
            <p className="text-emerald-700 mt-0.5 flex items-center gap-2"><CalendarDays className="w-4 h-4" />{next.name}{next.startDate ? ` · starts ${new Date(next.startDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}</p>
            {scheduleText(next) && <p className="text-emerald-700/80 text-xs mt-0.5">{scheduleText(next)}</p>}
          </div>
        ) : (
          <p className="rounded-2xl bg-gray-50 ring-1 ring-gray-100 px-4 py-3 text-sm text-gray-500">Next batch coming soon. Enroll to be informed.</p>
        )}

        {course.videoCount > 0 && (
          <Link to={`/courses/${course._id}/videos`} className="flex items-center justify-between gap-2 rounded-2xl bg-indigo-50 ring-1 ring-indigo-100 px-4 py-3 text-sm font-semibold text-indigo-800 hover:bg-indigo-100 transition">
            <span className="flex items-center gap-2"><PlayCircle className="w-4 h-4" />{course.videoCount} lesson video{course.videoCount > 1 ? "s" : ""}</span>
            <span className="text-xs font-medium text-indigo-600">For students</span>
          </Link>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 pt-5 border-t border-dashed border-gray-200">
          <div>
            {course.feeAmount > 0 ? (
              <p className="flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold text-gray-900">{formatFee(course.feeAmount)}</span>
                <span className="text-xs font-medium text-gray-400">{priceSuffix(course.courseType)}</span>
              </p>
            ) : <p className="text-sm text-gray-500">Call us for fees</p>}
          </div>
          {onApply ? (
            <button onClick={() => onApply(course)} className="btn-shine group/btn inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-[0.98]">
              Enroll <ArrowUpRight className="w-4 h-4 transition-transform group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5" />
            </button>
          ) : (
            <Link to={`/courses?apply=${course._id}`} className="btn-shine group/btn inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-[0.98]">
              Enroll <ArrowUpRight className="w-4 h-4 transition-transform group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
