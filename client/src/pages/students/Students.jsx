import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Users, UserPlus, Upload, Download, Search, Wallet, Eye } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Input, Select, StatusBadge, Badge, Spinner, ErrorBox, Table, Avatar, Modal, useFetch, useCoursesAndBatches, CourseBatchFilter, errMsg } from "../../components/ui";

export default function Students() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const course = params.get("course") || "";
  const batch = params.get("batch") || "";
  const status = params.get("status") ?? "Active";
  const [search, setSearch] = useState(params.get("search") || "");
  const [debounced, setDebounced] = useState(search);
  const [toast, setToast] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const fileRef = useRef(null);
  const { courses, batches } = useCoursesAndBatches();

  useEffect(() => { const t = setTimeout(() => setDebounced(search), 300); return () => clearTimeout(t); }, [search]);

  const qs = new URLSearchParams();
  if (course) qs.set("course", course);
  if (batch) qs.set("batch", batch);
  if (status) qs.set("status", status);
  if (debounced.trim()) qs.set("search", debounced.trim());
  const { data, loading, error, reload } = useFetch(`/students/manage?${qs}`, { initial: [] });
  const rows = data || [];

  const setFilter = (patch) => {
    const p = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    if (patch.status === "") p.set("status", "");
    setParams(p);
  };

  const doImport = async () => {
    const f = fileRef.current?.files?.[0];
    if (!f) return;
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append("file", f);
      const res = await api.post("/students/import", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setImportResult(res.data);
      if (res.data.credentials?.length) {
        const lines = [["Student ID", "Name", "Mobile", "Portal password"], ...res.data.credentials.map((c) => [c.studentId, c.name, c.mobile, c.password])];
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob(["\ufeff" + lines.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" }));
        a.download = "new-student-passwords.csv";
        a.click();
      }
      reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    } finally {
      setImporting(false);
    }
  };

  const exportCsv = () => {
    const out = [["Student ID", "Name", "Mobile", "Gender", "Courses", "Status"], ...rows.map((s) => [s.studentId, s.name, s.mobile, s.gender, (s.enrollments || []).filter((e) => e.status === "Active").map((e) => `${e.course?.name} (${e.batch?.code})`).join("; "), s.status])];
    const csv = out.map((r) => r.map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
    a.download = "students.csv";
    a.click();
  };

  return (
    <div className="max-w-7xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={Users} title="Students" subtitle={`${rows.length} student${rows.length === 1 ? "" : "s"}`}
        actions={<>
          <Button variant="secondary" icon={Upload} onClick={() => { setImportOpen(true); setImportResult(null); }}>Import</Button>
          <Button variant="secondary" icon={Download} onClick={exportCsv}>Export</Button>
          <Button icon={UserPlus} onClick={() => navigate(`/students/admission${batch ? `?batch=${batch}` : ""}`)}>New admission</Button>
        </>} />
      <Card className="mb-5">
        <div className="grid lg:grid-cols-4 gap-3">
          <div className="lg:col-span-2"><CourseBatchFilter course={course} batch={batch} courses={courses} batches={batches} onChange={setFilter} /></div>
          <Select value={status} onChange={(e) => setFilter({ status: e.target.value })} placeholder="Any status" options={["Active", "Inactive", "Alumni"]} />
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, ID or mobile" />
          </div>
        </div>
      </Card>
      <ErrorBox error={error} onRetry={reload} />
      <Card padded={false}>
        {loading ? <Spinner /> : (
          <Table
            rows={rows}
            onRowClick={(s) => navigate(`/students/${s._id}`)}
            columns={[
              { key: "student", label: "Student", render: (s) => (
                <div className="flex items-center gap-3">
                  <Avatar src={s.photo} name={s.name} />
                  <div><p className="font-semibold text-gray-900">{s.name}</p><p className="text-xs text-gray-400 font-mono">{s.studentId}</p></div>
                </div>
              ) },
              { key: "mobile", label: "Mobile" },
              { key: "courses", label: "Courses / batches", render: (s) => (
                <div className="flex flex-wrap gap-1">
                  {(s.enrollments || []).filter((e) => e.status === "Active").map((e) => <Badge key={e._id} color="indigo">{e.course?.name} · {e.batch?.name}</Badge>)}
                  {!(s.enrollments || []).some((e) => e.status === "Active") && <span className="text-xs text-gray-400">No active course</span>}
                </div>
              ) },
              { key: "status", label: "Status", render: (s) => <StatusBadge status={s.status} /> },
              { key: "a", label: "", className: "text-right", render: (s) => (
                <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                  <Button size="sm" variant="ghost" icon={Wallet} title="Collect fee" onClick={() => navigate(`/finance/collect?student=${s._id}`)} />
                  <Link to={`/students/${s._id}`}><Button size="sm" variant="ghost" icon={Eye} title="Open" /></Link>
                </div>
              ) },
            ]}
          />
        )}
      </Card>
      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Import students from Excel"
        footer={<><Button variant="secondary" onClick={() => setImportOpen(false)}>Close</Button><Button icon={Upload} loading={importing} onClick={doImport}>Import</Button></>}>
        <div className="space-y-3 text-sm text-gray-600">
          <p>Use the first sheet with these column headings:</p>
          <p className="font-mono text-xs bg-gray-50 rounded-xl p-3">Name | Mobile | Gender | Father Name | Address | Email | Batch Code</p>
          <p>Name and Mobile are required. If Batch Code matches a batch, the student is enrolled in it. Each student gets a new ID and a random portal password. A file with the new IDs and passwords downloads after the import; keep it safe.</p>
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="block w-full text-sm" />
          {importResult && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
              <p className="font-semibold text-emerald-800">{importResult.message}</p>
              {importResult.errors?.length > 0 && <ul className="mt-2 text-xs text-red-700 list-disc pl-5 max-h-40 overflow-y-auto">{importResult.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
