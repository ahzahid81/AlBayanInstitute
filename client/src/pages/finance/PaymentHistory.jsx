import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Receipt, Search, Ban, Download, Pencil, Save } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Input, Select, Spinner, ErrorBox, Table, StatCard, StatusBadge, useFetch, useCoursesAndBatches, CourseBatchFilter, Modal, Field, money, fmtDate, errMsg, toInputDate, currentUser } from "../../components/ui";

const firstOfMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`; };

export default function PaymentHistory() {
  const [f, setF] = useState({ course: "", batch: "", paymentMethod: "", status: "", from: firstOfMonth(), to: "", search: "" });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState(null);
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const isAdmin = currentUser().role === "admin";
  const { courses, batches } = useCoursesAndBatches();
  const settings = useFetch("/settings");

  useEffect(() => { const t = setTimeout(() => { setF((x) => ({ ...x, search })); setPage(1); }, 300); return () => clearTimeout(t); }, [search]);
  const qs = new URLSearchParams(Object.entries({ ...f, page, limit: 50 }).filter(([, v]) => v !== "" && v !== null));
  const { data, loading, error, reload } = useFetch(`/payments/all?${qs}`);
  const set = (patch) => { setF((x) => ({ ...x, ...patch })); setPage(1); };

  const cancel = async (p) => {
    const reason = window.prompt(`Cancel receipt ${p.receiptNo}? The fees become due again. Reason:`);
    if (reason === null) return;
    try { await api.patch(`/payments/${p._id}/cancel`, { reason }); setToast({ message: "Receipt canceled", type: "success" }); reload(); } catch (e) { setToast({ message: errMsg(e), type: "error" }); }
  };

  const openEdit = (p) => setEdit({ _id: p._id, receiptNo: p.receiptNo, was: p, receiveDate: toInputDate(p.receiveDate), paymentMethod: p.paymentMethod || "", senderNumber: p.senderNumber || "", transactionId: p.transactionId || "", manualReceiptNo: p.manualReceiptNo || "", remarks: p.remarks || "" });
  const saveEdit = async () => {
    setBusy(true);
    try {
      // Send only what changed, so the time of an unchanged date is kept.
      const was = { ...edit.was, receiveDate: toInputDate(edit.was.receiveDate) };
      const body = Object.fromEntries(["receiveDate", "paymentMethod", "senderNumber", "transactionId", "manualReceiptNo", "remarks"].filter((k) => edit[k] !== (was[k] || "")).map((k) => [k, edit[k]]));
      if (Object.keys(body).length) await api.put(`/payments/${edit._id}`, body);
      setToast({ message: "Receipt saved", type: "success" });
      setEdit(null);
      reload();
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = () => {
    const rows = [["Receipt", "Date", "Student ID", "Student", "Course", "For", "Method", "TrxID", "Discount", "Paid", "Status"], ...(data?.payments || []).map((p) => [p.receiptNo, fmtDate(p.receiveDate), p.studentId, p.studentName, p.courseSummary, p.feeDetails, p.paymentMethod, p.transactionId, p.totalDiscount, p.paidAmount, p.paymentStatus || (p.isVoided ? "Cancelled" : "Paid")])];
    const csv = rows.map((r) => r.map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
    a.download = "payments.csv";
    a.click();
  };

  const pages = Math.max(1, Math.ceil((data?.total || 0) / 50));

  return (
    <div className="max-w-7xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={Receipt} title="Payment History" subtitle="Every fee receipt, by course, batch, method or date." actions={<Button variant="secondary" icon={Download} onClick={exportCsv}>Export page</Button>} />
      <Card className="mb-5">
        <div className="grid lg:grid-cols-4 gap-3">
          <div className="lg:col-span-2"><CourseBatchFilter course={f.course} batch={f.batch} courses={courses} batches={batches} onChange={set} /></div>
          <Select value={f.paymentMethod} onChange={(e) => set({ paymentMethod: e.target.value })} placeholder="Any method" options={settings.data?.paymentMethods || []} />
          <Select value={f.status} onChange={(e) => set({ status: e.target.value })} placeholder="Valid receipts" options={[{ value: "Cancelled", label: "Canceled receipts" }]} />
          <Input type="date" value={f.from} onChange={(e) => set({ from: e.target.value })} />
          <Input type="date" value={f.to} onChange={(e) => set({ to: e.target.value })} />
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Receipt no, student name or ID" />
          </div>
        </div>
      </Card>
      <div className="grid sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Receipts" value={data?.total ?? "—"} />
        <StatCard label="Collected" value={money(data?.totals?.paid)} tone="green" />
        <StatCard label="Discount given" value={money(data?.totals?.discount)} tone="amber" />
      </div>
      <ErrorBox error={error} onRetry={reload} />
      <Card padded={false}>
        {loading ? <Spinner /> : (
          <Table rows={data?.payments || []}
            columns={[
              { key: "receiptNo", label: "Receipt", render: (p) => <Link className="font-mono text-xs text-indigo-600 font-semibold" to={`/payment/receipt/${p._id}`}>{p.receiptNo}</Link> },
              { key: "receiveDate", label: "Date", render: (p) => fmtDate(p.receiveDate) },
              { key: "student", label: "Student", render: (p) => <Link to={`/students/${p.student}`}><p className="font-semibold">{p.studentName}</p><p className="text-xs text-gray-400 font-mono">{p.studentId}</p></Link> },
              { key: "feeDetails", label: "For", render: (p) => <p className="text-xs text-gray-600 max-w-xs">{p.feeDetails}</p> },
              { key: "paymentMethod", label: "Method", render: (p) => <span>{p.paymentMethod}{p.transactionId && <span className="block text-xs text-gray-400">{p.transactionId}</span>}</span> },
              { key: "paidAmount", label: "Paid", className: "text-right", render: (p) => <b>{money(p.paidAmount)}</b> },
              { key: "s", label: "", render: (p) => p.isVoided ? <StatusBadge status="Cancelled" /> : null },
              { key: "a", label: "", className: "text-right", render: (p) => !p.isVoided && <div className="flex justify-end gap-1">{isAdmin && <Button size="sm" variant="ghost" icon={Pencil} title="Edit receipt" onClick={() => openEdit(p)} />}<Button size="sm" variant="ghost" icon={Ban} className="text-red-500" title="Cancel receipt" onClick={() => cancel(p)} /></div> },
            ]} />
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 text-sm">
            <span className="text-gray-500">Page {page} of {pages}</span>
            <div className="flex gap-2"><Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button size="sm" variant="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button></div>
          </div>
        )}
      </Card>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={`Edit receipt ${edit?.receiptNo || ""}`}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button icon={Save} loading={busy} onClick={saveEdit}>Save</Button></>}>
        {edit && <div className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Date"><Input type="date" required value={edit.receiveDate} onChange={(e) => e.target.value && setEdit((x) => ({ ...x, receiveDate: e.target.value }))} /></Field>
            <Field label="Method"><Select value={edit.paymentMethod} onChange={(e) => setEdit((x) => ({ ...x, paymentMethod: e.target.value }))} options={[...new Set([edit.was.paymentMethod, ...(settings.data?.paymentMethods || [])].filter(Boolean))]} /></Field>
            <Field label="Sender number"><Input value={edit.senderNumber} onChange={(e) => setEdit((x) => ({ ...x, senderNumber: e.target.value }))} /></Field>
            <Field label="TrxID"><Input value={edit.transactionId} onChange={(e) => setEdit((x) => ({ ...x, transactionId: e.target.value }))} /></Field>
            <Field label="Manual receipt no."><Input value={edit.manualReceiptNo} onChange={(e) => setEdit((x) => ({ ...x, manualReceiptNo: e.target.value }))} /></Field>
            <Field label="Remarks"><Input value={edit.remarks} onChange={(e) => setEdit((x) => ({ ...x, remarks: e.target.value }))} /></Field>
          </div>
          <p className="text-xs text-gray-500">To change the amount or the fees, cancel this receipt and collect the payment again.</p>
        </div>}
      </Modal>
    </div>
  );
}
