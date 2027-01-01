import { useEffect, useState } from "react";
import { Settings, Save, Plus, Trash2, Building2, Pencil, Globe, ExternalLink, Mail, Send } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { invalidate } from "../../services/resources";
import { Modal, PageHeader, Card, Button, Field, Input, Select, Spinner, Tabs, useFetch, errMsg, fmtDateTime } from "../../components/ui";

const PROFILE = [
  ["instituteName", "Institute name (English)"], ["instituteNameBn", "Institute name (Bangla)"], ["tagline", "Tagline"],
  ["phone", "Phone"], ["email", "Email"], ["website", "Website"], ["facebook", "Facebook page"],
  ["address", "Address (English)"], ["addressBn", "Address (Bangla)"],
];
const LISTS = [
  ["paymentMethods", "Payment accounts", "Where money is received or kept: Cash, bKash, Bank... Each one is an account in the statement."],
  ["incomeCategories", "Income categories", "Income that is not a student fee: Book Sales, Donation, Event..."],
  ["expenseCategories", "Expense categories", "Salary, Rent, Utilities, Printing, Courier..."],
  ["academicSessions", "Sessions", "Labels used on finance records and exams, e.g. 2026."],
];

function ListEditor({ k, title, help, items, onChange, onToast }) {
  const [value, setValue] = useState("");
  const add = async () => {
    if (!value.trim()) return;
    try { const r = await api.post(`/settings/${k}`, { name: value.trim() }); onChange(r.data); setValue(""); } catch (e) { onToast({ message: errMsg(e), type: "error" }); }
  };
  const remove = async (i) => {
    if (!window.confirm(`Remove "${items[i]}"?`)) return;
    try { const r = await api.delete(`/settings/${k}/${i}`); onChange(r.data); } catch (e) { onToast({ message: errMsg(e), type: "error" }); }
  };
  // An account cannot be renamed: receipts and balances are tied to its name.
  const canRename = (x) => k !== "paymentMethods" && !(k === "incomeCategories" && x === "Book Sales");
  const rename = async (i) => {
    const name = window.prompt(k === "academicSessions" ? "New name (records already saved keep the old one):" : "New name (saved records change too):", items[i])?.trim();
    if (!name || name === items[i]) return;
    try { const r = await api.put(`/settings/${k}/${i}`, { name }); onChange(r.data); } catch (e) { onToast({ message: errMsg(e), type: "error" }); }
  };
  return (
    <Card title={title}>
      <p className="text-sm text-gray-500 mb-4">{help}</p>
      <div className="flex gap-2 mb-4"><Input value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Add new" /><Button icon={Plus} onClick={add}>Add</Button></div>
      <div className="flex flex-wrap gap-2">
        {(items || []).map((x, i) => (
          <span key={x} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-sm">{x}{canRename(x) && <button onClick={() => rename(i)} title="Rename" className="text-gray-400 hover:text-indigo-600"><Pencil className="w-3.5 h-3.5" /></button>}<button onClick={() => remove(i)} className="text-gray-400 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button></span>
        ))}
      </div>
    </Card>
  );
}

// One button that changes the wording of the whole public website.
function WebsiteMode({ online, onChange, onToast }) {
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      const r = await api.put("/settings", { websiteOnline: !online });
      if ((r.data.websiteOnline === true) === online) throw new Error("The website mode was not saved. Please try again in a few minutes.");
      onChange(r.data);
      setAsking(false);
      onToast({ message: online ? "The website now says in person, fully online soon" : "The website is now fully online", type: "success" });
    } catch (e) { setAsking(false); onToast({ message: errMsg(e), type: "error" }); } finally { setSaving(false); }
  };
  return (
    <Card className="mb-5" title={<span className="inline-flex items-center gap-2"><Globe className="w-4 h-4" /> Website mode</span>}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-bold text-gray-900 flex items-center gap-2"><span className={`w-2.5 h-2.5 rounded-full ${online ? "bg-emerald-500" : "bg-amber-400"}`} />{online ? "Fully online institute" : "In person now, fully online soon"}</p>
          <p className="text-sm text-gray-500 mt-1">{online ? "Every visitor sees Al Bayan as a fully online institute." : "Every visitor sees that classes are in person now and will soon be online."} <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline whitespace-nowrap">View website <ExternalLink className="w-3.5 h-3.5" /></a></p>
        </div>
        <Button className="flex-shrink-0" variant={online ? "secondary" : "primary"} icon={Globe} onClick={() => setAsking(true)}>{online ? "Change back to in person" : "Make website online"}</Button>
      </div>
      <Modal open={asking} onClose={() => setAsking(false)} title={online ? "Change back to in person?" : "Make the whole website online?"} footer={<><Button variant="secondary" onClick={() => setAsking(false)}>Cancel</Button><Button loading={saving} onClick={save}>{online ? "Change back" : "Make online"}</Button></>}>
        <p className="text-sm text-gray-600">{online ? "The public website will say that classes are in person now and will soon be fully online." : "The public website will say that Al Bayan is a fully online institute, and every course will show an Online tag."} Students, courses, batches and fees do not change. You can switch back at any time.</p>
      </Modal>
    </Card>
  );
}

