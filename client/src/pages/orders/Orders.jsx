import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Package, Search, Download, Printer, Tag, FileText, Truck, ClipboardList, Plus } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Input, Select, Spinner, ErrorBox, Empty, Tabs, Badge, StatusBadge, StatCard, Modal, Field, useFetch, money, fmtDateTime, errMsg, todayStr } from "../../components/ui";
import { ORDER_STATUSES, COURIERS, codOf, PAY_COLOR } from "./orderUtils";

export default function Orders() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("New");
  const [f, setF] = useState({ paymentStatus: "", from: "", to: "" });
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [sel, setSel] = useState([]);
  const [bulk, setBulk] = useState(null);
  const [toast, setToast] = useState(null);
  useEffect(() => { const t = setTimeout(() => setDebounced(search), 300); return () => clearTimeout(t); }, [search]);

  const qs = new URLSearchParams(Object.entries({ ...f, search: debounced, status: tab === "All" ? "" : tab === "Open" ? "New,Confirmed,Packed" : tab }).filter(([, v]) => v));
  const { data, loading, error, reload } = useFetch(`/orders?${qs}`);
  const orders = data?.orders || [];
  const stats = useMemo(() => Object.fromEntries((data?.stats || []).map((s) => [s._id, s])), [data]);
  useEffect(() => setSel([]), [tab, debounced, f]);

  const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const allSelected = orders.length > 0 && sel.length === orders.length;
  const print = (type) => { const ids = sel.length ? sel : orders.map((o) => o._id); if (!ids.length) return; window.open(`/orders/print?type=${type}&ids=${ids.join(",")}`, "_blank"); };

  const exportXlsx = async () => {
    try {
      const q = new URLSearchParams(qs);
      if (sel.length) q.set("ids", sel.join(","));
      const r = await api.get(`/orders/export?${q}`, { responseType: "blob" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(r.data);
      a.download = `orders-${todayStr()}.xlsx`;
      a.click();
    } catch (e) { setToast({ message: errMsg(e), type: "error" }); }
  };

  const doBulk = async () => {
    try {
      const r = await api.post("/orders/bulk-status", { ids: sel, status: bulk.status, courier: bulk.courier });
      setToast({ message: r.data.message, type: "success" });
      setBulk(null);
      setSel([]);
      reload();
    } catch (e) { setToast({ message: errMsg(e), type: "error" }); }
  };

  const count = (s) => stats[s]?.n || 0;
  const pending = ["New", "Confirmed", "Packed"].reduce((t, s) => t + count(s), 0);
  const delivered = stats.Delivered || {};

  return (
    <div className="max-w-7xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={Package} title="Book Orders" subtitle="Orders from the website and from the office. Verify payment, pack, hand over to the courier, and track delivery."
        actions={<>
          <Button variant="secondary" icon={Download} onClick={exportXlsx}>Excel{sel.length ? ` (${sel.length})` : ""}</Button>
          <Button icon={Plus} onClick={() => navigate("/orders/new")}>Create order</Button>
        </>} />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard label="New orders" value={count("New")} tone="blue" onClick={() => setTab("New")} />
        <StatCard label="To pack and ship" value={pending} tone="amber" onClick={() => setTab("Open")} />
        <StatCard label="On the way" value={count("Shipped")} tone="indigo" onClick={() => setTab("Shipped")} />
        <StatCard label="Delivered" value={delivered.n || 0} tone="green" sub={`${delivered.copies || 0} copies · ${money(delivered.total)}`} onClick={() => setTab("Delivered")} />
      </div>

      <div className="mb-4 overflow-x-auto"><Tabs value={tab} onChange={setTab} tabs={[{ value: "Open", label: "Open", count: pending }, ...ORDER_STATUSES.map((s) => ({ value: s, label: s, count: count(s) })), { value: "All", label: "All" }]} /></div>

      <Card className="mb-4">
        <div className="grid sm:grid-cols-5 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order no, name, phone, TrxID, tracking" />
          </div>
          <Select value={f.paymentStatus} onChange={(e) => setF((x) => ({ ...x, paymentStatus: e.target.value }))} placeholder="Any payment" options={["Unverified", "Verified", "Refunded"]} />
          <Input type="date" value={f.from} onChange={(e) => setF((x) => ({ ...x, from: e.target.value }))} />
          <Input type="date" value={f.to} onChange={(e) => setF((x) => ({ ...x, to: e.target.value }))} />
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="text-sm text-gray-500 mr-1">{sel.length ? `${sel.length} selected` : `For all ${orders.length} shown`}:</span>
        <Button size="sm" variant="secondary" icon={Tag} onClick={() => print("label")}>Shipping labels</Button>
        <Button size="sm" variant="secondary" icon={ClipboardList} onClick={() => print("slip")}>Packing slips</Button>
        <Button size="sm" variant="secondary" icon={FileText} onClick={() => print("invoice")}>Invoices</Button>
        <Button size="sm" variant="secondary" icon={Truck} onClick={() => print("handover")}>Courier handover sheet</Button>
        {sel.length > 0 && <Button size="sm" icon={Printer} onClick={() => setBulk({ status: tab === "New" ? "Confirmed" : tab === "Confirmed" ? "Packed" : "Shipped", courier: "" })}>Change status</Button>}
      </div>

      <ErrorBox error={error} onRetry={reload} />
      <Card padded={false}>
        {loading ? <Spinner /> : !orders.length ? <Empty icon={Package} title="No orders here" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-500 uppercase text-left border-b border-gray-100">
                  <th className="px-4 py-3"><input type="checkbox" className="accent-indigo-600" checked={allSelected} onChange={() => setSel(allSelected ? [] : orders.map((o) => o._id))} /></th>
                  <th className="px-3 py-3">Order</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Books</th>
                  <th className="px-3 py-3 text-right">Total</th><th className="px-3 py-3">Payment</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Courier</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o._id} className={`border-t border-gray-50 hover:bg-gray-50/70 cursor-pointer ${sel.includes(o._id) ? "bg-indigo-50/50" : ""}`} onClick={() => navigate(`/orders/${o._id}`)}>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}><input type="checkbox" className="accent-indigo-600" checked={sel.includes(o._id)} onChange={() => toggle(o._id)} /></td>
                    <td className="px-3 py-3 whitespace-nowrap"><p className="font-mono text-xs font-semibold text-indigo-700">{o.orderNo}</p><p className="text-xs text-gray-400">{fmtDateTime(o.createdAt)}</p></td>
                    <td className="px-3 py-3"><p className="font-semibold">{o.name}</p><p className="text-xs text-gray-500">{o.phone}{o.institution ? ` · ${o.institution}` : ""}</p><p className="text-xs text-gray-400 max-w-xs truncate">{o.address}</p></td>
                    <td className="px-3 py-3 text-xs text-gray-600">{o.items.map((i) => `${i.title} ×${i.qty}`).join(", ")}</td>
                    <td className="px-3 py-3 text-right whitespace-nowrap"><b>{money(o.total)}</b>{o.extraDiscount > 0 && <p className="text-xs text-emerald-700">Extra {money(o.extraDiscount)} off</p>}{codOf(o) > 0 && <p className="text-xs text-amber-700">COD {money(codOf(o))}</p>}</td>
                    <td className="px-3 py-3"><Badge color={PAY_COLOR[o.paymentStatus]}>{o.paymentStatus}</Badge><p className="text-xs text-gray-400 mt-0.5">{o.paymentMethod}{o.transactionId ? ` · ${o.transactionId}` : ""}</p></td>
                    <td className="px-3 py-3"><StatusBadge status={o.status} /></td>
                    <td className="px-3 py-3 text-xs">{o.courier}{o.trackingNo && <p className="font-mono text-gray-500">{o.trackingNo}</p>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={!!bulk} onClose={() => setBulk(null)} title={`Change status of ${sel.length} order(s)`}
        footer={<><Button variant="secondary" onClick={() => setBulk(null)}>Cancel</Button><Button onClick={doBulk}>Update</Button></>}>
        {bulk && <div className="space-y-3">
          <Field label="New status"><Select value={bulk.status} onChange={(e) => setBulk((b) => ({ ...b, status: e.target.value }))} options={ORDER_STATUSES.filter((s) => !["Cancelled", "Returned"].includes(s))} /></Field>
          <Field label="Courier (optional)"><Select value={bulk.courier} onChange={(e) => setBulk((b) => ({ ...b, courier: e.target.value }))} placeholder="Keep as is" options={COURIERS} /></Field>
          <p className="text-xs text-gray-500">To cancel an order, open it. Canceling a paid order also reverses its income.</p>
        </div>}
      </Modal>
    </div>
  );
}
