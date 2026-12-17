import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, UserPlus, KeyRound, Pencil, Trash2, Shield } from "lucide-react";
import api from "../services/api";
import Toast from "../components/Toast";
import { PageHeader, Card, Button, Field, Input, Select, Table, Spinner, ErrorBox, Badge, PasswordModal, useFetch, errMsg, currentUser, fmtDateTime } from "../components/ui";

const ROLES = [{ value: "teacher", label: "Teacher" }, { value: "account-manager", label: "Account manager" }, { value: "admin", label: "Admin" }];
const ROLE_COLOR = { admin: "purple", "account-manager": "green", teacher: "blue" };
const EMPTY = { name: "", email: "", password: "", role: "teacher" };

const lastSeen = (t) => {
  if (!t.lastActive) return <span className="text-gray-400">Never</span>;
  if (Date.now() - new Date(t.lastActive).getTime() < 5 * 60 * 1000) return <span className="text-emerald-600 font-semibold">Online</span>;
  return <span className="text-gray-500">{fmtDateTime(t.lastActive)}</span>;
};

export default function Teachers() {
  const navigate = useNavigate();
  const me = currentUser();
  const { data, loading, error, reload } = useFetch("/teachers/manage", { initial: [] });
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [newPass, setNewPass] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const r = await api.post("/teachers/create", form);
      if (!form.password) setNewPass({ title: "Staff account created", name: r.data.teacher.name, loginLabel: "Email", login: r.data.teacher.email, password: r.data.password });
      else setToast({ message: "Staff account created", type: "success" });
      setForm(EMPTY);
      reload();
    } catch (err) {
      setToast({ message: errMsg(err), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const reset = async (t) => {
    if (!window.confirm(`Create a new password for ${t.name}? Their current password and sessions stop working.`)) return;
    try {
      const r = await api.put(`/teachers/${t._id}/reset-password`);
      setNewPass({ title: "New password", name: t.name, loginLabel: "Email", login: t.email, password: r.data.password });
    } catch (err) {
      setToast({ message: errMsg(err), type: "error" });
    }
  };

  const remove = async (t) => {
    if (!window.confirm(`Delete ${t.name}'s account? They will be removed from their batches.`)) return;
    try {
      await api.delete(`/teachers/${t._id}`);
      setToast({ message: "Deleted", type: "success" });
      reload();
    } catch (err) {
      setToast({ message: errMsg(err), type: "error" });
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PasswordModal info={newPass} onClose={() => setNewPass(null)} />
      <PageHeader icon={Users} title="Teachers and Staff" subtitle="Staff accounts, roles and the batches they teach. Passwords are never shown again after they are created." />

      <Card title={<span className="inline-flex items-center gap-2"><UserPlus className="w-4 h-4" />Add a staff member</span>}>
        <form onSubmit={create} className="grid md:grid-cols-5 gap-3 items-end">
          <Field label="Name"><Input value={form.name} onChange={set("name")} required /></Field>
          <Field label="Email (login)"><Input type="email" value={form.email} onChange={set("email")} required /></Field>
          <Field label="Password" hint="Leave empty to generate one"><Input value={form.password} onChange={set("password")} minLength={8} placeholder="Min 8 characters" /></Field>
          <Field label="Role"><Select value={form.role} onChange={set("role")} options={ROLES} /></Field>
          <Button type="submit" icon={UserPlus} loading={saving}>Create</Button>
        </form>
      </Card>

      {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : (
        <Card padded={false}>
          <Table rows={data} columns={[
            { key: "name", label: "Name", render: (t) => <b>{t.name}{t._id === me._id ? <span className="text-xs text-gray-400 font-normal"> (you)</span> : null}</b> },
            { key: "email", label: "Email", render: (t) => <span className="text-gray-600">{t.email}</span> },
            { key: "role", label: "Role", render: (t) => <Badge color={ROLE_COLOR[t.role]}><Shield className="w-3 h-3 inline mr-1" />{ROLES.find((r) => r.value === t.role)?.label || t.role}</Badge> },
            { key: "batches", label: "Batches", render: (t) => <span className="text-xs text-gray-600">{(t.batches || []).filter((b) => ["Running", "Upcoming"].includes(b.status)).map((b) => `${b.course?.name || ""} · ${b.name}`).join(", ") || "—"}</span> },
            { key: "lastActive", label: "Last seen", render: lastSeen },
            { key: "a", label: "", className: "text-right whitespace-nowrap", render: (t) => (
              <span className="inline-flex gap-1">
                <Button size="sm" variant="ghost" icon={Pencil} onClick={() => navigate(`/teachers/${t._id}/edit`)} title="Edit" />
                <Button size="sm" variant="ghost" icon={KeyRound} onClick={() => reset(t)} title="New password" />
                {t._id !== me._id && <Button size="sm" variant="ghost" icon={Trash2} className="text-red-600" onClick={() => remove(t)} title="Delete" />}
              </span>
            ) },
          ]} />
        </Card>
      )}
    </div>
  );
}
