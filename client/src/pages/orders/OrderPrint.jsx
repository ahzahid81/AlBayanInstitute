import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Barcode from "react-barcode";
import { Printer } from "lucide-react";
import api from "../../services/api";
import { Button, Spinner, ErrorBox, errMsg } from "../../components/ui";
import { codOf } from "./orderUtils";

const tk = (n) => `৳${Number(n || 0).toLocaleString("en-US")}`;
const d = (x) => (x ? new Date(x).toLocaleDateString("en-GB") : "");
const TITLES = { label: "Shipping labels", slip: "Packing slips", invoice: "Invoices", handover: "Courier handover sheet" };

function Sender({ inst }) {
  return (
    <div className="flex items-center gap-2">
      <img src="/AlBayanLogo.png" alt="" className="w-9 h-9 object-contain" />
      <div className="leading-tight">
        <p className="font-extrabold text-[13px]">{inst.instituteName} · আল বায়ান পাবলিকেশন্স</p>
        <p className="text-[10px] text-gray-600">{inst.address}</p>
        <p className="text-[10px] text-gray-600">{inst.phone}{inst.website ? ` · ${inst.website}` : ""}</p>
      </div>
    </div>
  );
}

function Label({ o, inst }) {
  const cod = codOf(o);
  return (
    <div className="label border-2 border-black rounded-md p-3 text-[12px] flex flex-col gap-2 h-[92mm] overflow-hidden">
      <div className="flex justify-between items-start border-b border-dashed border-gray-400 pb-2">
        <div><p className="text-[10px] uppercase text-gray-500">From</p><Sender inst={inst} /></div>
        <div className="text-right"><p className="text-[10px] uppercase text-gray-500">Courier</p><p className="font-bold">{o.courier || "—"}</p></div>
      </div>
      <div className="flex-1">
        <p className="text-[10px] uppercase text-gray-500">To</p>
        <p className="text-lg font-extrabold leading-tight">{o.name}{o.institution ? ` (${o.institution})` : ""}</p>
        <p className="text-base font-bold">📞 {o.phone}</p>
        <p className="text-[13px] leading-snug mt-1">{o.address}</p>
      </div>
      <div className="flex items-end justify-between gap-2 border-t border-dashed border-gray-400 pt-2">
        <div>
          <Barcode value={o.trackingNo || o.orderNo} height={34} width={1.3} fontSize={11} margin={0} />
          <p className="text-[10px] text-gray-600 mt-0.5">{o.copies} book(s){o.weightKg ? ` · ${o.weightKg} kg` : ""} · {d(o.createdAt)}</p>
        </div>
        <div className={`text-center rounded-md px-3 py-1.5 ${cod > 0 ? "bg-black text-white" : "border-2 border-black"}`}>
          <p className="text-[10px] uppercase">{cod > 0 ? "Collect (COD)" : "Paid"}</p>
          <p className="text-xl font-black">{cod > 0 ? tk(cod) : "৳0"}</p>
        </div>
      </div>
    </div>
  );
}

function Slip({ o, inst }) {
  return (
    <div className="sheet p-8 text-sm">
      <div className="flex justify-between items-start border-b-2 border-black pb-3">
        <Sender inst={inst} />
        <div className="text-right"><p className="text-xl font-black">PACKING SLIP</p><p className="font-mono">{o.orderNo}</p><p className="text-xs">{d(o.createdAt)}</p></div>
      </div>
      <div className="grid grid-cols-2 gap-6 my-4">
        <div><p className="text-xs uppercase text-gray-500">Ship to</p><p className="font-bold text-base">{o.name}</p>{o.institution && <p>{o.institution}</p>}<p>{o.phone}</p><p>{o.address}</p></div>
        <div className="text-right"><p className="text-xs uppercase text-gray-500">Delivery</p><p>{o.deliveryMethod}</p><p>{o.courier}</p>{o.trackingNo && <p className="font-mono">{o.trackingNo}</p>}</div>
      </div>
      <table className="w-full border border-black">
        <thead className="bg-gray-100"><tr><th className="border border-black px-2 py-1.5 w-10">✓</th><th className="border border-black px-2 py-1.5 text-left">Book</th><th className="border border-black px-2 py-1.5 w-20">Qty</th></tr></thead>
        <tbody>{o.items.map((i) => <tr key={i.code}><td className="border border-black px-2 py-2 text-center">☐</td><td className="border border-black px-2 py-2">{i.title}</td><td className="border border-black px-2 py-2 text-center font-bold text-base">{i.qty}</td></tr>)}</tbody>
        <tfoot><tr className="font-bold"><td className="border border-black" /><td className="border border-black px-2 py-1.5 text-right">Total copies</td><td className="border border-black px-2 py-1.5 text-center text-base">{o.copies}</td></tr></tfoot>
      </table>
      {o.note && <p className="mt-3"><b>Customer note:</b> {o.note}</p>}
      {o.adminNote && <p className="mt-1"><b>Office note:</b> {o.adminNote}</p>}
      <div className="flex justify-between mt-16 text-xs"><div className="border-t border-black w-40 pt-1 text-center">Packed by</div><div className="border-t border-black w-40 pt-1 text-center">Checked by</div></div>
    </div>
  );
}

