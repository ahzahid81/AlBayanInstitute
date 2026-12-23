import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Smartphone, Check, X, Settings2, Search, Receipt, Save, Pencil, Trash2 } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Field, Input, Select, Spinner, ErrorBox, Empty, StatCard, StatusBadge, Badge, Modal, Tabs, useFetch, money, fmtDateTime, errMsg, cx, currentUser } from "../../components/ui";

// bKash / Nagad fee payments that students reported from the portal.
// Check the TrxID in the bKash/Nagad account, then approve (makes a normal
// receipt) or reject with a reason the student will see.

const METHOD_TEXT = { bKash: "text-[#e2136e]", Nagad: "text-[#ec1c24]" };
const itemName = (i) => `${i.feeName}${i.applicableType === "Month" ? ` · ${i.label}` : ""}`;

function Accounts({ onClose, onSaved }) {
  const { data, loading, error } = useFetch("/online-payments/accounts");
  const [a, setA] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { if (data) setA(data.accounts); }, [data]);
  const set = (m, k, v) => setA((x) => ({ ...x, [m]: { ...x[m], [k]: v } }));
  const save = async () => {
    setBusy(true); setErr("");
    try { await api.put("/online-payments/accounts", a); onSaved(); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title="bKash / Nagad numbers" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Save} loading={busy} onClick={save} disabled={!a}>Save</Button></>}>
      {loading || !a ? <Spinner /> : error ? <ErrorBox error={error} /> : (
        <div className="space-y-5">
          <p className="text-sm text-gray-500">Students see these numbers in their portal Fees tab. Turn a method off to hide it.</p>
          {["bKash", "Nagad"].map((m) => (
            <div key={m} className="rounded-xl p-4 ring-1 ring-gray-200 space-y-3">
              <label className="flex items-center justify-between">
                <span className={cx("font-bold", METHOD_TEXT[m])}>{m}</span>
                <span className="flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={!!a[m].enabled} onChange={(e) => set(m, "enabled", e.target.checked)} />Show to students</span>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Number"><Input inputMode="numeric" placeholder="01XXXXXXXXX" value={a[m].number} onChange={(e) => set(m, "number", e.target.value)} /></Field>
                <Field label="Account type"><Select value={a[m].type} onChange={(e) => set(m, "type", e.target.value)} options={data.types} /></Field>
                <Field label="Payment link (optional)" hint="Only if you have a merchant payment link (https://...)" className="sm:col-span-2"><Input placeholder="https://" value={a[m].link} onChange={(e) => set(m, "link", e.target.value)} /></Field>
              </div>
            </div>
          ))}
          {err && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
        </div>
      )}
    </Modal>
  );
}

