import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, ClipboardCheck, PackageCheck, Phone, Search, ShoppingCart, Store, Truck, XCircle } from "lucide-react";
import api from "../../services/api";
import SEO from "../../components/SEO";
import OrderHeader from "../../components/OrderHeader";
import { PHONE, PHONE_TEL, bnNum, cleanPhone, heading, isMobile, toEnDigits, useOrderLang } from "./orderShared";

const T = {
  bn: {
    seo: "অর্ডার ট্র্যাক করুন",
    order: "বই অর্ডার",
    h1: "আপনার বই এখন কোথায়?",
    label: "মোবাইল নম্বর অথবা অর্ডার নম্বর লিখুন",
    ph: "01XXXXXXXXX",
    go: "দেখুন",
    wait: "খোঁজা হচ্ছে...",
    short: "১১ সংখ্যার মোবাইল নম্বর অথবা পুরো অর্ডার নম্বর লিখুন।",
    none: "এই নম্বরে কোনো অর্ডার পাওয়া যায়নি। অর্ডারের সময় যে মোবাইল নম্বর দিয়েছিলেন সেটি লিখুন।",
    many: "অনেকবার খোঁজা হয়েছে। কয়েক মিনিট পর আবার চেষ্টা করুন।",
    fail: "এখন দেখা যাচ্ছে না। একটু পর আবার চেষ্টা করুন।",
    found: (n) => `${bnNum(n)}টি অর্ডার পাওয়া গেছে`,
    oid: "অর্ডার নম্বর",
    help: "প্রশ্ন আছে? কল করুন",
    tracking: "কুরিয়ার ট্র্যাকিং নম্বর",
    steps: ["অর্ডার পেয়েছি", "প্রস্তুত হচ্ছে", "পাঠানো হয়েছে", "পৌঁছে গেছে"],
    pickupSteps: ["অর্ডার পেয়েছি", "প্রস্তুত হচ্ছে", "বই প্রস্তুত", "বুঝে নিয়েছেন"],
    say: ["আপনার অর্ডার পেয়েছি। শীঘ্রই ফোন করে নিশ্চিত করব।", "অর্ডার নিশ্চিত হয়েছে। বই প্রস্তুত করা হচ্ছে।", "বই কুরিয়ারে পাঠানো হয়েছে।", "বই পৌঁছে গেছে। জাযাকাল্লাহু খাইরান!"],
    pickupSay: ["আপনার অর্ডার পেয়েছি। শীঘ্রই ফোন করে নিশ্চিত করব।", "অর্ডার নিশ্চিত হয়েছে। বই প্রস্তুত করা হচ্ছে।", "বই প্রস্তুত। অফিস থেকে নিয়ে যেতে পারেন।", "আপনি বই বুঝে নিয়েছেন। জাযাকাল্লাহু খাইরান!"],
    Cancelled: "অর্ডারটি বাতিল হয়েছে।",
    Returned: "অর্ডারটি ফেরত এসেছে।",
  },
  en: {
    seo: "Track your order",
    order: "Order books",
    h1: "Where are your books?",
    label: "Enter your mobile number or order number",
    ph: "01XXXXXXXXX",
    go: "Track",
    wait: "Looking...",
    short: "Enter an 11-digit mobile number or the full order number.",
    none: "No order found. Enter the mobile number you gave when ordering.",
    many: "Too many searches. Please try again in a few minutes.",
    fail: "Could not check right now. Please try again shortly.",
    found: (n) => `${n} orders found`,
    oid: "Order number",
    help: "Questions? Call",
    tracking: "Courier tracking number",
    steps: ["Received", "Preparing", "Sent", "Delivered"],
    pickupSteps: ["Received", "Preparing", "Ready", "Collected"],
    say: ["We have your order and will call soon to confirm it.", "Your order is confirmed. We are preparing the books.", "Your books have been sent by courier.", "Your books have been delivered. JazakAllahu khairan!"],
    pickupSay: ["We have your order and will call soon to confirm it.", "Your order is confirmed. We are preparing the books.", "Your books are ready to collect from the office.", "You have collected your books. JazakAllahu khairan!"],
    Cancelled: "This order was canceled.",
    Returned: "This order was returned.",
  },
};

// The office works with five statuses; the customer sees four simple steps.
const STEP = { New: 0, Confirmed: 1, Packed: 1, Shipped: 2, Delivered: 3 };
const PICKUP_STEP = { ...STEP, Packed: 2 };

// Whatever was typed, as a mobile number or an order number. Empty if it is neither.
const readQuery = (s) => {
  const phone = cleanPhone(s);
  if (isMobile(phone) && !/[a-z]/i.test(s)) return phone;
  const no = toEnDigits(s).trim();
  return /[a-z]/i.test(no) && no.replace(/[^a-z\d]/gi, "").length >= 8 ? no : "";
};

