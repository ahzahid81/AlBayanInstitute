import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, User } from "lucide-react";
import api from "../services/api";
import Toast from "../components/Toast";
import { PageHeader, Card, Field, Input, Select, Button, Spinner, StatusBadge, errMsg } from "../components/ui";

export default function TeacherEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [batches, setBatches] = useState([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    api.get("/teachers/manage").then((r) => {
      const t = (r.data || []).find((x) => x._id === id);
      if (!t) return setToast({ message: "Staff member not found", type: "error" });
      setForm({ name: t.name || "", email: t.email || "", role: t.role || "teacher", password: "" });
      setBatches(t.batches || []);
    }).catch((e) => setToast({ message: errMsg(e), type: "error" }));
  }, [id]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/teachers/${id}`, form);
      setToast({ message: "Saved", type: "success" });
      setTimeout(() => navigate("/teachers"), 500);
    } catch (err) {
      setToast({ message: errMsg(err), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={User} title="Edit staff member" actions={<Button variant="secondary" icon={ArrowLeft} onClick={() => navigate("/teachers")}>Teachers</Button>} />
      {!form ? <Spinner /> : (
        <form onSubmit={save} className="space-y-5">
          <Card title="Account">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Name"><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></Field>
              <Field label="Email (login)"><Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} /></Field>
              <Field label="Role"><Select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} options={[{ value: "teacher", label: "Teacher" }, { value: "account-manager", label: "Account manager" }, { value: "admin", label: "Admin" }]} /></Field>
              <Field label="New password" hint="Leave empty to keep the current one"><Input value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} /></Field>
            </div>
          </Card>
          <Card title="Batches">
            <p className="text-sm text-gray-500 mb-3">Teachers are added to batches from each batch's Edit page.</p>
            {!batches.length ? <p className="text-sm text-gray-400">Not teaching any batch.</p> : (
              <ul className="space-y-2">{batches.map((b) => <li key={b._id} className="flex items-center justify-between text-sm"><Link className="text-indigo-600 font-semibold" to={`/academics/batches/${b._id}`}>{b.course?.name} · {b.name}</Link><StatusBadge status={b.status} /></li>)}</ul>
            )}
          </Card>
          <Button type="submit" icon={Save} loading={saving}>Save</Button>
        </form>
      )}
    </div>
  );
}
