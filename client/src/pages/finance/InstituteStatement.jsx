import { useState } from "react";
import { Landmark, Plus, Minus, ArrowRightLeft, Download, Printer, Trash2, Pencil, RotateCcw, Save } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Modal, Field, Input, Select, Spinner, ErrorBox, Tabs, Table, StatCard, Badge, useFetch, useCoursesAndBatches, money, fmtDate, errMsg, todayStr, toInputDate, currentUser } from "../../components/ui";
import { thisMonth, monthName, entryDate, monthOfDate } from "../../lib/months";
import { MonthSummary, CopyCostsModal } from "./MonthRecord";

const EMPTY_TX = { account: "Cash", category: "", description: "", amount: "", date: todayStr(), course: "", batch: "", party: "", voucher: "" };

export default function InstituteStatement() {
  const isAdmin = currentUser().role === "admin";
  const [tab, setTab] = useState("expense");
  const [toast, setToast] = useState(null);
  const [tx, setTx] = useState(null); // { kind: "income"|"expense", ...fields }
  const [transfer, setTransfer] = useState(null);
  const [reset, setReset] = useState(null);
  const [range, setRange] = useState({ from: "", to: todayStr() });
  const [printData, setPrintData] = useState(null);
  const [busy, setBusy] = useState(false);
  const { data, loading, error, reload } = useFetch("/statement");
  const [month, setMonth] = useState(thisMonth);
  const [copying, setCopying] = useState(false);
  const rec = useFetch(`/statement/month?month=${month}`);
  const record = rec.data?.month === month ? rec.data : null;
  const { courses, batches } = useCoursesAndBatches();
  const refresh = () => { reload(); rec.reload(); };
  const say = (message, type = "success") => setToast({ message, type });
  const methods = data?.paymentMethods || ["Cash"];

  const openTx = (kind, row) => setTx(row ? {
    kind, _id: row._id, account: row.account, category: row.category, description: row.description || "", amount: row.amount, date: toInputDate(row.date),
    course: row.course?._id || "", batch: row.batch?._id || "", party: kind === "income" ? row.receivedFrom || "" : row.paidTo || "", voucher: kind === "income" ? row.voucherNo || "" : row.supportingVoucher || "",
  } : { kind, ...EMPTY_TX, date: entryDate(month), category: (kind === "income" ? data?.incomeCategories : data?.expenseCategories)?.[0] || "" });

  const saveTx = async () => {
    setBusy(true);
    try {
      const body = { account: tx.account, category: tx.category, description: tx.description, amount: tx.amount, date: tx.date, course: tx.course || null, batch: tx.batch || null };
      if (tx.kind === "income") Object.assign(body, { receivedFrom: tx.party, voucherNo: tx.voucher });
      else Object.assign(body, { paidTo: tx.party, supportingVoucher: tx.voucher });
      // The office may only add the voucher number to a saved expense.
      const voucherOnly = tx._id && tx.kind === "expense" && !isAdmin;
      if (voucherOnly) await api.put(`/statement/expense/${tx._id}`, { supportingVoucher: tx.voucher });
      else if (tx._id) await api.put(`/statement/${tx.kind}/${tx._id}`, body);
      else await api.post(`/statement/${tx.kind}`, body);
      say(tx.kind === "income" ? "Income saved" : "Expense saved");
      setTx(null);
      if (tx.date) setMonth(monthOfDate(tx.date));
      refresh();
    } catch (e) {
      say(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const removeTx = async (kind, row) => {
    if (!window.confirm(`Delete this ${kind} of ${money(row.amount)}?`)) return;
    try { await api.delete(`/statement/${kind}/${row._id}`); refresh(); } catch (e) { say(errMsg(e), "error"); }
  };

  const saveTransfer = async () => {
    setBusy(true);
    try { await (transfer._id ? api.put(`/statement/fund-transfer/${transfer._id}`, transfer) : api.post("/statement/fund-transfer", transfer)); say("Transfer saved"); setTransfer(null); refresh(); } catch (e) { say(errMsg(e), "error"); } finally { setBusy(false); }
  };
  const removeTransfer = async (t) => {
    if (!window.confirm("Delete this transfer?")) return;
    try { await api.delete(`/statement/fund-transfer/${t._id}`); refresh(); } catch (e) { say(errMsg(e), "error"); }
  };

  const doReset = async () => {
    setBusy(true);
    try { const r = await api.post("/statement/reset", reset); say(r.data.message); setReset(null); reload(); } catch (e) { say(errMsg(e), "error"); } finally { setBusy(false); }
  };

  const downloadCsv = async () => {
    try {
      const r = await api.get(`/statement/export?from=${range.from}&to=${range.to}`, { responseType: "blob" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(r.data);
      a.download = `statement-${range.from || "start"}-${range.to}.csv`;
      a.click();
    } catch (e) { say(errMsg(e), "error"); }
  };
  const openPrint = async () => {
    try { const r = await api.get(`/statement/export-json?from=${range.from}&to=${range.to}`); setPrintData(r.data); setTimeout(() => window.print(), 300); } catch (e) { say(errMsg(e), "error"); }
  };

  if (printData) {
    return (
      <div className="bg-white p-6 text-sm">
        <div className="flex gap-2 mb-4 print:hidden"><Button variant="secondary" onClick={() => setPrintData(null)}>Back</Button><Button icon={Printer} onClick={() => window.print()}>Print</Button></div>
        <h1 className="text-xl font-bold text-center">Al Bayan Institute — Statement</h1>
        <p className="text-center text-gray-600 mb-4">{fmtDate(printData.fromDate)} to {fmtDate(printData.toDate)}</p>
        <table className="w-full border border-gray-300 text-xs">
          <thead className="bg-gray-100"><tr>{["Date", "Type", "Description", "From", "To", "Amount", "Charge", "Balance"].map((h) => <th key={h} className="border border-gray-300 px-2 py-1 text-left">{h}</th>)}</tr></thead>
          <tbody>{printData.rows.map((r, i) => <tr key={i} className={r.type === "CLOSING" ? "font-bold bg-gray-50" : ""}>{["date", "type", "description", "from", "to", "amount", "charge", "balance"].map((k) => <td key={k} className="border border-gray-200 px-2 py-1">{typeof r[k] === "number" ? r[k].toLocaleString() : r[k]}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
  }

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const t = data.totals || {};
  const courseName = (row) => [row.course?.name, row.batch?.name].filter(Boolean).join(" · ");
  const none = (what) => <p className="px-5 py-10 text-center text-sm text-gray-500">{record ? `No ${what} in ${monthName(month)}.` : rec.error || "Loading..."}</p>;
  const locked = !!tx?._id && tx.kind === "expense" && !isAdmin;
  const batchOpts = batches.filter((b) => !tx?.course || b.course?._id === tx.course);

  return (
    <div className="max-w-7xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={Landmark} title="Institute Statement" subtitle={`One account book for the whole institute. ${data.period?.periodStart && new Date(data.period.periodStart).getFullYear() > 2000 ? `Counting since ${fmtDate(data.period.periodStart)}.` : "Counting from the first record."}`}
        actions={<>
          <Button variant="success" icon={Plus} onClick={() => openTx("income")}>Income</Button>
          <Button variant="danger" icon={Minus} onClick={() => openTx("expense")}>Expense</Button>
          <Button variant="secondary" icon={ArrowRightLeft} onClick={() => setTransfer({ fromAccount: "Cash", toAccount: methods.find((m) => m !== "Cash") || "Cash", amount: "", charge: "", note: "", date: todayStr() })}>Transfer</Button>
        </>} />

      <MonthSummary month={month} onMonth={setMonth} data={rec.data} loading={rec.loading} error={rec.error} onRetry={rec.reload} onCopy={() => setCopying(true)} />

      <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={[{ value: "expense", label: "Expenses", count: record?.expenses.length }, { value: "income", label: "Other income", count: record?.incomes.length }, { value: "fees", label: "Fee receipts", count: record?.payments.length }, { value: "transfers", label: "Transfers" }, { value: "history", label: "Closed periods" }]} /></div>
      <Card padded={false} className="mb-8">
        {tab === "income" && <Table rows={record?.incomes} empty={none("other income")} columns={[
          { key: "date", label: "Date", render: (r) => fmtDate(r.date) },
          { key: "category", label: "Category", render: (r) => <Badge color="blue">{r.category}</Badge> },
          { key: "description", label: "Details", render: (r) => <span>{r.description}{r.receivedFrom && <span className="text-gray-400"> · from {r.receivedFrom}</span>}{courseName(r) && <span className="block text-xs text-indigo-600">{courseName(r)}</span>}</span> },
          { key: "account", label: "Account" },
          { key: "amount", label: "Amount", className: "text-right", render: (r) => <b className="text-emerald-700">{money(r.amount)}</b> },
          { key: "a", label: "", className: "text-right", render: (r) => r.description?.startsWith("Book order ") ? <Badge>Book order</Badge> : <div className="flex justify-end gap-1"><Button size="sm" variant="ghost" icon={Pencil} onClick={() => openTx("income", r)} /><Button size="sm" variant="ghost" icon={Trash2} className="text-red-500" onClick={() => removeTx("income", r)} /></div> },
        ]} />}
        {tab === "expense" && <Table rows={record?.expenses} empty={none("expenses")} columns={[
          { key: "date", label: "Date", render: (r) => fmtDate(r.date) },
          { key: "category", label: "Category", render: (r) => <Badge color="red">{r.category}</Badge> },
          { key: "description", label: "Details", render: (r) => <span>{r.description}{r.paidTo && <span className="text-gray-400"> · to {r.paidTo}</span>}{courseName(r) && <span className="block text-xs text-indigo-600">{courseName(r)}</span>}</span> },
          { key: "account", label: "Account" },
          { key: "amount", label: "Amount", className: "text-right", render: (r) => <b className="text-red-600">{money(r.amount)}</b> },
          { key: "a", label: "", className: "text-right", render: (r) => <div className="flex justify-end gap-1"><Button size="sm" variant="ghost" icon={Pencil} onClick={() => openTx("expense", r)} /><Button size="sm" variant="ghost" icon={Trash2} className="text-red-500" onClick={() => removeTx("expense", r)} /></div> },
        ]} />}
        {tab === "fees" && <Table rows={record?.payments} empty={none("fee receipts")} columns={[
          { key: "receiveDate", label: "Date", render: (r) => fmtDate(r.receiveDate) },
          { key: "receiptNo", label: "Receipt", render: (r) => <span className="font-mono text-xs">{r.receiptNo}</span> },
          { key: "studentName", label: "Student", render: (r) => <span>{r.studentName} <span className="text-xs text-gray-400">{r.studentId}</span><span className="block text-xs text-indigo-600">{r.courseSummary}</span></span> },
          { key: "paymentMethod", label: "Account" },
          { key: "paidAmount", label: "Amount", className: "text-right", render: (r) => <b>{money(r.paidAmount)}</b> },
        ]} />}
        {tab === "transfers" && <Table rows={data.recentTransfers || []} columns={[
          { key: "date", label: "Date", render: (r) => fmtDate(r.date) },
          { key: "route", label: "From → To", render: (r) => `${r.fromAccount} → ${r.toAccount}` },
          { key: "note", label: "Note" },
          { key: "charge", label: "Charge", className: "text-right", render: (r) => (r.charge ? money(r.charge) : "—") },
          { key: "amount", label: "Amount", className: "text-right", render: (r) => <b>{money(r.amount)}</b> },
          { key: "a", label: "", className: "text-right", render: (r) => <div className="flex justify-end gap-1">{isAdmin && <Button size="sm" variant="ghost" icon={Pencil} title="Edit" onClick={() => setTransfer({ _id: r._id, fromAccount: r.fromAccount, toAccount: r.toAccount, amount: r.amount, charge: r.charge || "", chargeAccount: r.chargeAccount === r.fromAccount ? "" : r.chargeAccount || "", note: r.note || "", date: toInputDate(r.date) })} />}<Button size="sm" variant="ghost" icon={Trash2} className="text-red-500" onClick={() => removeTransfer(r)} /></div> },
        ]} />}
        {tab === "history" && <Table rows={data.history || []} columns={[
          { key: "periodStart", label: "Started", render: (r) => fmtDate(r.periodStart) },
          { key: "openingBalances", label: "Opening", render: (r) => Object.entries(r.openingBalances || {}).map(([k, v]) => `${k}: ${money(v)}`).join(", ") },
          { key: "closingBalances", label: "Previous closing", render: (r) => Object.entries(r.closingBalances || {}).filter(([, v]) => v).map(([k, v]) => `${k}: ${money(v)}`).join(", ") || "—" },
          { key: "note", label: "Note" },
        ]} />}
      </Card>

      <h2 className="mb-3 text-lg font-bold tracking-tight text-gray-900">Account totals</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-5">
        <StatCard label="In hand (all accounts)" value={money(t.inHand)} tone="indigo" />
        <StatCard label="Fee income" value={money(t.feeIncome)} tone="green" />
        <StatCard label="Other income" value={money(t.otherIncome)} tone="blue" sub="Books, donations..." />
        <StatCard label="Expenses" value={money(t.expense)} tone="red" />
        <StatCard label="Opening" value={money(t.opening)} tone="purple" />
      </div>

      <Card padded={false} title="Accounts" className="mb-5" actions={isAdmin && <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => setReset({ note: "", openingBalances: Object.fromEntries((data.accounts || []).map((a) => [a.key, a.current > 0 ? a.current : 0])) })}>Close period</Button>}>
        <Table rows={(data.accounts || []).filter((a) => a.opening || a.income || a.expense || a.transferIn || a.transferOut || a.key === "Cash")} rowKey="key"
          columns={[
            { key: "key", label: "Account", render: (a) => <b>{a.key}</b> },
            { key: "opening", label: "Opening", className: "text-right", render: (a) => money(a.opening) },
            { key: "feeIncome", label: "Fees", className: "text-right", render: (a) => money(a.feeIncome) },
            { key: "otherIncome", label: "Other income", className: "text-right", render: (a) => money(a.otherIncome) },
            { key: "expense", label: "Expense", className: "text-right text-red-600", render: (a) => money(a.expense) },
            { key: "tr", label: "Transfers", className: "text-right", render: (a) => `${money(a.transferIn - a.transferOut - a.charges)}` },
            { key: "current", label: "Balance", className: "text-right", render: (a) => <b className={a.current < 0 ? "text-red-600" : ""}>{money(a.current)}</b> },
          ]} />
      </Card>

      <Card className="mb-5">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="From"><Input type="date" value={range.from} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} /></Field>
          <Field label="To"><Input type="date" value={range.to} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} /></Field>
          <Button variant="secondary" icon={Download} onClick={downloadCsv}>Download CSV</Button>
          <Button variant="secondary" icon={Printer} onClick={openPrint}>Print statement</Button>
        </div>
      </Card>

      {copying && record && <CopyCostsModal data={record} methods={methods} onClose={() => setCopying(false)}
        onSaved={(n, date, finished) => { refresh(); if (finished) { setCopying(false); setTab("expense"); say(`${n} ${n === 1 ? "expense" : "expenses"} saved`); } }} />}

      <Modal open={!!tx} onClose={() => setTx(null)} title={`${tx?._id ? "Edit" : "New"} ${tx?.kind === "income" ? "income" : "expense"}`}
        footer={<><Button variant="secondary" onClick={() => setTx(null)}>Cancel</Button><Button icon={Save} loading={busy} onClick={saveTx}>Save</Button></>}>
        {tx && <div className="space-y-3">
          {locked && <p className="text-sm text-gray-600">Only an admin can edit an expense. You can add the voucher number.</p>}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount (৳)" required><Input type="number" min="0" value={tx.amount} disabled={locked} onChange={(e) => setTx((x) => ({ ...x, amount: e.target.value }))} /></Field>
            <Field label="Date"><Input type="date" value={tx.date} disabled={locked} onChange={(e) => setTx((x) => ({ ...x, date: e.target.value }))} /></Field>
            <Field label="Category"><Select value={tx.category} disabled={locked} onChange={(e) => setTx((x) => ({ ...x, category: e.target.value }))} options={(tx.kind === "income" ? data.incomeCategories : data.expenseCategories) || []} /></Field>
            <Field label={tx.kind === "income" ? "Received into" : "Paid from"}><Select value={tx.account} disabled={locked} onChange={(e) => setTx((x) => ({ ...x, account: e.target.value }))} options={methods} /></Field>
          </div>
          <Field label="Details"><Input value={tx.description} disabled={locked} onChange={(e) => setTx((x) => ({ ...x, description: e.target.value }))} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={tx.kind === "income" ? "Received from" : "Paid to"}><Input value={tx.party} disabled={locked} onChange={(e) => setTx((x) => ({ ...x, party: e.target.value }))} /></Field>
            <Field label="Voucher no."><Input value={tx.voucher} onChange={(e) => setTx((x) => ({ ...x, voucher: e.target.value }))} /></Field>
          </div>
          <Field label="Course / batch (optional)" hint="Only for course-wise reports. The money still belongs to the institute.">
            <div className="grid grid-cols-2 gap-3">
              <Select value={tx.course} disabled={locked} onChange={(e) => setTx((x) => ({ ...x, course: e.target.value, batch: "" }))} placeholder="Whole institute" options={courses.map((c) => ({ value: c._id, label: c.name }))} />
              <Select value={tx.batch} onChange={(e) => setTx((x) => ({ ...x, batch: e.target.value }))} placeholder="Any batch" options={batchOpts.map((b) => ({ value: b._id, label: b.name }))} disabled={locked || !tx.course} />
            </div>
          </Field>
        </div>}
      </Modal>

      <Modal open={!!transfer} onClose={() => setTransfer(null)} title={transfer?._id ? "Edit transfer" : "Move money between accounts"}
        footer={<><Button variant="secondary" onClick={() => setTransfer(null)}>Cancel</Button><Button icon={Save} loading={busy} onClick={saveTransfer}>Save</Button></>}>
        {transfer && <div className="grid grid-cols-2 gap-3">
          <Field label="From"><Select value={transfer.fromAccount} onChange={(e) => setTransfer((x) => ({ ...x, fromAccount: e.target.value }))} options={methods} /></Field>
          <Field label="To"><Select value={transfer.toAccount} onChange={(e) => setTransfer((x) => ({ ...x, toAccount: e.target.value }))} options={methods} /></Field>
          <Field label="Amount (৳)"><Input type="number" value={transfer.amount} onChange={(e) => setTransfer((x) => ({ ...x, amount: e.target.value }))} /></Field>
          <Field label="Charge (৳)" hint="e.g. bKash cash-out fee"><Input type="number" value={transfer.charge} onChange={(e) => setTransfer((x) => ({ ...x, charge: e.target.value }))} /></Field>
          <Field label="Date"><Input type="date" value={transfer.date} onChange={(e) => setTransfer((x) => ({ ...x, date: e.target.value }))} /></Field>
          <Field label="Note"><Input value={transfer.note} onChange={(e) => setTransfer((x) => ({ ...x, note: e.target.value }))} /></Field>
        </div>}
      </Modal>

      <Modal open={!!reset} onClose={() => setReset(null)} title="Close the period and start counting again"
        footer={<><Button variant="secondary" onClick={() => setReset(null)}>Cancel</Button><Button variant="danger" icon={RotateCcw} loading={busy} onClick={doReset}>Close period</Button></>}>
        {reset && <div className="space-y-3">
          <p className="text-sm text-gray-600">Use this after an audit. The current balances are saved, and the statement restarts from the opening amounts you enter (usually the cash you counted).</p>
          {Object.keys(reset.openingBalances).map((k) => (
            <Field key={k} label={`${k} opening`}><Input type="number" min="0" value={reset.openingBalances[k]} onChange={(e) => setReset((r) => ({ ...r, openingBalances: { ...r.openingBalances, [k]: e.target.value } }))} /></Field>
          ))}
          <Field label="Note"><Input value={reset.note} onChange={(e) => setReset((r) => ({ ...r, note: e.target.value }))} /></Field>
        </div>}
      </Modal>
    </div>
  );
}
