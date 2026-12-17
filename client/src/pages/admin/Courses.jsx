import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { Plus, Pencil, Trash2, Eye, GraduationCap, Loader2, User, Clock } from "lucide-react";
import { courseTypeLabel, feeTypeLabel, formatFee } from "../../lib/courseOptions";

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const navigate = useNavigate();

  const loadCourses = () =>
    api
      .get("/courses")
      .then((res) => setCourses(res.data))
      .catch((error) =>
        setToast({ message: error.response?.data?.message || "Failed to load courses", type: "error" })
      )
      .finally(() => setLoading(false));

  useEffect(() => {
    loadCourses();
  }, []);

  const handleDelete = async (course) => {
    if (!window.confirm(`Delete course "${course.name}"?`)) return;
    try {
      await api.delete(`/courses/${course._id}`);
      setToast({ message: "Course deleted", type: "success" });
      loadCourses();
    } catch (error) {
      setToast({ message: error.response?.data?.message || "Delete failed", type: "error" });
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Courses</h1>
          <p className="text-sm text-gray-500 mt-1">Shown on the public Courses page — instructor, type, duration and fee.</p>
        </div>
        <button
          onClick={() => navigate("/admin/courses/new")}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition shadow-lg shadow-indigo-200"
        >
          <Plus className="w-4 h-4" /> Add Course
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
          <p className="text-sm text-gray-400 mt-4">Loading courses...</p>
        </div>
      ) : courses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center">
          <GraduationCap className="w-10 h-10 text-gray-300 mx-auto" />
          <p className="text-base font-semibold text-gray-700 mt-4">No courses yet</p>
          <p className="text-sm text-gray-400 mt-1">Add your first course to show it on the website.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <div key={course._id} className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-xl transition-shadow duration-300 flex flex-col">
              <div className="aspect-video bg-gray-100 relative overflow-hidden">
                {course.thumbnail ? (
                  <img src={course.thumbnail} alt={course.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-100 to-purple-100">
                    <GraduationCap className="w-10 h-10 text-indigo-300" />
                  </div>
                )}
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/90 text-xs font-semibold text-indigo-700 shadow-sm">
                  {courseTypeLabel(course.courseType)}
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-bold text-gray-900 leading-snug">{course.name}</h3>
                <div className="mt-2 space-y-1 text-sm text-gray-500 flex-1">
                  <p className="flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> {course.instructor}</p>
                  {course.duration && (
                    <p className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {course.duration}</p>
                  )}
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="text-lg font-bold text-gray-900">{formatFee(course.feeAmount)}</span>
                  <span className="text-xs font-semibold text-gray-500">{feeTypeLabel(course.feeType)}</span>
                </div>
                <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100">
                  <a
                    href="/courses"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </a>
                  <button
                    onClick={() => navigate(`/admin/courses/${course._id}/edit`)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 rounded-lg transition"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(course)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-50 rounded-lg transition ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