function Invoice({ o, inst }) {
  const cod = codOf(o);
  return (
    <div className="sheet p-8 text-sm">
      <div className="flex justify-between items-start border-b-2 border-indigo-800 pb-3">
        <Sender inst={inst} />
        <div className="text-right"><p className="text-2xl font-black text-indigo-800">INVOICE</p><p className="font-mono">{o.orderNo}</p><p className="text-xs">{d(o.createdAt)}</p></div>
      </div>
      <div className="grid grid-cols-2 gap-6 my-4">
        <div><p className="text-xs uppercase text-gray-500">Bill to</p><p className="font-bold text-base">{o.name}</p>{o.institution && <p>{o.institution}</p>}<p>{o.phone}</p><p>{o.address}</p></div>
        <div className="text-right"><p className="text-xs uppercase text-gray-500">Payment</p><p>{o.paymentMethod || "Cash on delivery"}</p>{o.transactionId && <p className="font-mono">TrxID {o.transactionId}</p>}<p className="font-bold">{o.paymentStatus === "Verified" ? "PAID" : "UNPAID"}</p></div>
      </div>
      <table className="w-full border border-gray-400">
        <thead className="bg-indigo-50"><tr className="text-left"><th className="border border-gray-400 px-2 py-1.5">#</th><th className="border border-gray-400 px-2 py-1.5">Book</th><th className="border border-gray-400 px-2 py-1.5 text-right">Price</th><th className="border border-gray-400 px-2 py-1.5 text-right">Our price</th><th className="border border-gray-400 px-2 py-1.5 text-right">Qty</th><th className="border border-gray-400 px-2 py-1.5 text-right">Amount</th></tr></thead>
        <tbody>{o.items.map((i, k) => <tr key={i.code}><td className="border border-gray-300 px-2 py-1.5">{k + 1}</td><td className="border border-gray-300 px-2 py-1.5">{i.title}</td><td className="border border-gray-300 px-2 py-1.5 text-right line-through text-gray-500">{tk(i.fullPrice)}</td><td className="border border-gray-300 px-2 py-1.5 text-right">{tk(i.unitPrice)}</td><td className="border border-gray-300 px-2 py-1.5 text-right">{i.qty}</td><td className="border border-gray-300 px-2 py-1.5 text-right">{tk(i.qty * i.unitPrice)}</td></tr>)}</tbody>
      </table>
      <div className="ml-auto w-72 mt-3 space-y-1">
        <div className="flex justify-between"><span>Printed price</span><span className="line-through text-gray-500">{tk(o.fullTotal)}</span></div>
        <div className="flex justify-between"><span>Books ({o.discountPercent}% off)</span><span>{tk(o.booksTotal)}</span></div>
        {o.extraDiscount > 0 && <div className="flex justify-between"><span>Extra discount{o.extraDiscountType === "percent" ? ` (${o.extraDiscountValue}%)` : ""}</span><span>−{tk(o.extraDiscount)}</span></div>}
        <div className="flex justify-between"><span>Delivery</span><span>{tk(o.deliveryFee)}</span></div>
        <div className="flex justify-between font-bold text-base border-t border-black pt-1"><span>Total</span><span>{tk(o.total)}</span></div>
        <div className="flex justify-between text-emerald-700"><span>You saved</span><span>{tk(o.fullTotal - o.booksTotal + (o.extraDiscount || 0))}</span></div>
        {cod > 0 && <div className="flex justify-between font-bold bg-black text-white px-2 py-1 rounded"><span>Pay on delivery</span><span>{tk(cod)}</span></div>}
      </div>
      <p className="text-center text-xs text-gray-500 mt-12">জাযাকাল্লাহু খাইরান — Thank you for your order.</p>
    </div>
  );
}

