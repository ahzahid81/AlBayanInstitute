import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2, Library, Layers, Users, Eye, EyeOff, Clock, Video } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Button, Badge, StatusBadge, statusLabel, Spinner, Empty, ErrorBox, useFetch, fileUrl, errMsg, Tabs, money } from "../../components/ui";
import { priceSuffix } from "../../lib/courseOptions";

export default function Courses() {
  const navigate = useNavigate();
  const [toast, setToast] = useState(null);
  const [tab, setTab] = useState("Active");
  const { data, loading, error, reload } = useFetch("/courses?all=1", { initial: [] });
  const courses = (data || []).filter((c) => (tab === "All" ? true : (c.status || "Active") === tab));

  const remove = async (c) => {
    if (!window.confirm(`Delete course "${c.name}"?`)) return;
    try {
      await api.delete(`/courses/${c._id}`);
      setToast({ message: "Course deleted", type: "success" });
      reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    }
  };

  const toggleArchive = async (c) => {
    try {
      await api.put(`/courses/${c._id}`, { status: c.status === "Archived" ? "Active" : "Archived" });
      reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader
        icon={Library}
        title="Courses"
        subtitle="Every course runs in one or more batches. Students, fees, attendance and exams follow the batch."
        actions={<Button icon={Plus} onClick={() => navigate("/academics/courses/new")}>New Course</Button>}
      />
      <div className="mb-5">
        <Tabs value={tab} onChange={setTab} tabs={[{ value: "Active", label: "Active" }, { value: "Archived", label: "Archived" }, { value: "All", label: "All" }]} />
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? (
        <Spinner />
      ) : courses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200">
          <Empty icon={Library} title="No courses yet" text="Add the institute's courses, then open batches under them." action={<Button icon={Plus} onClick={() => navigate("/academics/courses/new")}>New Course</Button>} />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {courses.map((c) => {
            const running = (c.batches || []).filter((b) => ["Running", "Upcoming"].includes(b.status));
            return (
              <div key={c._id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
                <div className="h-32 bg-gradient-to-br from-indigo-600 via-indigo-500 to-emerald-500 relative">
                  {c.thumbnail && <img src={fileUrl(c.thumbnail)} alt={c.name} className="absolute inset-0 w-full h-full object-cover" />}
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    {c.code && <Badge color="gray" className="bg-white/90">{c.code}</Badge>}
                    <Badge color="gray" className="bg-white/90">{c.category}</Badge>
                  </div>
                  <div className="absolute top-3 right-3 flex gap-1.5">
                    {c.isPublic === false && <Badge color="amber"><EyeOff className="w-3 h-3" /> Hidden</Badge>}
                    {c.status === "Archived" && <StatusBadge status="Archived" />}
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-bold text-gray-900 text-lg leading-snug">{c.name}</h3>
                  {c.nameBn && <p className="text-sm text-gray-500">{c.nameBn}</p>}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 mt-3">
                    {(c.duration || c.durationMonths > 0) && <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{c.duration || `${c.durationMonths} months`}</span>}
                    <span className="inline-flex items-center gap-1"><Layers className="w-3.5 h-3.5" />{(c.batches || []).length} batches</span>
                    <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" />{c.activeStudents || 0} active students</span>
                  </div>
                  {c.feeAmount > 0 && <p className="text-sm font-semibold text-indigo-700 mt-2">{money(c.feeAmount)} <span className="text-xs font-normal text-gray-500">{priceSuffix(c.courseType)}</span></p>}
                  {running.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {running.slice(0, 4).map((b) => (
                        <Link key={b._id} to={`/academics/batches/${b._id}`} className="text-xs px-2 py-1 rounded-lg bg-gray-50 border border-gray-200 hover:border-indigo-300">
                          {b.name} <span className="text-gray-400">· {statusLabel(b.status)}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  <div className="mt-auto pt-4 flex flex-wrap gap-2">
                    <Button size="sm" variant="soft" icon={Layers} onClick={() => navigate(`/academics/batches?course=${c._id}`)}>Batches</Button>
                    <Button size="sm" variant="secondary" icon={Plus} onClick={() => navigate(`/academics/batches/new?course=${c._id}`)}>Batch</Button>
                    <Button size="sm" variant="secondary" icon={Video} onClick={() => navigate(`/academics/courses/${c._id}/videos`)}>Videos{c.videoCount ? ` (${c.videoCount})` : ""}</Button>
                    <Button size="sm" variant="ghost" icon={Pencil} onClick={() => navigate(`/academics/courses/${c._id}/edit`)}>Edit</Button>
                    <Button size="sm" variant="ghost" icon={c.status === "Archived" ? Eye : EyeOff} onClick={() => toggleArchive(c)}>{c.status === "Archived" ? "Restore" : "Archive"}</Button>
                    {(c.batches || []).length === 0 && <Button size="sm" variant="ghost" icon={Trash2} className="text-red-600" onClick={() => remove(c)} />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
