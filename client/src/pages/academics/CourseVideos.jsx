import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Plus, Pencil, Trash2, Video, ArrowUp, ArrowDown, Eye, EyeOff, ArrowLeft, ExternalLink } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { ytThumb } from "../../lib/youtube";
import { PageHeader, Button, Badge, Spinner, Empty, ErrorBox, Modal, Field, Input, Textarea, useFetch, errMsg } from "../../components/ui";

const BLANK = { title: "", url: "", description: "", isPublished: true };

// Admin: the lesson videos (YouTube links) of one course.
// Signed-in students with an approved account watch them in the student portal.
export default function CourseVideos() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [toast, setToast] = useState(null);
  const [editing, setEditing] = useState(null); // null | { _id?, ...fields }
  const [saving, setSaving] = useState(false);
  const course = useFetch(`/courses/${id}`);
  const { data, loading, error, reload } = useFetch(`/course-videos?course=${id}`, { initial: [] });
  const videos = data || [];

  const save = async () => {
    setSaving(true);
    try {
      const body = { title: editing.title, url: editing.url, description: editing.description, isPublished: editing.isPublished };
      if (editing._id) await api.put(`/course-videos/${editing._id}`, body);
      else await api.post("/course-videos", { ...body, course: id });
      setToast({ message: editing._id ? "Video updated" : "Video added", type: "success" });
      setEditing(null);
      reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const run = async (fn, message) => {
    try {
      await fn();
      if (message) setToast({ message, type: "success" });
      reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    }
  };

  const remove = (v) => {
    if (!window.confirm(`Delete video "${v.title}"?`)) return;
    run(() => api.delete(`/course-videos/${v._id}`), "Video deleted");
  };

  // Swap places with the neighbour above or below.
  const move = (index, step) => {
    const a = videos[index];
    const b = videos[index + step];
    if (!b) return;
    const orderA = a.order === b.order ? index + 1 : a.order;
    const orderB = a.order === b.order ? index + 1 + step : b.order;
    run(() => Promise.all([api.put(`/course-videos/${a._id}`, { order: orderB }), api.put(`/course-videos/${b._id}`, { order: orderA })]));
  };

  const set = (k) => (e) => setEditing((s) => ({ ...s, [k]: e.target.value }));

  return (
    <div className="max-w-5xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <button onClick={() => navigate("/academics/courses")} className="mb-3 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800"><ArrowLeft className="w-4 h-4" />Courses</button>
      <PageHeader
        icon={Video}
        title={`${course.data?.name || "Course"} · Videos`}
        subtitle="Add YouTube links for this course. Only students who are signed in with an approved account can watch them (student portal and the course's video page)."
        actions={<Button icon={Plus} onClick={() => setEditing({ ...BLANK })}>Add video</Button>}
      />
      <ErrorBox error={error} onRetry={reload} />
      {loading ? (
        <Spinner />
      ) : videos.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200">
          <Empty icon={Video} title="No videos yet" text="Paste a YouTube link to add the first lesson. Tip: upload lessons as Unlisted on YouTube so they don't show up in YouTube search." action={<Button icon={Plus} onClick={() => setEditing({ ...BLANK })}>Add video</Button>} />
        </div>
      ) : (
        <ol className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100">
          {videos.map((v, i) => (
            <li key={v._id} className="p-4 flex flex-col sm:flex-row gap-4">
              <a href={v.url} target="_blank" rel="noreferrer" className="relative w-full sm:w-44 aspect-video rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                <img src={ytThumb(v.youtubeId)} alt="" loading="lazy" className={`w-full h-full object-cover ${v.isPublished ? "" : "opacity-50"}`} />
              </a>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-400">Lesson {i + 1}</p>
                <h3 className="font-semibold text-gray-900 flex items-center gap-2 flex-wrap">{v.title}{!v.isPublished && <Badge color="amber"><EyeOff className="w-3 h-3" /> Hidden</Badge>}</h3>
                {v.description && <p className="text-sm text-gray-500 line-clamp-2 mt-0.5">{v.description}</p>}
                <a href={v.url} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 inline-flex items-center gap-1 mt-1 break-all"><ExternalLink className="w-3 h-3" />{v.url}</a>
              </div>
              <div className="flex sm:flex-col gap-1.5 flex-wrap sm:items-end">
                <div className="flex gap-1.5">
                  <Button size="sm" variant="ghost" icon={ArrowUp} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up" />
                  <Button size="sm" variant="ghost" icon={ArrowDown} disabled={i === videos.length - 1} onClick={() => move(i, 1)} aria-label="Move down" />
                </div>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing({ ...v })}>Edit</Button>
                  <Button size="sm" variant="ghost" icon={v.isPublished ? EyeOff : Eye} onClick={() => run(() => api.put(`/course-videos/${v._id}`, { isPublished: !v.isPublished }), v.isPublished ? "Hidden from students" : "Shown to students")}>{v.isPublished ? "Hide" : "Show"}</Button>
                  <Button size="sm" variant="ghost" icon={Trash2} className="text-red-600" onClick={() => remove(v)} aria-label="Delete" />
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?._id ? "Edit video" : "Add video"}
        footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button loading={saving} onClick={save}>{editing?._id ? "Save" : "Add video"}</Button></>}
      >
        {editing && (
          <div className="space-y-4">
            <Field label="Title" required><Input value={editing.title} onChange={set("title")} placeholder="Lesson 1: Introduction" /></Field>
            <Field label="YouTube link" required hint="Any YouTube link works: youtube.com/watch?v=…, youtu.be/…, or a Shorts link."><Input value={editing.url} onChange={set("url")} placeholder="https://youtu.be/..." /></Field>
            <Field label="Description"><Textarea value={editing.description} onChange={set("description")} placeholder="What this lesson covers (optional)" /></Field>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={editing.isPublished} onChange={(e) => setEditing((s) => ({ ...s, isPublished: e.target.checked }))} className="rounded" />
              Show to students now
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
}
