import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Package, Search, CheckCircle2, Circle, Truck, XCircle, Phone } from "lucide-react";
import api from "../../services/api";
import SEO from "../../components/SEO";
import { statusLabel } from "../../components/ui";

const STEPS = [
  { key: "New", bn: "অর্ডার গ্রহণ", en: "Order received" },
  { key: "Confirmed", bn: "নিশ্চিত", en: "Confirmed" },
  { key: "Packed", bn: "প্যাক করা হয়েছে", en: "Packed" },
  { key: "Shipped", bn: "কুরিয়ারে পাঠানো", en: "Shipped" },
  { key: "Delivered", bn: "ডেলিভারি সম্পন্ন", en: "Delivered" },
];
const tk = (n) => "৳" + Number(n || 0).toLocaleString("en-IN");
const fmt = (d) => (d ? new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "");

export default function TrackOrder() {
  const [params] = useSearchParams();
  const [orderNo, setOrderNo] = useState(params.get("order") || "");
  const [phone, setPhone] = useState(params.get("phone") || "");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [en, setEn] = useState(() => localStorage.getItem("ab-lang") === "en");

  const track = async (e) => {
    e?.preventDefault();
    const mobile = phone.replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/\D/g, "").replace(/^880/, "0");
    if (!orderNo.trim() || mobile.length < 11) {
      setError(en ? "Enter your order number and the mobile number used for the order." : "অর্ডার নম্বর ও অর্ডারের মোবাইল নম্বর লিখুন।");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const r = await api.get(`/public/orders/track?orderNo=${encodeURIComponent(orderNo.trim())}&phone=${mobile}`);
      setOrder(r.data.order || r.data);
    } catch (err) {
      setOrder(null);
      setError(err.response?.status === 404 ? (en ? "No order found with this number and mobile." : "এই নম্বর ও মোবাইলে কোনো অর্ডার পাওয়া যায়নি।") : (en ? "Could not check right now. Please try again." : "এখন দেখা যাচ্ছে না, আবার চেষ্টা করুন।"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (params.get("order") && params.get("phone")) track();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopped = order && ["Cancelled", "Returned"].includes(order.status);
  const stepIdx = order ? STEPS.findIndex((s) => s.key === order.status) : -1;

  return (
    <div className="relative min-h-screen bg-stone-100 text-gray-900 overflow-hidden" style={{ fontFamily: "'Hind Siliguri', system-ui, sans-serif" }}>
      <SEO title="Track Order | Al Bayan Institute" description="Track your Al Bayan book order." />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-indigo-50 to-transparent" aria-hidden="true" />
      <header className="relative bg-white/90 backdrop-blur-xl border-b border-gray-200/80">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold"><img src="/AlBayanLogo.png" alt="" className="w-9 h-9" />Al Bayan Institute</Link>
          <div className="flex items-center gap-2 text-sm">
            <button onClick={() => { setEn(!en); try { localStorage.setItem("ab-lang", en ? "bn" : "en"); } catch { /* blocked */ } }} className="px-3 py-1.5 rounded-full border border-gray-300 font-semibold hover:border-indigo-300 hover:text-indigo-700 transition">{en ? "বাংলা" : "English"}</button>
            <Link to="/order" className="px-3 py-1.5 rounded-full bg-indigo-600 text-white font-semibold shadow-sm shadow-indigo-600/25 hover:bg-indigo-700 transition">{en ? "Order books" : "বই অর্ডার"}</Link>
          </div>
        </div>
      </header>

      <main className="relative max-w-3xl mx-auto px-4 py-10">
        <Link to="/" className="group inline-flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-700 transition mb-5"><ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />{en ? "Home" : "হোম"}</Link>
        <h1 className="text-3xl font-extrabold text-indigo-800 flex items-center gap-3"><span className="w-12 h-12 rounded-2xl bg-white ring-1 ring-indigo-100 shadow-sm flex items-center justify-center flex-shrink-0"><Package className="w-6 h-6" /></span>{en ? "Track your order" : "অর্ডার ট্র্যাক করুন"}</h1>
        <p className="text-gray-600 mt-3">{en ? "Enter the order number you received and your mobile number." : "অর্ডারের সময় পাওয়া নম্বর এবং আপনার মোবাইল নম্বর লিখুন।"}</p>

        <form onSubmit={track} className="mt-6 bg-white rounded-2xl p-5 shadow-lg shadow-gray-900/5 ring-1 ring-gray-200/70 grid sm:grid-cols-[1fr_1fr_auto] gap-3">
          <input value={orderNo} onChange={(e) => setOrderNo(e.target.value)} placeholder={en ? "Order no, e.g. AB261217-X4K2" : "অর্ডার নং, যেমন AB261217-X4K2"} className="px-4 py-3 rounded-xl border-[1.5px] border-gray-300 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 outline-none transition font-mono" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder={en ? "Mobile, 01XXXXXXXXX" : "মোবাইল, ০১XXXXXXXXX"} className="px-4 py-3 rounded-xl border-[1.5px] border-gray-300 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/15 outline-none transition" />
          <button disabled={loading} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/25 hover:bg-indigo-700 transition active:scale-[0.98] disabled:opacity-60"><Search className="w-4 h-4" />{loading ? "..." : en ? "Track" : "দেখুন"}</button>
        </form>
        {error && <p className="mt-4 text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>}

        {order && (
          <section className="mt-6 bg-white rounded-2xl p-6 shadow-lg shadow-gray-900/5 ring-1 ring-gray-200/70 animate-fade-up">
            <div className="flex flex-wrap justify-between gap-3">
              <div><p className="text-sm text-gray-500">{en ? "Order" : "অর্ডার"}</p><p className="font-mono font-bold text-lg">{order.orderNo}</p><p className="text-sm text-gray-500">{fmt(order.createdAt)}</p></div>
              <div className="text-right"><p className="text-sm text-gray-500">{en ? "Total" : "মোট"}</p><p className="font-bold text-2xl text-indigo-700">{tk(order.total)}</p><p className="text-sm">{order.paymentStatus === "Verified" ? <span className="text-emerald-700 font-semibold">{en ? "Payment verified" : "পেমেন্ট যাচাই হয়েছে"}</span> : <span className="text-amber-700">{en ? "Payment being checked" : "পেমেন্ট যাচাই চলছে"}</span>}</p></div>
            </div>

            {stopped ? (
              <div className="mt-6 flex items-center gap-3 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-red-800"><XCircle className="w-6 h-6" /><b>{order.status === "Cancelled" ? (en ? "This order was canceled." : "অর্ডারটি বাতিল হয়েছে।") : (en ? "This order was returned." : "অর্ডারটি ফেরত এসেছে।")}</b></div>
            ) : (
              <ol className="mt-6 grid grid-cols-5 gap-1">
                {STEPS.map((s, i) => {
                  const done = i <= stepIdx;
                  return (
                    <li key={s.key} className="text-center">
                      <div className={`h-1.5 rounded-full mb-2 transition-colors ${done ? "bg-gradient-to-r from-emerald-400 to-emerald-600" : "bg-gray-200"}`} />
                      {done ? <CheckCircle2 className="w-6 h-6 mx-auto text-emerald-600" /> : <Circle className="w-6 h-6 mx-auto text-gray-300" />}
                      <p className={`text-xs mt-1 ${done ? "font-bold text-gray-900" : "text-gray-400"}`}>{en ? s.en : s.bn}</p>
                    </li>
                  );
                })}
              </ol>
            )}

            {(order.courier || order.trackingNo) && (
              <div className="mt-6 rounded-xl bg-indigo-50 px-4 py-3 flex items-center gap-3"><Truck className="w-5 h-5 text-indigo-700" /><span>{order.courier}{order.trackingNo ? <> · {en ? "Tracking" : "ট্র্যাকিং"}: <b className="font-mono">{order.trackingNo}</b></> : null}</span></div>
            )}

            {order.items?.length > 0 && (
              <ul className="mt-6 divide-y divide-gray-100 text-sm">{order.items.map((it) => <li key={it.code} className="flex justify-between py-2"><span>{it.title}</span><b>× {it.qty}</b></li>)}</ul>
            )}

            {order.history?.length > 0 && (
              <div className="mt-6">
                <p className="font-bold mb-2">{en ? "Updates" : "আপডেট"}</p>
                <ul className="space-y-2 text-sm">{[...order.history].reverse().map((h, i) => <li key={i} className="flex gap-3"><span className="text-gray-400 whitespace-nowrap">{fmt(h.at || h.date)}</span><span><b>{statusLabel(h.status)}</b>{h.note ? ` · ${h.note}` : ""}</span></li>)}</ul>
              </div>
            )}
          </section>
        )}

        <p className="mt-8 text-sm text-gray-600 flex items-center gap-2"><Phone className="w-4 h-4" />{en ? "Questions? Call or WhatsApp" : "প্রশ্ন থাকলে কল বা হোয়াটসঅ্যাপ করুন"} <a className="font-bold text-indigo-700" href="tel:+8801733235384">01733-235384</a></p>
      </main>
    </div>
  );
}
