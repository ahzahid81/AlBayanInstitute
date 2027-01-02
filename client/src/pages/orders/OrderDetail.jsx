import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Package, ArrowLeft, BadgeCheck, Undo2, Save, Tag, ClipboardList, FileText, Phone, MessageCircle, Trash2, Pencil } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { Card, Button, Field, Input, Select, Textarea, Spinner, ErrorBox, Badge, StatusBadge, Modal, useFetch, money, fmtDateTime, errMsg, currentUser, statusLabel } from "../../components/ui";
import DiscountFields from "./DiscountFields";
import { ORDER_STATUSES, COURIERS, PAYMENTS, codOf, PAY_COLOR } from "./orderUtils";

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isAdmin = currentUser().role === "admin";
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState(null);
  const [verify, setVerify] = useState(null);
  const [refund, setRefund] = useState(null);
  const [edit, setEdit] = useState(null); // admin: books, delivery and payment details
  const [busy, setBusy] = useState(false);
  const { data: o, loading, error, reload } = useFetch(`/orders/${id}`);
  const settings = useFetch("/settings");
  useEffect(() => { if (o) setForm({ status: o.status, statusNote: "", courier: o.courier, trackingNo: o.trackingNo, codAmount: o.codAmount || "", weightKg: o.weightKg || "", adminNote: o.adminNote || "", name: o.name, phone: o.phone, address: o.address }); }, [o]);
  const say = (message, type = "success") => setToast({ message, type });

  const save = async () => {
    setBusy(true);
    try { await api.put(`/orders/${id}`, form); say("Order saved"); reload(); } catch (e) { say(errMsg(e), "error"); } finally { setBusy(false); }
  };
  const doVerify = async () => {
    setBusy(true);
    try { const r = await api.post(`/orders/${id}/verify-payment`, verify); say(r.data.message); setVerify(null); reload(); } catch (e) { say(errMsg(e), "error"); } finally { setBusy(false); }
  };
  const doRefund = async () => {
    setBusy(true);
    try { const r = await api.post(`/orders/${id}/refund`, refund); say(r.data.message); setRefund(null); reload(); } catch (e) { say(errMsg(e), "error"); } finally { setBusy(false); }
  };
  const openEdit = async () => {
    try {
      const r = await api.get("/book-catalog");
      const books = [...r.data.books, ...o.items.filter((i) => !r.data.books.some((b) => b.code === i.code))].map((b) => ({ code: b.code, title: b.title }));
      const delivery = [...new Set([...r.data.delivery.map((d) => d.value), o.deliveryMethod].filter(Boolean))];
      setEdit({ books, options: delivery, qty: Object.fromEntries(o.items.map((i) => [i.code, i.qty])), delivery: o.deliveryMethod, paymentMethod: o.paymentMethod, payer: o.payer || "", transactionId: o.transactionId || "", discount: { type: o.extraDiscountType || "percent", value: o.extraDiscountValue || "", note: o.extraDiscountNote || "" } });
    } catch (e) { say(errMsg(e), "error"); }
  };
  const saveEdit = async () => {
    setBusy(true);
    try {
      const { qty, delivery, paymentMethod, payer, transactionId, discount } = edit;
      const r = await api.put(`/orders/${id}/items`, { qty, delivery, paymentMethod, payer, transactionId, discount });
      say(r.data.message); setEdit(null); reload();
    } catch (e) { say(errMsg(e), "error"); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm("Delete this order? Use this only for spam or test orders.")) return;
    try { await api.delete(`/orders/${id}`); navigate("/orders"); } catch (e) { say(errMsg(e), "error"); }
  };

  if (loading || !form) return error ? <ErrorBox error={error} /> : <Spinner />;
  const print = (type) => window.open(`/orders/print?type=${type}&ids=${id}`, "_blank");
  const wa = `https://wa.me/${String(o.phone).replace(/\D/g, "").replace(/^0/, "880")}`;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const closed = ["Cancelled", "Returned"].includes(o.status);

  return (
    <div className="max-w-6xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <button onClick={() => navigate("/orders")} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-4"><ArrowLeft className="w-4 h-4" /> Orders</button>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><Package className="w-5 h-5" /></div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 font-mono">{o.orderNo}</h1>
            <p className="text-sm text-gray-500">{fmtDateTime(o.createdAt)} · {o.source}</p>
          </div>
          <StatusBadge status={o.status} /><Badge color={PAY_COLOR[o.paymentStatus]}>{o.paymentStatus}</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" icon={FileText} onClick={() => print("invoice")}>Invoice</Button>
          <Button size="sm" variant="secondary" icon={ClipboardList} onClick={() => print("slip")}>Packing slip</Button>
          <Button size="sm" variant="secondary" icon={Tag} onClick={() => print("label")}>Label</Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <Card title="Books" actions={isAdmin && o.paymentStatus === "Unverified" && !closed && <Button size="sm" variant="secondary" icon={Pencil} onClick={openEdit}>Edit order or discount</Button>}>
            <table className="w-full text-sm">
              <thead><tr className="text-xs text-gray-500 uppercase text-left"><th className="py-2">Book</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Price</th><th className="py-2 text-right">Amount</th></tr></thead>
              <tbody>
                {o.items.map((i) => <tr key={i.code} className="border-t border-gray-50"><td className="py-2">{i.title}</td><td className="py-2 text-right">{i.qty}</td><td className="py-2 text-right"><span className="line-through text-gray-400 text-xs mr-1">{i.fullPrice}</span>{i.unitPrice}</td><td className="py-2 text-right">{money(i.qty * i.unitPrice)}</td></tr>)}
              </tbody>
              <tfoot className="text-sm">
                <tr className="border-t border-gray-100"><td colSpan={3} className="py-1.5 text-right text-gray-500">Books ({o.copies} copies, {o.discountPercent}% off)</td><td className="py-1.5 text-right">{money(o.booksTotal)}</td></tr>
                {o.extraDiscount > 0 && <tr className="text-emerald-700"><td colSpan={3} className="py-1.5 text-right">Extra discount{o.extraDiscountType === "percent" ? ` (${o.extraDiscountValue}%)` : ""}{o.extraDiscountNote && ` · ${o.extraDiscountNote}`}</td><td className="py-1.5 text-right">−{money(o.extraDiscount)}</td></tr>}
                <tr><td colSpan={3} className="py-1.5 text-right text-gray-500">Delivery · {o.deliveryMethod}</td><td className="py-1.5 text-right">{money(o.deliveryFee)}</td></tr>
                <tr className="font-bold text-base"><td colSpan={3} className="py-1.5 text-right">Total</td><td className="py-1.5 text-right text-indigo-700">{money(o.total)}</td></tr>
              </tfoot>
            </table>
          </Card>

          <Card title="Customer and delivery">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Name"><Input value={form.name} onChange={set("name")} /></Field>
              <Field label="Phone"><div className="flex gap-2"><Input value={form.phone} onChange={set("phone")} /><a href={`tel:${o.phone}`}><Button variant="secondary" icon={Phone} /></a><a href={wa} target="_blank" rel="noreferrer"><Button variant="secondary" icon={MessageCircle} /></a></div></Field>
              <Field label="Address" className="sm:col-span-2"><Textarea rows={2} value={form.address} onChange={set("address")} /></Field>
              {o.institution && <p className="text-sm text-gray-600 sm:col-span-2">Institution: <b>{o.institution}</b> {o.customerType && `(${o.customerType})`}</p>}
              {o.note && <p className="text-sm text-gray-700 sm:col-span-2 bg-gray-50 rounded-xl px-3 py-2">Customer note: {o.note}</p>}
              <Field label="Courier"><Select value={form.courier} onChange={set("courier")} placeholder="Choose" options={COURIERS} /></Field>
              <Field label="Tracking / consignment no."><Input value={form.trackingNo} onChange={set("trackingNo")} /></Field>
              <Field label="COD amount (৳)" hint={`Empty = ${money(codOf({ ...o, codAmount: 0 }))} (${o.paymentStatus === "Verified" ? "already paid" : "unpaid total"})`}><Input type="number" min="0" value={form.codAmount} onChange={set("codAmount")} /></Field>
              <Field label="Weight (kg)"><Input type="number" step="0.1" min="0" value={form.weightKg} onChange={set("weightKg")} /></Field>
              <Field label="Office note" className="sm:col-span-2"><Input value={form.adminNote} onChange={set("adminNote")} /></Field>
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Status">
            <div className="space-y-3">
              <Field label="Order status"><Select value={form.status} onChange={set("status")} options={ORDER_STATUSES.filter((s) => s === o.status || !["Cancelled", "Returned"].includes(s))} disabled={closed} /></Field>
              <Field label="Note for this change"><Input value={form.statusNote} onChange={set("statusNote")} /></Field>
              <Button className="w-full" icon={Save} loading={busy} onClick={save}>Save order</Button>
            </div>
          </Card>
          <Card title="Payment">
            <div className="text-sm space-y-1">
              <p><span className="text-gray-500">Method:</span> {o.paymentMethod || "—"}</p>
              {o.payer && <p><span className="text-gray-500">Sender:</span> {o.payer}</p>}
              {o.transactionId && <p><span className="text-gray-500">TrxID:</span> <span className="font-mono">{o.transactionId}</span></p>}
              {o.paidAccount && <p><span className="text-gray-500">Recorded in:</span> {o.paidAccount} account</p>}
            </div>
            <div className="flex flex-col gap-2 mt-4">
              {o.paymentStatus === "Unverified" && !closed && <Button variant="success" icon={BadgeCheck} onClick={() => setVerify({ account: /bkash|বিকাশ/i.test(o.paymentMethod) ? "bKash" : /bank|ব্যাংক/i.test(o.paymentMethod) ? "Bank" : "Cash", amount: o.total })}>Verify payment</Button>}
              {!closed && <Button variant="secondary" icon={Undo2} className="text-red-600" onClick={() => setRefund({ status: "Cancelled", note: "" })}>Cancel / return</Button>}
              {isAdmin && o.paymentStatus !== "Verified" && <Button variant="ghost" icon={Trash2} className="text-red-500" onClick={remove}>Delete order</Button>}
            </div>
          </Card>
          <Card title="History">
            <ol className="space-y-3">
              {[...(o.history || [])].reverse().map((h, i) => (
                <li key={i} className="flex gap-3">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 mt-1.5 flex-shrink-0" />
                  <div><p className="text-sm font-semibold">{statusLabel(h.status)}</p><p className="text-xs text-gray-500">{fmtDateTime(h.at)}{h.by?.name ? ` · ${h.by.name}` : ""}</p>{h.note && <p className="text-xs text-gray-600">{h.note}</p>}</div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title="Edit order"
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button icon={Save} loading={busy} onClick={saveEdit}>Save</Button></>}>
        {edit && <div className="space-y-4">
          <div className="space-y-2">
            {edit.books.map((b) => (
              <div key={b.code} className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold">{b.title}</span>
                <Input type="number" min="0" className="!w-24 text-center" aria-label={b.title} value={edit.qty[b.code] ?? ""} onChange={(e) => setEdit((x) => ({ ...x, qty: { ...x.qty, [b.code]: e.target.value } }))} />
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-500">The total is worked out again when you save. Books already in the order keep their price, unless the 10-copy discount starts or stops.</p>
          <DiscountFields value={edit.discount} onChange={(discount) => setEdit((x) => ({ ...x, discount }))} />
          <Field label="Delivery"><Select value={edit.delivery} onChange={(e) => setEdit((x) => ({ ...x, delivery: e.target.value }))} options={edit.options} /></Field>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Payment method"><Select value={edit.paymentMethod} onChange={(e) => setEdit((x) => ({ ...x, paymentMethod: e.target.value }))} options={[...new Set([o.paymentMethod, ...PAYMENTS].filter(Boolean))]} /></Field>
            <Field label="Sender"><Input value={edit.payer} onChange={(e) => setEdit((x) => ({ ...x, payer: e.target.value }))} /></Field>
            <Field label="TrxID"><Input value={edit.transactionId} onChange={(e) => setEdit((x) => ({ ...x, transactionId: e.target.value }))} /></Field>
          </div>
        </div>}
      </Modal>
      <Modal open={!!verify} onClose={() => setVerify(null)} title="Verify payment"
        footer={<><Button variant="secondary" onClick={() => setVerify(null)}>Cancel</Button><Button variant="success" icon={BadgeCheck} loading={busy} onClick={doVerify}>Verify and record income</Button></>}>
        {verify && <div className="space-y-3">
          <p className="text-sm text-gray-600">Check the TrxID <b className="font-mono">{o.transactionId || "—"}</b> in the {o.paymentMethod || "payment"} account first. This records the money as Book Sales income in the institute statement.</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Received in"><Select value={verify.account} onChange={(e) => setVerify((v) => ({ ...v, account: e.target.value }))} options={settings.data?.paymentMethods || ["Cash", "bKash", "Bank"]} /></Field>
            <Field label="Amount (৳)"><Input type="number" value={verify.amount} onChange={(e) => setVerify((v) => ({ ...v, amount: e.target.value }))} /></Field>
          </div>
        </div>}
      </Modal>
      <Modal open={!!refund} onClose={() => setRefund(null)} title="Cancel or return order"
        footer={<><Button variant="secondary" onClick={() => setRefund(null)}>Keep order</Button><Button variant="danger" icon={Undo2} loading={busy} onClick={doRefund}>Confirm</Button></>}>
        {refund && <div className="space-y-3">
          {o.paymentStatus === "Verified" && <p className="text-sm text-red-700 bg-red-50 rounded-xl p-3">This order is paid. Its income entry ({money(o.total)}) will be removed from the statement, so refund the customer.</p>}
          <Field label="Mark as"><Select value={refund.status} onChange={(e) => setRefund((r) => ({ ...r, status: e.target.value }))} options={["Cancelled", "Returned"]} /></Field>
          <Field label="Reason"><Input value={refund.note} onChange={(e) => setRefund((r) => ({ ...r, note: e.target.value }))} /></Field>
        </div>}
      </Modal>
    </div>
  );
}