export default function OnlinePayments() {
  const [status, setStatus] = useState("Pending");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [toast, setToast] = useState(null);
  const [approving, setApproving] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [editing, setEditing] = useState(null);
  const isAdmin = currentUser().role === "admin";
  const [showAccounts, setShowAccounts] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => { const t = setTimeout(() => setQ(search), 300); return () => clearTimeout(t); }, [search]);
  const qs = new URLSearchParams(Object.entries({ status: status === "All" ? "" : status, search: q }).filter(([, v]) => v));
  const { data, loading, error, reload } = useFetch(`/online-payments?${qs}`);
  const s = data?.summary || {};

  const approve = async () => {
    setBusy(true);
    try {
      const r = await api.post(`/online-payments/${approving._id}/approve`, { amount: Number(approving.received) });
      setToast({ message: r.data.message, type: "success" }); setApproving(null); reload();
    } catch (e) { setToast({ message: errMsg(e), type: "error" }); } finally { setBusy(false); }
  };
  const reject = async () => {
    setBusy(true);
    try {
      await api.post(`/online-payments/${rejecting._id}/reject`, { reason: rejecting.reason });
      setToast({ message: "Payment rejected", type: "success" }); setRejecting(null); reload();
    } catch (e) { setToast({ message: errMsg(e), type: "error" }); } finally { setBusy(false); }
  };

  const saveEdit = async () => {
    setBusy(true);
    try {
      const { method, senderNumber, transactionId, note } = editing;
      const r = await api.put(`/online-payments/${editing._id}`, { method, senderNumber, transactionId, note });
      setToast({ message: r.data.message, type: "success" }); setEditing(null); reload();
    } catch (e) { setToast({ message: errMsg(e), type: "error" }); } finally { setBusy(false); }
  };
  const remove = async (r) => {
    if (!window.confirm(`Delete the ${money(r.amount)} payment from ${r.studentName}? The student will no longer see it.`)) return;
    try { const res = await api.delete(`/online-payments/${r._id}`); setToast({ message: res.data.message, type: "success" }); reload(); } catch (e) { setToast({ message: errMsg(e), type: "error" }); }
  };

  return (
    <div>
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={Smartphone} title="Online Payments" subtitle="bKash and Nagad fee payments sent by students from their portal. Check each TrxID, then approve or reject." actions={<Button variant="secondary" icon={Settings2} onClick={() => setShowAccounts(true)}>bKash / Nagad numbers</Button>} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Waiting to check" value={s.Pending?.count || 0} sub={money(s.Pending?.amount)} tone="amber" onClick={() => setStatus("Pending")} />
        <StatCard label="Approved" value={s.Approved?.count || 0} sub={money(s.Approved?.amount)} tone="green" onClick={() => setStatus("Approved")} />
        <StatCard label="Rejected" value={s.Rejected?.count || 0} sub={money(s.Rejected?.amount)} tone="red" onClick={() => setStatus("Rejected")} />
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <Tabs value={status} onChange={setStatus} tabs={["Pending", "Approved", "Rejected", "All"].map((v) => ({ value: v, label: v === "Pending" ? "Waiting" : v }))} />
        <div className="relative ml-auto w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input className="pl-9" placeholder="Student, ID, TrxID or number" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : !data.requests.length ? (
        <Card><Empty icon={Smartphone} title={status === "Pending" ? "Nothing waiting" : "No payments here"} text={status === "Pending" ? "New bKash/Nagad payments from students show up here." : undefined} /></Card>
      ) : (
        <div className="space-y-3">
          {data.requests.map((r) => (
            <Card key={r._id}>
              <div className="flex flex-wrap items-start gap-4">
                <div className="min-w-[11rem]">
                  <p className="font-semibold text-gray-900">{r.studentName}</p>
                  <p className="text-xs text-gray-500">{r.studentId}{r.student?.mobile ? ` · ${r.student.mobile}` : ""}</p>
                  <p className="mt-1 text-xs text-gray-400">{fmtDateTime(r.createdAt)}</p>
                </div>
                <div className="min-w-[12rem]">
                  <p className={cx("font-bold", METHOD_TEXT[r.method])}>{r.method}</p>
                  <p className="text-sm">TrxID <span className="font-mono font-semibold">{r.transactionId}</span></p>
                  <p className="text-sm text-gray-600">From {r.senderNumber}</p>
                </div>
                <div className="flex-1 min-w-[14rem] text-sm">
                  <ul className="text-gray-700">{r.items.map((i, n) => <li key={n} className="flex justify-between gap-3"><span>{itemName(i)} <span className="text-xs text-gray-400">{i.courseName}</span></span><span>{money(i.dueAmount)}</span></li>)}</ul>
                  {r.note && <p className="mt-1 text-xs text-gray-500">Note: {r.note}</p>}
                  {r.status === "Rejected" && <p className="mt-1 text-xs text-red-600">Reason: {r.rejectReason}</p>}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <p className="text-xl font-bold text-gray-900">{money(r.amount)}</p>
                  {r.status === "Pending" ? (
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" icon={X} onClick={() => setRejecting({ ...r, reason: "" })}>Reject</Button>
                      <Button size="sm" variant="success" icon={Check} onClick={() => setApproving({ ...r, received: r.amount })}>Approve</Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <StatusBadge status={r.status} />
                      {r.payment && <Link to={`/payment/receipt/${r.payment}`} className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600"><Receipt className="w-4 h-4" />{r.receiptNo}</Link>}
                    </div>
                  )}
                  {isAdmin && r.status !== "Approved" && (
                    <div className="flex gap-1">
                      {r.status === "Pending" && <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing({ ...r, note: r.note || "" })}>Edit</Button>}
                      <Button size="sm" variant="ghost" icon={Trash2} className="text-red-500" onClick={() => remove(r)}>Delete</Button>
                    </div>
                  )}
                  {r.reviewedBy?.name && <p className="text-xs text-gray-400">by {r.reviewedBy.name}</p>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {approving && (
        <Modal open onClose={() => setApproving(null)} title="Approve payment" footer={<><Button variant="secondary" onClick={() => setApproving(null)}>Cancel</Button><Button variant="success" icon={Check} loading={busy} onClick={approve}>Approve and make receipt</Button></>}>
          <div className="space-y-4 text-sm">
            <p>Check that <b>{money(approving.amount)}</b> from <b>{approving.senderNumber}</b> with TrxID <span className="font-mono font-semibold">{approving.transactionId}</span> arrived in your {approving.method} account.</p>
            <Field label="Amount received (৳)" hint="Change this only if a different amount arrived. It is applied to the fees in order."><Input type="number" min="1" value={approving.received} onChange={(e) => setApproving((x) => ({ ...x, received: e.target.value }))} /></Field>
            <div className="rounded-xl bg-gray-50 p-3"><ul>{approving.items.map((i, n) => <li key={n} className="flex justify-between"><span>{itemName(i)}</span><span>{money(i.dueAmount)}</span></li>)}</ul></div>
            {Number(approving.received) > approving.amount && <Badge color="amber">More than the fees selected; only {money(approving.amount)} will be recorded.</Badge>}
          </div>
        </Modal>
      )}

      {editing && (
        <Modal open onClose={() => setEditing(null)} title="Edit payment" footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button icon={Save} loading={busy} onClick={saveEdit}>Save</Button></>}>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Method"><Select value={editing.method} onChange={(e) => setEditing((x) => ({ ...x, method: e.target.value }))} options={["bKash", "Nagad"]} /></Field>
            <Field label="Sent from"><Input inputMode="numeric" value={editing.senderNumber} onChange={(e) => setEditing((x) => ({ ...x, senderNumber: e.target.value }))} /></Field>
            <Field label="TrxID"><Input value={editing.transactionId} onChange={(e) => setEditing((x) => ({ ...x, transactionId: e.target.value }))} /></Field>
            <Field label="Note"><Input value={editing.note} onChange={(e) => setEditing((x) => ({ ...x, note: e.target.value }))} /></Field>
          </div>
          <p className="mt-3 text-xs text-gray-500">The amount can be corrected when you approve the payment.</p>
        </Modal>
      )}

      {rejecting && (
        <Modal open onClose={() => setRejecting(null)} title="Reject payment" footer={<><Button variant="secondary" onClick={() => setRejecting(null)}>Cancel</Button><Button variant="danger" icon={X} loading={busy} onClick={reject} disabled={!rejecting.reason.trim()}>Reject</Button></>}>
          <Field label="Reason (the student will see this)" required><Input autoFocus placeholder="e.g. TrxID not found in our bKash account" value={rejecting.reason} onChange={(e) => setRejecting((x) => ({ ...x, reason: e.target.value }))} /></Field>
        </Modal>
      )}

      {showAccounts && <Accounts onClose={() => setShowAccounts(false)} onSaved={() => { setShowAccounts(false); setToast({ message: "Numbers saved", type: "success" }); }} />}
    </div>
  );
}