// Emails to the office about new website requests. The sending Gmail itself is set on the server.
function EmailAlerts({ onToast }) {
  const { data, loading, error, setData } = useFetch("/alerts");
  const [typed, setTyped] = useState(null);
  const [busy, setBusy] = useState("");
  const saved = (data?.recipients || []).join(", ");
  const value = typed ?? saved;
  const run = async (name, call, message) => {
    setBusy(name);
    try { const r = await call(); setData(r.data); onToast({ message, type: "success" }); return true; } catch (e) { onToast({ message: errMsg(e), type: "error" }); return false; } finally { setBusy(""); }
  };
  const save = async () => { if (await run("save", () => api.put("/alerts", { recipients: value }), "Alert addresses saved")) setTyped(null); };
  const toggle = () => run("toggle", () => api.put("/alerts", { enabled: !data.enabled }), data.enabled ? "Email alerts are off" : "Email alerts are on");
  const test = () => run("test", () => api.post("/alerts/test"), "Test email sent. Please check the inbox.");
  if (loading && !data) return null;
  const on = data?.ready && data.enabled;
  return (
    <Card className="mb-5" title={<span className="inline-flex items-center gap-2"><Mail className="w-4 h-4" /> Email alerts</span>}>
      {!data ? <p className="text-sm text-red-600">{error}</p> : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="font-bold text-gray-900 flex items-center gap-2"><span className={`w-2.5 h-2.5 rounded-full ${on ? "bg-emerald-500" : "bg-amber-400"}`} />{!data.ready ? "Not set up yet" : on ? "On" : "Off"}</p>
              <p className="text-sm text-gray-500 mt-1">{data.ready ? `An email for every new student sign-up, enrollment request and book order, sent from ${data.sender}.` : "Add ALERT_EMAIL_USER and ALERT_EMAIL_PASSWORD to the server project in Vercel, then redeploy it."}</p>
            </div>
            {data.ready && <Button className="flex-shrink-0" variant="secondary" loading={busy === "toggle"} onClick={toggle}>{data.enabled ? "Turn off" : "Turn on"}</Button>}
          </div>
          <div className="mt-4">
            <Field label="Send alerts to"><Input value={value} onChange={(e) => setTyped(e.target.value)} placeholder={data.sender || "office@example.com"} /></Field>
            <p className="text-xs text-gray-500 mt-1.5">Up to 5 addresses, with a comma between them. Leave it empty to use the sending Gmail itself.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-4">
            <Button icon={Save} loading={busy === "save"} disabled={value === saved} onClick={save}>Save</Button>
            {data.ready && <Button variant="secondary" icon={Send} loading={busy === "test"} disabled={value !== saved} onClick={test}>Send a test email</Button>}
            {data.lastError ? <span className="text-sm text-red-600">Last email failed {fmtDateTime(data.lastErrorAt)}: {data.lastError}</span> : data.lastSentAt && <span className="text-sm text-gray-500">Last email sent {fmtDateTime(data.lastSentAt)}</span>}
          </div>
        </>
      )}
    </Card>
  );
}

export default function SystemSettings() {
  const [tab, setTab] = useState("profile");
  const [toast, setToast] = useState(null);
  const [profile, setProfile] = useState({});
  const [saving, setSaving] = useState(false);
  const { data, loading, setData } = useFetch("/settings");
  useEffect(() => { if (data) setProfile(Object.fromEntries([...PROFILE.map(([k]) => [k, data[k] || ""]), ["currentSession", data.currentSession || ""]])); }, [data]);

  const update = (s) => { setData(s); invalidate.settings(); };
  const saveProfile = async () => {
    setSaving(true);
    try { const r = await api.put("/settings", profile); update(r.data); setToast({ message: "Settings saved", type: "success" }); } catch (e) { setToast({ message: errMsg(e), type: "error" }); } finally { setSaving(false); }
  };

  if (loading || !data) return <Spinner />;
  return (
    <div className="max-w-5xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={Settings} title="System Settings" subtitle="Institute profile (used on receipts, labels and the website) and the lists used across the system." />
      <WebsiteMode online={data.websiteOnline === true} onChange={update} onToast={setToast} />
      <EmailAlerts onToast={setToast} />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} tabs={[{ value: "profile", label: "Institute profile" }, { value: "lists", label: "Accounts and categories" }]} /></div>
      {tab === "profile" ? (
        <Card title={<span className="inline-flex items-center gap-2"><Building2 className="w-4 h-4" /> Institute</span>}>
          <div className="grid sm:grid-cols-2 gap-4">
            {PROFILE.map(([k, label]) => (
              <Field key={k} label={label} className={k.startsWith("address") ? "sm:col-span-2" : ""}><Input value={profile[k] || ""} onChange={(e) => setProfile((p) => ({ ...p, [k]: e.target.value }))} /></Field>
            ))}
            <Field label="Current session"><Select value={profile.currentSession} onChange={(e) => setProfile((p) => ({ ...p, currentSession: e.target.value }))} options={data.academicSessions || []} /></Field>
          </div>
          <Button className="mt-5" icon={Save} loading={saving} onClick={saveProfile}>Save</Button>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {LISTS.map(([k, title, help]) => <ListEditor key={k} k={k} title={title} help={help} items={data[k]} onChange={update} onToast={setToast} />)}
        </div>
      )}
    </div>
  );
}
