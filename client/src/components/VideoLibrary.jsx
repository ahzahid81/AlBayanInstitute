import { useState } from "react";
import { PlayCircle, Video, ClipboardCheck } from "lucide-react";
import { cx } from "./ui";
import LessonQuiz from "./LessonQuiz";
import { ytThumb, ytEmbed } from "../lib/youtube";

// Player + lesson list for the course videos a signed-in student can watch.
// `courses` comes from /student-portal/videos: [{ _id, name, nameBn, videos: [...] }].
export default function VideoLibrary({ courses = [], showCourseTitle = true, initialVideoId = null }) {
  const [courseId, setCourseId] = useState(courses[0]?._id);
  const course = courses.find((c) => c._id === courseId) || courses[0];
  const [videoId, setVideoId] = useState(initialVideoId);
  if (!course) return null;
  const videos = course.videos || [];
  const current = videos.find((v) => v._id === videoId) || videos[0];
  // The student's lesson quiz points in this course (they count toward the final exam).
  const quizzed = videos.filter((v) => v.quiz);
  const points = quizzed.reduce((s, v) => s + (v.quiz.my?.bestScore || 0), 0);
  // 1000 points = the full 10 quiz marks of the final exam (100 points = 1 mark).
  const examMarks = Math.min(10, Math.round(points) / 100);
  const taken = quizzed.filter((v) => v.quiz.my?.attempts > 0).length;

  return (
    <div className="space-y-4">
      {courses.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {courses.map((c) => (
            <button key={c._id} type="button" onClick={() => { setCourseId(c._id); setVideoId(null); }}
              className={cx("px-3 py-1.5 rounded-xl text-sm font-semibold border transition", c._id === course._id ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-gray-700 border-gray-200 hover:border-indigo-300")}>
              {c.name} <span className={c._id === course._id ? "text-white/70" : "text-gray-400"}>· {c.videos.length}</span>
            </button>
          ))}
        </div>
      )}
      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 space-y-3">
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black shadow-lg">
            {current && (
              <iframe key={current._id} src={ytEmbed(current.youtubeId)} title={current.title} className="absolute inset-0 w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
            )}
          </div>
          {current && (
            <div className="bg-white rounded-2xl border border-gray-200 p-4">
              {showCourseTitle && <p className="text-xs font-semibold text-indigo-600">{course.name}{course.nameBn ? ` · ${course.nameBn}` : ""}</p>}
              <h2 className="text-lg font-bold text-gray-900">{current.title}</h2>
              {current.description && <p className="text-sm text-gray-600 mt-1 whitespace-pre-line">{current.description}</p>}
            </div>
          )}
          {current?.quiz && <LessonQuiz key={current._id} quiz={current.quiz} />}
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <p className="px-4 py-3 border-b border-gray-100 text-sm font-bold text-gray-800 flex items-center gap-2"><Video className="w-4 h-4 text-indigo-600" />Lessons · {videos.length}</p>
          {quizzed.length > 0 && quizzed[0].quiz.my?.enrolled && (
            <div className="px-4 py-3 border-b border-gray-100 bg-emerald-50/60">
              <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5"><ClipboardCheck className="w-3.5 h-3.5" />Quiz points / কুইজ পয়েন্ট</p>
              <p className="text-sm text-gray-800"><span className="text-lg font-bold">{points}</span> / 1000 points · <span className="font-semibold">{examMarks}</span> of 10 exam marks / ১০০০-এর মধ্যে {points} পয়েন্ট · পরীক্ষার ১০ নম্বরের মধ্যে {examMarks}</p>
              <p className="text-[11px] text-gray-500">{taken} of {quizzed.length} quizzes taken. 100 points = 1 mark in the final exam (10 marks for 1000 points). / {quizzed.length}টির মধ্যে {taken}টি কুইজ দেওয়া হয়েছে। ১০০ পয়েন্ট = ফাইনাল পরীক্ষায় ১ নম্বর (১০০০ পয়েন্টে ১০ নম্বর)।</p>
            </div>
          )}
          <ol className="max-h-[32rem] overflow-y-auto divide-y divide-gray-50">
            {videos.map((v, i) => {
              const active = current && v._id === current._id;
              return (
                <li key={v._id}>
                  <button type="button" onClick={() => setVideoId(v._id)} className={cx("w-full flex gap-3 p-3 text-left transition", active ? "bg-indigo-50" : "hover:bg-gray-50")}>
                    <span className="relative w-28 aspect-video rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                      <img src={ytThumb(v.youtubeId)} alt="" loading="lazy" className="w-full h-full object-cover" />
                      {active && <span className="absolute inset-0 bg-indigo-900/50 flex items-center justify-center"><PlayCircle className="w-6 h-6 text-white" /></span>}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] text-gray-400">Lesson {i + 1}{v.quiz && <span className="ml-1.5 inline-flex items-center gap-0.5 text-emerald-600 font-semibold"><ClipboardCheck className="w-3 h-3" />Quiz / কুইজ</span>}</span>
                      <span className={cx("block text-sm font-semibold leading-snug line-clamp-2", active ? "text-indigo-700" : "text-gray-800")}>{v.title}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}
