import { useState } from "react";
import { KeyRound, CheckCircle2 } from "lucide-react";
import studentApi from "../services/studentApi";
import { Card, Button, Field, Input, errMsg } from "./ui";

const EMPTY = { currentPassword: "", newPassword: "", again: "" };

// A signed-in student changes their own password. The office still resets a
// forgotten one.
export default function ChangePassword() {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setError(""); };
  const toggle = () => { setOpen((o) => !o); setF(EMPTY); setError(""); setSaved(""); };

  const submit = async (e) => {
    e.preventDefault();
    if (f.newPassword.length < 6) return setError("New password must be at least 6 characters. / নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
    if (f.newPassword !== f.again) return setError("The two new passwords do not match. / নতুন পাসওয়ার্ড দুটি মিলছে না।");
    setBusy(true);
    setError("");
    try {
      const r = await studentApi.post("/student-portal/password", { currentPassword: f.currentPassword, newPassword: f.newPassword });
      localStorage.setItem("studentToken", r.data.token);
      setSaved(r.data.message);
      setF(EMPTY);
      setOpen(false);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Password / পাসওয়ার্ড" actions={<button type="button" onClick={toggle} className="text-sm font-semibold text-indigo-600">{open ? "Cancel / বাতিল" : "Change password / বদলান"}</button>}>
      {open ? (
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Current password / বর্তমান পাসওয়ার্ড" required><Input type="password" autoComplete="current-password" required value={f.currentPassword} onChange={set("currentPassword")} /></Field>
            <Field label="New password / নতুন পাসওয়ার্ড" required hint="At least 6 characters / কমপক্ষে ৬ অক্ষর"><Input type="password" autoComplete="new-password" required maxLength={100} value={f.newPassword} onChange={set("newPassword")} /></Field>
            <Field label="New password again / আবার লিখুন" required><Input type="password" autoComplete="new-password" required maxLength={100} value={f.again} onChange={set("again")} /></Field>
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <Button type="submit" icon={KeyRound} loading={busy}>Save password / সংরক্ষণ করুন</Button>
        </form>
      ) : saved ? (
        <p role="status" className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 className="w-4 h-4 flex-shrink-0" />{saved}</p>
      ) : (
        <p className="text-sm text-gray-500">You can change your password here. If you forgot it, ask the office. / এখানে পাসওয়ার্ড বদলানো যাবে। ভুলে গেলে অফিসে যোগাযোগ করুন।</p>
      )}
    </Card>
  );
}
