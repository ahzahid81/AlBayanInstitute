import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Package, Save } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Field, Input, Select, Textarea, Button, Spinner, useFetch, money, errMsg } from "../../components/ui";

export default function PhoneOrder() {
  const navigate = useNavigate();
  const cat = useFetch("/public/orders/catalog");
  const [qty, setQty] = useState({});
  const [f, setF] = useState({ name: "", phone: "", address: "", institution: "", delivery: "", payment: "Cash on delivery", trx: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const books = cat.data?.books || [];
  const delivery = cat.data?.delivery || [];
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const calc = useMemo(() => {
    const copies = books.reduce((s, b) => s + (Number(qty[b.code]) || 0), 0);
    const bulk = copies >= 10;
    const booksTotal = books.reduce((s, b) => s + (Number(qty[b.code]) || 0) * (bulk ? b.d30 : b.d20), 0);
    const fee = copies ? (delivery.find((d) => d.value === f.delivery) || delivery[0])?.fee || 0 : 0;
    return { copies, booksTotal, fee, total: booksTotal + fee, pct: bulk ? 30 : 20 };
  }, [books, qty, delivery, f.delivery]);

  const submit = async () => {
    setBusy(true);
    try {
      const r = await api.post("/public/orders", { ...f, ...qty, delivery: f.delivery || delivery[0]?.value, source: "office", lang: "bn" });
      const list = await api.get(`/orders?search=${encodeURIComponent(r.data.orderNo)}`);
      const o = list.data.orders?.[0];
      navigate(o ? `/orders/${o._id}` : "/orders");
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  if (cat.loading) return <Spinner />;
  return (
    <div className="max-w-4xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={Package} title="New book order" subtitle="For orders taken by phone, WhatsApp or at the office. Prices follow the website." />
      <div className="grid md:grid-cols-3 gap-5">
        <div className="md:col-span-2 space-y-5">
          <Card title="Books">
            <div className="space-y-2">
              {books.map((b) => (
                <div key={b.code} className="flex items-center justify-between gap-3">
                  <div><p className="font-semibold">{b.title}</p><p className="text-xs text-gray-500">{b.full} → {calc.copies >= 10 ? b.d30 : b.d20}</p></div>
                  <Input type="number" min="0" className="w-24 text-center" value={qty[b.code] || ""} onChange={(e) => setQty((q) => ({ ...q, [b.code]: e.target.value }))} />
                </div>
              ))}
            </div>
          </Card>
          <Card title="Customer">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Name" required><Input value={f.name} onChange={set("name")} /></Field>
              <Field label="Mobile" required><Input value={f.phone} onChange={set("phone")} /></Field>
              <Field label="Institution (optional)"><Input value={f.institution} onChange={set("institution")} /></Field>
              <Field label="Delivery"><Select value={f.delivery} onChange={set("delivery")} options={delivery.map((d) => ({ value: d.value, label: `${d.value} (৳${d.fee})` }))} /></Field>
              <Field label="Full address" required className="sm:col-span-2"><Textarea rows={2} value={f.address} onChange={set("address")} /></Field>
              <Field label="Payment"><Select value={f.payment} onChange={set("payment")} options={["Cash on delivery", "bKash", "Bank", "Cash at office"]} /></Field>
              <Field label="TrxID (if paid)"><Input value={f.trx} onChange={set("trx")} /></Field>
              <Field label="Note" className="sm:col-span-2"><Input value={f.note} onChange={set("note")} /></Field>
            </div>
          </Card>
        </div>
        <Card title="Total" className="h-fit">
          <div className="space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Copies</span><span>{calc.copies}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Books ({calc.pct}% off)</span><span>{money(calc.booksTotal)}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Delivery</span><span>{money(calc.fee)}</span></div>
            <div className="flex justify-between font-bold text-lg pt-2 border-t"><span>Total</span><span className="text-indigo-700">{money(calc.total)}</span></div>
          </div>
          <Button className="w-full mt-4" icon={Save} loading={busy} disabled={!calc.copies} onClick={submit}>Create order</Button>
        </Card>
      </div>
    </div>
  );
}
