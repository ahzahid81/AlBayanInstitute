import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Lock, LogIn, UserPlus, Video, Clock } from "lucide-react";
import api from "../../services/api";
import studentApi from "../../services/studentApi";
import VideoLibrary from "../../components/VideoLibrary";
import SEO from "../../components/SEO";
import { Spinner, ErrorBox, errMsg } from "../../components/ui";

// /courses/:id/videos: the course's lesson videos. Only a signed-in student
// (an approved account) can watch; everyone else is asked to sign in.
export default function CourseVideoPage() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const signedIn = Boolean(localStorage.getItem("studentToken") && localStorage.getItem("student"));
  const [course, setCourse] = useState(null);
  const [library, setLibrary] = useState({ loading: signedIn, data: null, error: "" });

  useEffect(() => {
    api.get(`/courses/${id}`).then((r) => setCourse(r.data)).catch(() => setCourse(false));
  }, [id]);

  useEffect(() => {
    if (!signedIn) return;
    studentApi.get(`/student-portal/videos?course=${id}`)
      .then((r) => setLibrary({ loading: false, data: r.data.courses || [], error: "" }))
      .catch((e) => setLibrary({ loading: false, data: null, error: errMsg(e) }));
  }, [id, signedIn]);

  const next = encodeURIComponent(`/courses/${id}/videos`);
  const name = course?.name || "Course";

  return (
    <div className="min-h-screen bg-gray-50">
      <SEO title={`${name} videos`} description={`Lesson videos of ${name} for Al Bayan Institute students.`} noindex />
      <header className="bg-gradient-to-r from-indigo-700 to-emerald-600 text-white">
        <div className="max-w-6xl mx-auto px-4 py-5 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3"><img src="/AlBayanLogo.png" alt="" className="w-10 h-10 bg-white rounded-xl p-1" /><div><p className="font-bold leading-tight">Al Bayan Institute</p><p className="text-xs text-white/80">Course videos</p></div></Link>
          <Link to={signedIn ? "/student-portal" : "/courses"} className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-sm font-semibold"><ArrowLeft className="w-4 h-4" />{signedIn ? "My portal" : "All courses"}</Link>
        </div>
        <div className="max-w-6xl mx-auto px-4 pb-6">
          <p className="text-sm text-white/80 flex items-center gap-2"><Video className="w-4 h-4" />Lesson videos</p>
          <h1 className="text-2xl sm:text-3xl font-bold">{course === null ? "…" : name}</h1>
          {course?.nameBn && <p className="text-white/80">{course.nameBn}</p>}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {course === false ? (
          <ErrorBox error="This course was not found." />
        ) : !signedIn ? (
          <div className="max-w-lg mx-auto bg-white rounded-3xl border border-gray-200 shadow-sm p-8 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><Lock className="w-7 h-7" /></div>
            <h2 className="mt-4 text-xl font-bold text-gray-900">These videos are for our students</h2>
            <p className="mt-2 text-sm text-gray-600">Sign in with your student account to watch. If you are new, create an account; you can watch once the office approves it.</p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              <Link to={`/student-login?next=${next}`} className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700"><LogIn className="w-4 h-4" />Student Login</Link>
              <Link to="/student-register" className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-indigo-700 ring-1 ring-indigo-200 text-sm font-bold hover:bg-indigo-50"><UserPlus className="w-4 h-4" />Create an account</Link>
            </div>
            <p className="mt-5 text-xs text-gray-400 flex items-center justify-center gap-1.5"><Clock className="w-3.5 h-3.5" />Already signed up? You can sign in after the admin approves your account.</p>
          </div>
        ) : library.loading ? (
          <Spinner />
        ) : library.error ? (
          <ErrorBox error={library.error} />
        ) : library.data?.length ? (
          <VideoLibrary courses={library.data} showCourseTitle={false} initialVideoId={search.get("video")} />
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-sm text-gray-500">No videos have been added to this course yet.</div>
        )}
      </main>
    </div>
  );
}
