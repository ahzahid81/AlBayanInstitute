import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShoppingCart, Save, Minus, Plus } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Field, Input, Select, Textarea, Button, Spinner, ErrorBox, useFetch, money, errMsg, currentUser, fileUrl, cx } from "../../components/ui";
import DiscountFields from "./DiscountFields";
import { PAYMENTS, extraDiscountOf, discountProblem } from "./orderUtils";

const STEP = "w-9 h-9 rounded-lg border border-gray-200 bg-white flex items-center justify-center text-gray-600 hover:border-indigo-300 hover:text-indigo-700 disabled:opacity-40 transition";
const Row = ({ label, children, className = "" }) => <div className={cx("flex justify-between gap-3", className)}><span>{label}</span><span className="tabular-nums whitespace-nowrap">{children}</span></div>;

export default function CreateOrder() {
  const navigate = useNavigate();
  const isAdmin = currentUser().role === "admin";
  const cat = useFetch("/public/orders/catalog");
  const [qty, setQty] = useState({});
  const [f, setF] = useState({ name: "", phone: "", address: "", institution: "", delivery: "", payment: PAYMENTS[0], trx: "", note: "" });
  const [discount, setDiscount] = useState({ type: "percent", value: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [toast, setToast] = useState(null);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const setCount = (code, n) => setQty((q) => ({ ...q, [code]: n === "" ? "" : Math.max(0, Math.min(999, parseInt(n, 10) || 0)) }));

  const delivery = cat.data?.delivery || [];
  const way = delivery.find((d) => d.value === f.delivery) || delivery[0];
  const pickup = /অফিস/.test(way?.value || "");

  const calc = useMemo(() => {
    const count = (b) => Number(qty[b.code]) || 0;
    const books = cat.data?.books || [];
    const copies = books.reduce((s, b) => s + count(b), 0);
    const bulk = copies >= 10;
    const fullTotal = books.reduce((s, b) => s + count(b) * b.full, 0);
    const booksTotal = books.reduce((s, b) => s + count(b) * (bulk ? b.d30 : b.d20), 0);
    const extra = isAdmin ? extraDiscountOf(booksTotal, discount) : 0;
    const fee = copies ? way?.fee || 0 : 0;
    return { copies, bulk, fullTotal, booksTotal, extra, fee, total: booksTotal - extra + fee };
  }, [cat.data, qty, way, discount, isAdmin]);

  const discountError = isAdmin && calc.copies ? discountProblem(calc.booksTotal, discount) : "";
  const missing = {
    books: !calc.copies && "Choose at least one book.",
    name: !f.name.trim() && "Enter the name.",
    phone: f.phone.replace(/\D/g, "").length < 11 && "Enter the full mobile number.",
    address: !pickup && f.address.trim().length < 5 && "Enter the address.",
  };
  const problem = Object.values(missing).find(Boolean) || discountError;
  const err = (k) => (tried && missing[k] ? <span className="block text-xs font-semibold text-red-600 mt-1">{missing[k]}</span> : null);
  const needsTrx = ["bKash", "Bank"].includes(f.payment);

  const submit = async (e) => {
    e.preventDefault();
    setTried(true);
    if (problem) { setToast({ message: problem, type: "error" }); return; }
    setBusy(true);
    try {
      const r = await api.post("/orders", { ...f, trx: needsTrx ? f.trx : "", qty, delivery: way?.value, ...(isAdmin && calc.extra ? { discount } : {}) });
      navigate(`/orders/${r.data.order._id}`);
    } catch (e2) {
      setToast({ message: errMsg(e2), type: "error" });
      setBusy(false);
    }
  };

  if (cat.loading) return <Spinner />;
  if (cat.error) return <ErrorBox error={cat.error} onRetry={cat.reload} />;
  return (
    <form onSubmit={submit} noValidate className="max-w-6xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={ShoppingCart} title="Create book order" subtitle="For orders taken by phone, WhatsApp or at the office. Prices follow the website." />
      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 space-y-5">
          <Card title="Books">
            <div className="divide-y divide-gray-100 -my-3">
              {cat.data.books.map((b) => {
                const n = Number(qty[b.code]) || 0;
                const unit = calc.bulk ? b.d30 : b.d20;
                return (
                  <div key={b.code} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                    {b.cover ? <img src={fileUrl(b.cover)} alt="" className="w-10 h-14 object-cover rounded-md shadow-sm bg-gray-100 flex-shrink-0" /> : <span className="w-10 h-14 rounded-md bg-gray-100 flex-shrink-0" />}
                    <div className="flex-1 min-w-[9rem]">
                      <p className="font-semibold text-gray-900">{b.title}</p>
                      <p className="text-sm text-gray-500"><span className="line-through text-gray-400 mr-1.5">{money(b.full)}</span>{money(unit)}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button type="button" className={STEP} aria-label={`One less ${b.title}`} disabled={!n} onClick={() => setCount(b.code, n - 1)}><Minus className="w-4 h-4" /></button>
                      <Input type="number" min="0" max="999" inputMode="numeric" aria-label={`Copies of ${b.title}`} placeholder="0" className="!w-16 !px-1 text-center" value={qty[b.code] || ""} onChange={(e) => setCount(b.code, e.target.value)} />
                      <button type="button" className={STEP} aria-label={`One more ${b.title}`} onClick={() => setCount(b.code, n + 1)}><Plus className="w-4 h-4" /></button>
                    </div>
                    <span className="w-20 text-right text-sm font-semibold tabular-nums">{n ? money(n * unit) : ""}</span>
                  </div>
                );
              })}
            </div>
            {err("books")}
          </Card>

          <Card title="Customer">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Name" required><Input value={f.name} onChange={set("name")} />{err("name")}</Field>
              <Field label="Mobile" required><Input type="tel" value={f.phone} onChange={set("phone")} />{err("phone")}</Field>
              <Field label="Institution (optional)"><Input value={f.institution} onChange={set("institution")} /></Field>
              <Field label="Delivery"><Select value={way?.value || ""} onChange={set("delivery")} options={delivery.map((d) => ({ value: d.value, label: `${d.value} (৳${d.fee})` }))} /></Field>
              <Field label={pickup ? "Address (optional for office pickup)" : "Full address"} required={!pickup} className="sm:col-span-2"><Textarea rows={2} value={f.address} onChange={set("address")} />{err("address")}</Field>
              <Field label="Payment"><Select value={f.payment} onChange={set("payment")} options={PAYMENTS} /></Field>
              {needsTrx && <Field label="TrxID (if paid)"><Input value={f.trx} onChange={set("trx")} /></Field>}
              <Field label="Note (optional)" className="sm:col-span-2"><Input value={f.note} onChange={set("note")} /></Field>
            </div>
          </Card>
        </div>

        <div className="space-y-5 lg:sticky lg:top-5">
          {isAdmin && <DiscountFields value={discount} onChange={setDiscount} error={discountError} />}
          <Card title="Total">
            <div className="space-y-1.5 text-sm text-gray-600">
              <Row label={`Printed price (${calc.copies} ${calc.copies === 1 ? "copy" : "copies"})`}>{money(calc.fullTotal)}</Row>
              <Row label={`Normal discount (${calc.bulk ? 30 : 20}%)`}>−{money(calc.fullTotal - calc.booksTotal)}</Row>
              {calc.extra > 0 && !discountError && <Row className="text-emerald-700 font-semibold" label={`Extra discount${discount.type === "percent" ? ` (${Number(discount.value)}%)` : ""}`}>−{money(calc.extra)}</Row>}
              <Row label="Delivery">{money(calc.fee)}</Row>
              <Row className="font-bold text-lg text-gray-900 pt-2 border-t border-gray-100" label="Total"><span className="text-indigo-700">{discountError ? "—" : money(calc.total)}</span></Row>
            </div>
            <Button type="submit" className="w-full mt-4" icon={Save} loading={busy}>Create order</Button>
          </Card>
        </div>
      </div>
    </form>
  );
}
