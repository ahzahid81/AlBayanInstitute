import { useState } from "react";
import { Link } from "react-router-dom";
import { UserCheck, Check, X, Phone, Mail, MapPin, Link2, Copy, Pencil, Trash2 } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Badge, Spinner, Empty, ErrorBox, Tabs, useFetch, fmtDate, fmtDateTime, errMsg, fileUrl } from "../../components/ui";

// Accounts students made on the website. They can sign in only after an admin approves them,
// and they appear in the student lists only once approved.
const TABS = [
  { value: "Pending", label: "Waiting" },
  { value: "Approved", label: "Approved" },
  { value: "Rejected", label: "Not approved" },
];

function Row({ label, value }) {
  if (!value) return null;
  return (
    <div className="text-sm">
      <span className="text-gray-400">{label}: </span>
      <span className="text-gray-700">{value}</span>
    </div>
  );
}

export default function SignupRequests() {
  const [tab, setTab] = useState("Pending");
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState("");
  const { data, loading, error, reload } = useFetch(`/students/signups/list?approval=${tab}`, { initial: { students: [], counts: {} } });
  const list = data?.students || [];
  const counts = data?.counts || {};
  // The sign-up page is not linked anywhere on the website: the admin shares this link in groups.
  const signupLink = `${window.location.origin}/student-register`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(signupLink);
      setToast({ message: "Sign-up link copied. Paste it in your group.", type: "success" });
    } catch {
      window.prompt("Copy this link:", signupLink);
    }
  };

  const decide = async (s, action) => {
    if (action === "reject" && !window.confirm(`Mark ${s.name} as not a student? They will not be able to sign in.`)) return;
    setBusy(s._id + action);
    try {
      const res = await api.put(`/students/signups/${s._id}/${action}`);
      setToast({ message: res.data.message, type: "success" });
      reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    } finally {
      setBusy("");
    }
  };

  const remove = async (s) => {
    if (!window.confirm(`Delete the sign-up of ${s.name} (${s.studentId})? This cannot be undone.`)) return;
    setBusy(s._id + "delete");
    try {
      await api.delete(`/students/${s._id}`);
      setToast({ message: "Sign-up deleted", type: "success" });
      reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={UserCheck} title="Student Sign-ups" subtitle="Accounts made on the website. Approve real students so they can sign in. Others stay out of the student list." />
      <Card className="mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <Link2 className="w-5 h-5 text-indigo-600 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900">Student sign-up link</p>
            <p className="text-xs text-gray-500">Share this in your student groups. It is not shown on the website. New accounts wait here for your approval.</p>
            <p className="text-sm font-mono text-indigo-700 mt-1 break-all">{signupLink}</p>
          </div>
          <Button icon={Copy} onClick={copyLink}>Copy link</Button>
        </div>
      </Card>
      <div className="mb-5"><Tabs value={tab} onChange={setTab} tabs={TABS.map((t) => ({ ...t, count: counts[t.value] || 0 }))} /></div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Spinner /> : list.length === 0 ? (
        <Card><Empty icon={UserCheck} title={tab === "Pending" ? "No sign-ups waiting" : "Nothing here"} /></Card>
      ) : (
        <div className="space-y-3">
          {list.map((s) => (
            <Card key={s._id}>
              <div className="flex flex-col md:flex-row gap-5">
                <a href={fileUrl(s.photo)} target="_blank" rel="noreferrer" className="shrink-0 self-start">
                  {s.photo ? (
                    <img src={fileUrl(s.photo)} alt={s.name} className="w-24 h-24 rounded-2xl object-cover ring-1 ring-gray-100" />
                  ) : (
                    <div className="w-24 h-24 rounded-2xl bg-gray-100" />
                  )}
                </a>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-gray-900">{s.name}</h3>
                    {s.nameBn && <span className="text-gray-500">{s.nameBn}</span>}
                    <span className="font-mono text-xs text-gray-500">{s.studentId}</span>
                    {tab === "Approved" && <Badge color="green">Student</Badge>}
                    {tab === "Rejected" && <Badge color="red">Not a student</Badge>}
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    <span className="font-semibold text-indigo-700">{s.signupCourse?.name || "No course"}</span>
                    {s.signupCourseStatus && <> · {s.signupCourseStatus === "Studying" ? "Studies it now" : "Wants to study it"}</>}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500 mt-2">
                    <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{s.mobile}</span>
                    {s.email && <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{s.email}</span>}
                    {s.presentAddress && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{s.presentAddress}</span>}
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1 mt-3">
                    <Row label="Gender" value={s.gender} />
                    <Row label="Date of birth" value={s.dateOfBirth ? fmtDate(s.dateOfBirth) : ""} />
                    <Row label="Father" value={s.fatherName} />
                    <Row label="Mother" value={s.motherName} />
                    <Row label="Guardian" value={[s.guardianName, s.guardianRelation].filter(Boolean).join(", ")} />
                    <Row label="Guardian mobile" value={s.guardianMobile} />
                    <Row label="Occupation" value={s.occupation} />
                    <Row label="Education" value={s.education} />
                  </div>
                  <p className="text-xs text-gray-400 mt-3">
                    Signed up {fmtDateTime(s.createdAt)}
                    {s.approvalAt && <> · {tab === "Approved" ? "Approved" : "Marked"} {fmtDateTime(s.approvalAt)}{s.approvalBy?.name ? ` by ${s.approvalBy.name}` : ""}</>}
                    {tab === "Approved" && <> · <Link className="text-indigo-600 font-semibold" to={`/students/${s._id}`}>Open profile</Link></>}
                  </p>
                </div>
                <div className="flex md:flex-col gap-2 shrink-0">
                  {tab !== "Approved" && (
                    <Button icon={Check} loading={busy === s._id + "approve"} onClick={() => decide(s, "approve")}>Approve</Button>
                  )}
                  {tab !== "Rejected" && (
                    <Button variant="secondary" icon={X} loading={busy === s._id + "reject"} onClick={() => decide(s, "reject")}>Not a student</Button>
                  )}
                  <Link to={`/students/${s._id}/edit`}><Button className="w-full" variant="ghost" icon={Pencil}>Edit</Button></Link>
                  {tab !== "Approved" && <Button variant="ghost" icon={Trash2} className="text-red-500" loading={busy === s._id + "delete"} onClick={() => remove(s)}>Delete</Button>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