function Handover({ orders, inst }) {
  const couriers = [...new Set(orders.map((o) => o.courier).filter(Boolean))];
  const codTotal = orders.reduce((s, o) => s + codOf(o), 0);
  return (
    <div className="sheet p-8 text-[12px]">
      <div className="flex justify-between items-start border-b-2 border-black pb-3">
        <Sender inst={inst} />
        <div className="text-right"><p className="text-lg font-black">COURIER HANDOVER SHEET</p><p>Date: {new Date().toLocaleDateString("en-GB")}</p><p>Courier: {couriers.join(", ") || "________________"}</p></div>
      </div>
      <table className="w-full border border-black mt-4">
        <thead className="bg-gray-100"><tr className="text-left">{["#", "Order", "Recipient", "Phone", "Address", "Qty", "COD", "Tracking"].map((h) => <th key={h} className="border border-black px-1.5 py-1">{h}</th>)}</tr></thead>
        <tbody>{orders.map((o, i) => (
          <tr key={o._id}>
            <td className="border border-black px-1.5 py-1">{i + 1}</td><td className="border border-black px-1.5 py-1 font-mono">{o.orderNo}</td>
            <td className="border border-black px-1.5 py-1">{o.name}</td><td className="border border-black px-1.5 py-1">{o.phone}</td>
            <td className="border border-black px-1.5 py-1 max-w-[220px]">{o.address}</td><td className="border border-black px-1.5 py-1 text-center">{o.copies}</td>
            <td className="border border-black px-1.5 py-1 text-right">{codOf(o) ? tk(codOf(o)) : "Paid"}</td><td className="border border-black px-1.5 py-1 font-mono">{o.trackingNo}</td>
          </tr>
        ))}</tbody>
        <tfoot><tr className="font-bold"><td colSpan={5} className="border border-black px-1.5 py-1 text-right">{orders.length} parcels</td><td className="border border-black px-1.5 py-1 text-center">{orders.reduce((s, o) => s + o.copies, 0)}</td><td className="border border-black px-1.5 py-1 text-right">{tk(codTotal)}</td><td className="border border-black" /></tr></tfoot>
      </table>
      <div className="flex justify-between mt-16"><div className="border-t border-black w-52 pt-1 text-center">Handed over by (office)</div><div className="border-t border-black w-52 pt-1 text-center">Received by (courier) · name and signature</div></div>
    </div>
  );
}

export default function OrderPrint() {
  const [params] = useSearchParams();
  const type = params.get("type") || "label";
  const ids = params.get("ids") || "";
  const [orders, setOrders] = useState(null);
  const [inst, setInst] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.get(`/orders?ids=${ids}`), api.get("/settings")])
      .then(([o, s]) => { setOrders((o.data.orders || []).filter((x) => !["Cancelled", "Returned"].includes(x.status) || ids.split(",").length === 1)); setInst(s.data || {}); })
      .catch((e) => setError(errMsg(e)));
  }, [ids]);

  useEffect(() => { document.title = `${TITLES[type] || "Orders"} — Al Bayan`; }, [type]);

  return (
    <div className="bg-gray-100 min-h-screen print:bg-white">
      <style>{`
        @media print { @page { size: A4; margin: ${type === "label" ? "8mm" : "10mm"}; } .sheet { break-after: page; box-shadow: none !important; margin: 0 !important; } .label { break-inside: avoid; } }
      `}</style>
      <div className="flex items-center justify-between max-w-[210mm] mx-auto py-4 print:hidden">
        <p className="font-semibold">{TITLES[type]} · {orders?.length ?? "…"} order(s)</p>
        <Button icon={Printer} onClick={() => window.print()} disabled={!orders?.length}>Print</Button>
      </div>
      {error ? <ErrorBox error={error} /> : !orders ? <Spinner /> : (
        <div className="max-w-[210mm] mx-auto">
          {type === "label" && <div className="grid grid-cols-2 gap-3 bg-white p-3 print:p-0">{orders.map((o) => <Label key={o._id} o={o} inst={inst} />)}</div>}
          {type === "slip" && orders.map((o) => <div key={o._id} className="bg-white shadow mb-4"><Slip o={o} inst={inst} /></div>)}
          {type === "invoice" && orders.map((o) => <div key={o._id} className="bg-white shadow mb-4"><Invoice o={o} inst={inst} /></div>)}
          {type === "handover" && <div className="bg-white shadow"><Handover orders={orders} inst={inst} /></div>}
        </div>
      )}
    </div>
  );
}