export default function TrackOrder() {
  const [params] = useSearchParams();
  const [lang, switchLang] = useOrderLang();
  const [text, setText] = useState(params.get("q") || params.get("order") || params.get("phone") || "");
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState(""); // a key of T
  const [loading, setLoading] = useState(false);
  const t = T[lang];
  const en = lang === "en";

  const track = async (e) => {
    e?.preventDefault();
    const q = readQuery(text);
    setOrders([]);
    setError(q ? "" : "short");
    if (!q) return;
    setLoading(true);
    try {
      const { data } = await api.get("/public/orders/track", { params: { q } });
      setOrders(data.orders);
    } catch (err) {
      setError({ 404: "none", 400: "short", 429: "many" }[err.response?.status] || "fail");
    } finally {
      setLoading(false);
    }
  };

  // Links from the order page already carry the number.
  useEffect(() => {
    if (text) track();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-stone-100 text-gray-900 pb-10" style={{ fontFamily: "'Hind Siliguri', system-ui, sans-serif" }}>
      <SEO title="Track Order | Al Bayan Institute" description="Track your Al Bayan book order with your mobile number or order number." />
      <OrderHeader lang={lang} onLang={switchLang} to="/order" label={t.order} icon={ShoppingCart} />

      <main className="max-w-2xl mx-auto px-3.5 pt-6">
        <form onSubmit={track} className="bg-white rounded-2xl px-4 sm:px-6 py-6 shadow-sm border border-gray-100">
          <h1 className="text-3xl font-extrabold leading-tight" style={heading}>{t.h1}</h1>
          <label className="block mt-3">
            <span className="block text-[17px] text-gray-700 mb-2">{t.label}</span>
            <input value={text} onChange={(e) => { setText(e.target.value); setError(""); }} placeholder={t.ph} maxLength={40} autoComplete="tel" aria-invalid={!!error} className="block w-full px-4 py-4 rounded-xl border-[1.5px] border-gray-300 text-xl font-bold placeholder:text-gray-400 placeholder:font-normal outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10" />
          </label>
          <button disabled={loading} className="mt-3 w-full h-14 rounded-xl bg-indigo-600 text-white text-xl font-extrabold inline-flex items-center justify-center gap-2 hover:bg-indigo-700 transition active:scale-[0.99] disabled:opacity-70" style={heading}>
            <Search className="w-5 h-5" /> {loading ? t.wait : t.go}
          </button>
          {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-red-700 font-semibold">{t[error]}</p>}
        </form>

        <div aria-live="polite">
          {orders.length > 1 && <p className="mt-5 px-1 font-bold text-gray-700">{t.found(orders.length)}</p>}
          {orders.map((o) => <OrderCard key={o.orderNo} o={o} t={t} en={en} />)}
        </div>

        <a href={`tel:${PHONE_TEL}`} className="mt-5 flex items-center justify-center gap-2 py-2 text-[15px] text-gray-700">
          <Phone className="w-4 h-4 text-indigo-700" /> {t.help} <b className="text-indigo-700">{PHONE}</b>
        </a>
      </main>
    </div>
  );
}

function OrderCard({ o, t, en }) {
  const num = (n) => (en ? String(n) : bnNum(n));
  const date = (d) => (d ? new Date(d).toLocaleDateString(en ? "en-GB" : "bn-BD", { day: "numeric", month: "long" }) : "");
  const stopped = o.status === "Cancelled" || o.status === "Returned";
  const at = (o.pickup ? PICKUP_STEP : STEP)[o.status] ?? 0;
  const steps = o.pickup ? t.pickupSteps : t.steps;
  const Icon = stopped ? XCircle : [ClipboardCheck, PackageCheck, o.pickup ? Store : Truck, CheckCircle2][at];
  const dates = [o.createdAt, null, o.shippedAt, o.deliveredAt];

  return (
    <section className="mt-3 bg-white rounded-2xl px-4 sm:px-6 py-5 shadow-sm border border-gray-100">
      <div className="flex items-center gap-3">
        <span className={`w-14 h-14 rounded-2xl grid place-items-center flex-shrink-0 ${stopped ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}><Icon className="w-7 h-7" /></span>
        <h2 className="text-xl font-extrabold leading-snug" style={heading}>{stopped ? t[o.status] : (o.pickup ? t.pickupSay : t.say)[at]}</h2>
      </div>

      {!stopped && (
        <ol className="mt-5 grid grid-cols-4 gap-1.5">
          {steps.map((name, i) => (
            <li key={name} aria-current={i === at ? "step" : undefined} className="text-center">
              <span className={`block h-2 rounded-full ${i <= at ? "bg-green-600" : "bg-gray-200"}`} aria-hidden="true" />
              <span className={`block mt-1.5 text-sm leading-tight ${i === at ? "font-bold text-green-700" : i < at ? "text-gray-700" : "text-gray-500"}`}>{name}</span>
              {i <= at && dates[i] && <span className="block text-[13px] text-gray-500">{date(dates[i])}</span>}
            </li>
          ))}
        </ol>
      )}

      {!stopped && !o.pickup && (o.courier || o.trackingNo) && (
        <p className="mt-4 rounded-xl bg-stone-100 px-3.5 py-3 text-[15px]">
          <b>{o.courier}</b>{o.trackingNo && <>{o.courier && <br />}{t.tracking}: <b className="select-all break-all">{o.trackingNo}</b></>}
        </p>
      )}

      <p className="mt-4 pt-3 border-t border-gray-100 text-[15px] text-gray-700">{(o.items || []).map((i) => `${i.title} × ${num(i.qty)}`).join(", ")}</p>
      <p className="mt-1 text-sm text-gray-500">{t.oid}: <span className="font-semibold">{o.orderNo}</span></p>
    </section>
  );
}
