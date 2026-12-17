import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Layers, Plus, Users, CalendarDays, Clock, Search } from "lucide-react";
import { PageHeader, Button, Card, Select, Input, StatusBadge, Badge, Spinner, Empty, ErrorBox, useFetch, fmtDate, scheduleText, BATCH_STATUSES } from "../../components/ui";

export default function Batches() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const course = params.get("course") || "";
  const status = params.get("status") || "Upcoming,Running";
  const [q, setQ] = useState("");
  const courses = useFetch("/courses?all=1", { initial: [] });
  const url = `/batches?all=1${course ? `&course=${course}` : ""}${status ? `&status=${status}` : ""}`;
  const { data, loading, error, reload } = useFetch(url, { initial: [] });

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (data || []).filter((b) => !s || `${b.name} ${b.code} ${b.course?.name}`.toLowerCase().includes(s));
  }, [data, q]);

  const setParam = (k, v) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p); };

  return (
    <div className="max-w-7xl mx-auto">
      <PageHeader icon={Layers} title="Batches" subtitle="Each batch has its own schedule, teachers, seats and students."
        actions={<Button icon={Plus} onClick={() => navigate(`/academics/batches/new${course ? `?course=${course}` : ""}`)}>New Batch</Button>} />
      <Card className="mb-5">
        <div className="grid sm:grid-cols-3 gap-3">
          <Select value={course} onChange={(e) => setParam("course", e.target.value)} placeholder="All courses" options={(courses.data || []).map((c) => ({ value: c._id, label: c.name }))} />
          <Select value={status} onChange={(e) => setParam("status", e.target.value)} placeholder="Any status"
            options={[{ value: "Upcoming,Running", label: "Upcoming and running" }, ...BATCH_STATUSES.map((s) => ({ value: s, label: s }))]} />
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or code" />
          </div>
        </div>
      </Card>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Spinner /> : rows.length === 0 ? (
        <Card><Empty icon={Layers} title="No batches found" text="Open a batch under a course to start admissions." action={<Button icon={Plus} onClick={() => navigate("/academics/batches/new")}>New Batch</Button>} /></Card>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rows.map((b) => {
            const pct = b.capacity > 0 ? Math.min(100, Math.round((b.enrolled / b.capacity) * 100)) : 0;
            return (
              <Link key={b._id} to={`/academics/batches/${b._id}`} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md hover:border-indigo-200 transition block">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-indigo-600 truncate">{b.course?.name}</p>
                    <h3 className="font-bold text-gray-900 text-lg truncate">{b.name}</h3>
                    <p className="text-xs text-gray-400 font-mono">{b.code}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge status={b.status} />
                    {b.admissionOpen && ["Upcoming", "Running"].includes(b.status) && <Badge color="green">Admission open</Badge>}
                  </div>
                </div>
                <div className="mt-4 space-y-1.5 text-sm text-gray-600">
                  <p className="flex items-center gap-2"><CalendarDays className="w-4 h-4 text-gray-400" />{fmtDate(b.startDate)} → {b.endDate ? fmtDate(b.endDate) : "open"}</p>
                  {scheduleText(b) && <p className="flex items-center gap-2"><Clock className="w-4 h-4 text-gray-400" />{scheduleText(b)}</p>}
                  <p className="flex items-center gap-2"><Users className="w-4 h-4 text-gray-400" />{b.enrolled} students{b.capacity > 0 ? ` of ${b.capacity}` : ""}{b.teachers?.length ? ` · ${b.teachers.map((t) => t.name).join(", ")}` : ""}</p>
                </div>
                {b.capacity > 0 && (
                  <div className="mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${pct >= 100 ? "bg-red-500" : pct > 80 ? "bg-amber-500" : "bg-indigo-500"}`} style={{ width: `${pct}%` }} />
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
