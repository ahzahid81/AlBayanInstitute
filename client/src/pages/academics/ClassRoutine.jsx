import { useState } from "react";
import { CalendarClock, CalendarOff, Pencil, Plus, Save, Trash2 } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PrintRoutine, WeekRoutine } from "../../components/ClassRoutineView";
import { Badge, Button, Card, Empty, ErrorBox, Field, Input, Modal, PageHeader, Select, Spinner, Table, Tabs, Textarea, WEEK_DAYS, batchLabel, currentUser, cx, errMsg, useFetch } from "../../components/ui";
import { bdToday } from "../../utils/bdTime";
import { dayCount, dayRangeText } from "../../lib/routine";

const Chips = ({ items, picked, onToggle }) => (
  <div className="flex flex-wrap gap-2">
    {items.map((x) => <button type="button" key={x.value} aria-pressed={picked.includes(x.value)} onClick={() => onToggle(x.value)} className={cx("px-3.5 py-2 rounded-xl text-sm font-semibold border", picked.includes(x.value) ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-gray-600 border-gray-200")}>{x.label}</button>)}
  </div>
);
const flip = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

// Changes the batch itself, the same fields as on the batch's own form.
function ScheduleModal({ batch, onClose, onSaved }) {
  const [f, setF] = useState({ days: batch.days || [], startTime: batch.startTime || "", endTime: batch.endTime || "", venue: batch.venue || "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const save = async () => {
    if (f.startTime && f.endTime && f.endTime <= f.startTime) return setError("The end time must be after the start time.");
    setSaving(true);
    try { await api.put(`/batches/${batch._id}`, f); onSaved("Routine saved"); } catch (e) { setError(errMsg(e)); setSaving(false); }
  };
  return (
    <Modal open onClose={onClose} title={`${batch.course?.name} · ${batch.name}`} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Save} loading={saving} onClick={save}>Save</Button></>}>
      <div className="space-y-4">
        <ErrorBox error={error} />
        <div><p className="text-xs font-semibold text-gray-700 mb-1.5">Class days</p><Chips items={WEEK_DAYS.map((d) => ({ value: d, label: d }))} picked={f.days} onToggle={(d) => setF((x) => ({ ...x, days: flip(x.days, d) }))} /></div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Start time"><Input type="time" value={f.startTime} onChange={set("startTime")} /></Field>
          <Field label="End time"><Input type="time" value={f.endTime} onChange={set("endTime")} /></Field>
        </div>
        <Field label="Room"><Input value={f.venue} onChange={set("venue")} placeholder="e.g. Room 2" /></Field>
      </div>
    </Modal>
  );
}

function HolidayModal({ holiday, batches, onClose, onSaved }) {
  const [f, setF] = useState({ title: holiday.title || "", from: holiday.from || "", to: holiday.to || "", note: holiday.note || "", batches: (holiday.batches || []).map((b) => b._id) });
  const [some, setSome] = useState(f.batches.length > 0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  // A batch that has ended since stays listed, so saving does not drop it unseen.
  const choices = [...batches, ...(holiday.batches || []).filter((b) => !batches.some((x) => x._id === b._id))];
  const save = async () => {
    if (!f.title.trim()) return setError("Please write the holiday's name.");
    if (!f.from) return setError("Please choose the first day.");
    if (f.to && f.to < f.from) return setError("The last day cannot be before the first day.");
    if (some && !f.batches.length) return setError("Please choose at least one batch.");
    const body = { ...f, to: f.to || f.from, batches: some ? f.batches : [] };
    setSaving(true);
    try { await (holiday._id ? api.put(`/holidays/${holiday._id}`, body) : api.post("/holidays", body)); onSaved("Holiday saved"); } catch (e) { setError(errMsg(e)); setSaving(false); }
  };
  return (
    <Modal open onClose={onClose} title={holiday._id ? "Edit holiday" : "Add holiday"} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Save} loading={saving} onClick={save}>Save</Button></>}>
      <div className="space-y-4">
        <ErrorBox error={error} />
        <Field label="Holiday name" required><Input value={f.title} onChange={set("title")} maxLength={120} placeholder="e.g. Eid-ul-Fitr / ঈদুল ফিতর" /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="First day" required><Input type="date" value={f.from} onChange={set("from")} /></Field>
          <Field label="Last day" hint="Leave empty for one day"><Input type="date" value={f.to} min={f.from} onChange={set("to")} /></Field>
        </div>
        <Field label="Who has this holiday"><Select value={some ? "some" : "all"} onChange={(e) => setSome(e.target.value === "some")} options={[{ value: "all", label: "The whole institute" }, { value: "some", label: "Only some batches" }]} /></Field>
        {some && <Chips items={choices.map((b) => ({ value: b._id, label: batchLabel(b) }))} picked={f.batches} onToggle={(id) => setF((x) => ({ ...x, batches: flip(x.batches, id) }))} />}
        <Field label="Note for students"><Textarea rows={2} value={f.note} onChange={set("note")} maxLength={300} placeholder="e.g. Classes start again on Sunday" /></Field>
      </div>
    </Modal>
  );
}

export default function ClassRoutine() {
  const isAdmin = currentUser().role === "admin";
  const [tab, setTab] = useState("routine");
  const [course, setCourse] = useState("");
  const [editing, setEditing] = useState(null);
  const [holiday, setHoliday] = useState(null);
  const [toast, setToast] = useState(null);
  const batches = useFetch("/batches?status=Running,Upcoming", { initial: [] });
  const holidays = useFetch("/holidays", { initial: [] });
  const today = bdToday();
  const all = batches.data || [];
  const shown = all.filter((b) => !course || b.course?._id === course);
  const courses = [...new Map(all.filter((b) => b.course).map((b) => [b.course._id, b.course.name]))].map(([value, label]) => ({ value, label }));
  const coming = (holidays.data || []).filter((h) => h.to >= today);
  const past = (holidays.data || []).filter((h) => h.to < today).reverse();
  const forShown = coming.filter((h) => !h.batches?.length || h.batches.some((x) => shown.some((b) => b._id === x._id)));

  const saved = (reload) => (message) => { setEditing(null); setHoliday(null); setToast({ message, type: "success" }); reload(); };
  const remove = async (h) => {
    if (!window.confirm(`Delete the holiday "${h.title}"?`)) return;
    try { await api.delete(`/holidays/${h._id}`); saved(holidays.reload)("Holiday deleted"); } catch (e) { setToast({ message: errMsg(e), type: "error" }); }
  };
  const columns = [
    { key: "title", label: "Holiday", render: (h) => <><p className="font-semibold text-gray-900">{h.title}</p>{h.note && <p className="text-xs text-gray-500">{h.note}</p>}</> },
    { key: "from", label: "Dates", render: (h) => <>{dayRangeText(h.from, h.to)} <span className="text-xs text-gray-400 whitespace-nowrap">({dayCount(h.from, h.to)} day{h.from === h.to ? "" : "s"})</span></> },
    { key: "batches", label: "For", render: (h) => (h.batches?.length ? h.batches.map((b) => b.name).join(", ") : <Badge color="amber">Whole institute</Badge>) },
    ...(isAdmin ? [{ key: "a", label: "", className: "text-right whitespace-nowrap", render: (h) => <><button onClick={() => setHoliday(h)} aria-label={`Edit ${h.title}`} className="p-2 text-gray-400 hover:text-indigo-600"><Pencil className="w-4 h-4" /></button><button onClick={() => remove(h)} aria-label={`Delete ${h.title}`} className="p-2 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button></> }] : []),
  ];

  return (
    <div className="max-w-7xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={CalendarClock} title="Class Routine" subtitle="Weekly classes and holidays. Students see their own in the student portal."
        actions={isAdmin && <Button icon={Plus} onClick={() => setHoliday({})}>Add holiday</Button>} />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} tabs={[{ value: "routine", label: "Routine" }, { value: "holidays", label: "Holidays", count: coming.length }]} /></div>
      <ErrorBox error={batches.error || holidays.error} onRetry={() => { batches.reload(); holidays.reload(); }} />
      {(batches.loading && !all.length) || (holidays.loading && !holidays.data?.length) ? <Spinner /> : tab === "routine" ? (
        !all.length ? <Card><Empty icon={CalendarClock} title="No running batches" text="The routine is made from the days, time and room of each batch." /></Card> : (
          <Card title="This week" actions={<>{courses.length > 1 && <Select className="!py-1.5" aria-label="Course" value={course} onChange={(e) => setCourse(e.target.value)} placeholder="All courses" options={courses} />}<PrintRoutine batches={shown} holidays={forShown} /></>}>
            <WeekRoutine batches={shown} holidays={forShown} onEdit={isAdmin ? setEditing : undefined} />
          </Card>
        )
      ) : (
        <div className="space-y-5">
          <Card padded={false} title="Coming holidays"><Table rows={coming} columns={columns} empty={<Empty icon={CalendarOff} title="No holidays coming up" text={isAdmin ? "Press Add holiday to add one." : undefined} />} /></Card>
          {past.length > 0 && <Card padded={false} title="Past holidays"><Table rows={past} columns={columns} /></Card>}
        </div>
      )}
      {editing && <ScheduleModal batch={editing} onClose={() => setEditing(null)} onSaved={saved(batches.reload)} />}
      {holiday && <HolidayModal holiday={holiday} batches={all} onClose={() => setHoliday(null)} onSaved={saved(holidays.reload)} />}
    </div>
  );
}
