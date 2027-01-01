import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Gift,
  MapPin,
  MessageCircle,
  Package,
  PackageSearch,
  Phone,
  Plus,
  Store,
  Truck,
} from "lucide-react";
import SEO from "../../components/SEO";
import OrderHeader from "../../components/OrderHeader";
import BookPreview from "../../components/BookPreview";
import api from "../../services/api";
import { fileUrl } from "../../components/ui";
import { PHONE, PHONE_TEL, bnNum, cleanPhone, hasInside, heading, isMobile, toEnDigits, useOrderLang } from "./orderShared";

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

// Google Apps Script web-app URL that keeps a backup copy of each order in the Google Sheet.
const ORDER_ENDPOINT = "https://script.google.com/macros/s/AKfycbx5Pb9fVG5RfTdiTCxjFHTyICUskGqKyZ428TcXqyuu5YxKid_0uDJnSwG4XpsvX-Xy/exec";
const WHATSAPP = "8801733235384";
const BKASH = "01727723883";
const BANK_ACCOUNT = "20503090200199202";
const BULK = 10; // copies in total for the 30% price
const NUDGE_FROM = 5; // copies from which we mention how few are left for the 30% price

// Shown until the list saved by the admin (Books and Prices) arrives, or if it cannot be loaded.
const BOOKS = [
  { id: "k1", cover: "/order/k1.jpg", bn: "কায়েদাতুল বায়ান কিডস-১", en: "Qayedatul Bayan Kids 1", sbn: "কিডস-১", sen: "Kids 1", full: 230, d20: 184, d30: 161 },
  { id: "k2", cover: "/order/k2.jpg", bn: "কায়েদাতুল বায়ান কিডস-২", en: "Qayedatul Bayan Kids 2", sbn: "কিডস-২", sen: "Kids 2", full: 210, d20: 168, d30: 147 },
  { id: "k3", cover: "/order/k3.jpg", bn: "কায়েদাতুল বায়ান কিডস-৩", en: "Qayedatul Bayan Kids 3", sbn: "কিডস-৩", sen: "Kids 3", full: 190, d20: 152, d30: 133 },
  { id: "k4", cover: "/order/k4.jpg", bn: "কায়েদাতুল বায়ান কিডস-৪", en: "Qayedatul Bayan Kids 4", sbn: "কিডস-৪", sen: "Kids 4", full: 175, d20: 140, d30: 123 },
  { id: "tj", cover: "/order/tj.jpg", bn: "তাজভীদুল বায়ান", en: "Tajweedul Bayan", sbn: "তাজভীদুল বায়ান", sen: "Tajweedul Bayan", full: 220, d20: 176, d30: 154 },
];

// Values are stored in Bangla so every order looks the same in the sheet.
const OFFICE = "অফিস থেকে সংগ্রহ";
const DELIVERY = [
  { value: "সিলেট শহরের ভেতরে কুরিয়ার", fee: 60, icon: Truck, bn: "সিলেট শহরের ভেতরে", en: "Inside Sylhet city" },
  { value: "সিলেট শহরের বাইরে কুরিয়ার", fee: 120, icon: Package, bn: "সিলেট শহরের বাইরে", en: "Outside Sylhet city" },
  { value: OFFICE, fee: 0, icon: Store, bn: "নিজে অফিস থেকে নেব", en: "I will pick up from the office" },
];
const fromCatalog = (b) => ({
  id: b.code, bn: b.title, en: b.titleEn || b.title, sbn: b.shortBn || b.title, sen: b.shortEn || b.titleEn || b.title,
  cover: fileUrl(b.cover), full: b.full, d20: b.d20, d30: b.d30,
});
const PERSONAL = "ব্যক্তিগত";
const INSTITUTION = "মাদ্রাসা/প্রতিষ্ঠান";
const BKASH_PAY = "বিকাশ";
const BANK_PAY = "ইসলামী ব্যাংক";

/* ------------------------------------------------------------------ */
/* Text                                                                */
/* ------------------------------------------------------------------ */

const T = {
  bn: {
    seo: "প্রি-অর্ডার: কায়েদাতুল বায়ান সিরিজ",
    track: "অর্ডার ট্র্যাক",
    steps: ["বই", "ঠিকানা", "টাকা"],
    stepOf: (n) => `ধাপ ${bnNum(n)}/৩`,
    h1: "কায়েদাতুল বায়ান সিরিজ",
    pre: "প্রি-অর্ডার চলছে",
    offer: "সব বইয়ে ২০% ছাড়। মোট ১০ কপি নিলে ৩০%।",
    s1: "কোন বই নেবেন?",
    s2: "বই কোথায় পাঠাব?",
    s3: "টাকা পাঠিয়ে অর্ডার শেষ করুন",
    cover: "বইয়ের কভার",
    inside: "ভেতরে দেখুন",
    take: "নিন",
    less: "এক কপি কমান",
    more: "এক কপি বাড়ান",
    copiesOf: "কপি সংখ্যা",
    set: (n) => `পুরো সেট নিন (${n}টি বই)`,
    nudge: (n) => `আর ${bnNum(n)} কপি নিলেই সব বইয়ে ৩০% ছাড়!`,
    yay: (s) => `৩০% ছাড় পেয়েছেন, বেঁচে গেল ${s}`,
    booksE: "আগে অন্তত একটি বই নিন",
    dlvE: "একটি বেছে নিন",
    free: "ফ্রি",
    office: "সুবিদবাজার, আইয়ুব কমপ্লেক্স, দ্বিতীয় তলা, সিলেট। বই প্রস্তুত হলে আমরা ফোন করব।",
    name: "আপনার নাম",
    nameE: "আপনার নাম লিখুন",
    phone: "মোবাইল নম্বর",
    phoneE: "১১ সংখ্যার মোবাইল নম্বর লিখুন",
    addr: "পূর্ণ ঠিকানা",
    addrP: "গ্রাম/বাসা, থানা, জেলা",
    addrE: "বই পাঠানোর ঠিকানা লিখুন",
    extra: "প্রতিষ্ঠানের নাম বা কিছু বলার থাকলে লিখুন",
    opt: "(না লিখলেও চলবে)",
    inst: "মাদ্রাসা / প্রতিষ্ঠানের নাম",
    note: "কিছু বলার থাকলে",
    pB: "বিকাশ",
    pI: "ব্যাংক",
    p1B: "এই বিকাশ নম্বরে সেন্ড মানি করুন",
    p1I: "এই ব্যাংক হিসাবে টাকা জমা দিন",
    bank: "ইসলামী ব্যাংক, জিন্দাবাজার শাখা, সিলেট। হিসাবের নাম: Saidul Hasan",
    p2: "ঠিক এই পরিমাণ টাকা পাঠান",
    p3: "ট্রানজেকশন আইডি (TrxID) লিখুন",
    trxH: "টাকা পাঠানোর পর বিকাশের মেসেজে TrxID লেখা থাকে।",
    trxHI: "জমার রসিদ বা মেসেজে লেখা থাকে।",
    trxP: "যেমন: BKX7A9C2DQ",
    trxE: "ট্রানজেকশন আইডি লিখুন",
    payerI: "যে নামে টাকা পাঠিয়েছেন",
    payerE: "যে নামে টাকা পাঠিয়েছেন তা লিখুন",
    copy: "কপি",
    copied: "কপি হয়েছে",
    copyFail: "চেপে ধরে কপি করুন",
    booksL: "বই",
    dlvL: "ডেলিভারি",
    totalL: "মোট",
    edit: "বদলান",
    agree: "অর্ডার করলে আপনি",
    agreeL: "ডেলিভারি ও রিফান্ড নীতি",
    agree2: "মেনে নিচ্ছেন।",
    net: `ইন্টারনেট সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন, অথবা ${PHONE} নম্বরে কল করুন।`,
    notSaved: "দুঃখিত, অর্ডারটি জমা হয়নি। আবার চেষ্টা করুন, অথবা নিচের বাটনে চেপে WhatsApp-এ পাঠান।",
    trxUsed: `এই ট্রানজেকশন আইডি আগে একবার ব্যবহার হয়েছে। মিলিয়ে দেখুন, অথবা ${PHONE} নম্বরে কল করুন।`,
    waSend: "WhatsApp-এ অর্ডার পাঠান",
    back: "আগের ধাপ",
    next: "পরের ধাপ",
    go: "অর্ডার করুন",
    sending: "জমা হচ্ছে...",
    none: "বই বেছে নিন",
    copies: (n) => `${bnNum(n)} কপি`,
    help: "বুঝতে সমস্যা? কল করুন",
    polH: "ডেলিভারি ও রিফান্ড নীতি",
    dlvH: "ডেলিভারির সময়",
    // TODO(confirm with publisher): dispatch start date and delivery days.
    dlvP: [
      "বই ছাপা শেষ হলেই প্রি-অর্ডারের বই পাঠানো শুরু হবে। পাঠানোর আগে আমরা ফোন বা এসএমএসে জানিয়ে দেব।",
      "পাঠানোর পর সিলেট শহরের ভেতরে সাধারণত ১-২ দিনে এবং শহরের বাইরে ২-৫ কার্যদিবসে বই পৌঁছায়।",
      "অফিস থেকে নিতে চাইলে বই প্রস্তুত হলে আমরা ফোন করে জানাব।",
    ],
    refH: "বাতিল ও রিফান্ড",
    refP: [
      "বই পাঠানোর আগে যেকোনো সময় অর্ডার বাতিল করা যাবে। বাতিল করলে ৭ দিনের মধ্যে পুরো টাকা যে মাধ্যমে পাঠিয়েছেন সেখানে ফেরত দেওয়া হবে।",
      "ছাপা বা বাঁধাইয়ে ত্রুটি থাকলে, অথবা পরিবহনে বই নষ্ট হলে, বই হাতে পাওয়ার ৩ দিনের মধ্যে জানালে বিনা খরচে বদলে দেওয়া হবে।",
      `বাতিল বা রিফান্ডের জন্য ${PHONE} নম্বরে কল বা WhatsApp করুন, সাথে অর্ডার নং দিন।`,
    ],
    sell: "আল বায়ান প্রকাশনা, আল বায়ান ইনস্টিটিউটের প্রকাশনা বিভাগ",
    addrOff: "সুবিদবাজার, আইয়ুব কমপ্লেক্স, দ্বিতীয় তলা, সিলেট",
    foot: "দ্রষ্টব্য: মুদ্রাস্ফীতি বা কাঁচামালের মূল্য বৃদ্ধির কারণে বইয়ের মূল্য বাড়তে পারে।",
    doneH: "জাযাকাল্লাহু খাইরান!",
    doneP: "আপনার অর্ডার জমা হয়েছে। টাকা মিলিয়ে আমরা ফোন করে নিশ্চিত করব।",
    oid: "অর্ডার নম্বর",
    doneT: (p) => <>অর্ডার নম্বর মনে রাখতে হবে না। আপনার মোবাইল নম্বর <b className="whitespace-nowrap">{bnNum(p)}</b> দিয়েই অর্ডার ট্র্যাক করতে পারবেন।</>,
    doneB: "অর্ডার ট্র্যাক করুন",
    doneWa: "WhatsApp-এ কপি পাঠান",
  },
  en: {
    seo: "Pre-order: Qayedatul Bayan Series",
    track: "Track order",
    steps: ["Books", "Address", "Payment"],
    stepOf: (n) => `Step ${n} of 3`,
    h1: "Qayedatul Bayan Series",
    pre: "Pre-order now open",
    offer: "20% off every book. 30% off when you take 10 copies in total.",
    s1: "Which books would you like?",
    s2: "Where should we send them?",
    s3: "Send the money to finish",
    cover: "cover",
    inside: "Look inside",
    take: "Add",
    less: "One less",
    more: "One more",
    copiesOf: "copies",
    set: (n) => `Take the full set (${n} books)`,
    nudge: (n) => `Add ${n} more ${n === 1 ? "copy" : "copies"} to get 30% off every book!`,
    yay: (s) => `You get 30% off and save ${s}`,
    booksE: "Please add at least one book first",
    dlvE: "Please choose one",
    free: "Free",
    office: "Subidbazar, Ayub Complex, 2nd floor, Sylhet. We will call you when the books are ready.",
    name: "Your name",
    nameE: "Enter your name",
    phone: "Mobile number",
    phoneE: "Enter an 11-digit mobile number",
    addr: "Full address",
    addrP: "House/village, thana, district",
    addrE: "Enter the delivery address",
    extra: "Add an institution name or a note",
    opt: "(optional)",
    inst: "Madrasa / institution name",
    note: "Anything else?",
    pB: "bKash",
    pI: "Bank",
    p1B: "Send Money to this bKash number",
    p1I: "Deposit to this bank account",
    bank: "Islami Bank, Zindabazar Branch, Sylhet. Account name: Saidul Hasan",
    p2: "Send exactly this amount",
    p3: "Enter the transaction ID (TrxID)",
    trxH: "The TrxID is in the bKash message you get after sending.",
    trxHI: "It is on the deposit slip or in the message.",
    trxP: "e.g. BKX7A9C2DQ",
    trxE: "Enter the transaction ID",
    payerI: "Name you sent the money from",
    payerE: "Enter the name you sent the money from",
    copy: "Copy",
    copied: "Copied",
    copyFail: "Long-press to copy",
    booksL: "Books",
    dlvL: "Delivery",
    totalL: "Total",
    edit: "Change",
    agree: "By ordering you agree to the",
    agreeL: "delivery and refund policy",
    agree2: "",
    net: `Connection problem. Please try again, or call ${PHONE}.`,
    notSaved: "Sorry, your order was not submitted. Please try again, or press the button below to send it on WhatsApp.",
    trxUsed: `This transaction ID was already used. Please check it, or call ${PHONE}.`,
    waSend: "Send order on WhatsApp",
    back: "Back",
    next: "Next",
    go: "Place order",
    sending: "Submitting...",
    none: "Choose your books",
    copies: (n) => `${n} ${n === 1 ? "copy" : "copies"}`,
    help: "Need help? Call",
    polH: "Delivery and refund policy",
    dlvH: "Delivery time",
    dlvP: [
      "Pre-ordered books are sent as soon as printing is finished. We will let you know by phone or SMS before sending.",
      "After dispatch, books usually arrive in 1-2 days inside Sylhet city and in 2-5 working days outside the city.",
      "If you chose office pickup, we will call you when your books are ready.",
    ],
    refH: "Cancellation and refund",
    refP: [
      "You can cancel your order any time before the books are sent. We refund the full amount within 7 days to the account you paid from.",
      "If a book has a printing or binding fault, or is damaged in transit, tell us within 3 days of receiving it and we will replace it free of charge.",
      `To cancel or ask for a refund, call or WhatsApp ${PHONE} with your order number.`,
    ],
    sell: "Al Bayan Publications, the publishing wing of Al Bayan Institute",
    addrOff: "Subidbazar, Ayub Complex, 2nd floor, Sylhet",
    foot: "Note: book prices may rise due to inflation or higher material costs.",
    doneH: "JazakAllahu khairan!",
    doneP: "Your order has been received. We will check your payment and call to confirm.",
    oid: "Order number",
    doneT: (p) => <>No need to remember the order number. You can track your order with your mobile number <b className="whitespace-nowrap">{p}</b>.</>,
    doneB: "Track this order",
    doneWa: "Send a copy on WhatsApp",
  },
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const clampQty = (v) => Math.min(999, Math.max(0, parseInt(toEnDigits(v), 10) || 0));

function makeOrderId() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `AB${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

// Saves the order. If the connection or the server fails, it tries again with
// the same order number, which the server never saves twice.
async function saveOrder(data) {
  for (let tries = 1; ; tries += 1) {
    try {
      return (await api.post("/public/orders", data, { timeout: 25000 })).data;
    } catch (err) {
      const status = err.response?.status || 0;
      if (tries >= 3 || (status >= 400 && status < 500)) throw err;
      await new Promise((r) => setTimeout(r, 1500 * tries));
    }
  }
}

const EMPTY = { institution: "", name: "", phone: "", address: "", delivery: "", payment: BKASH_PAY, payer: "", trx: "", note: "" };

// Phones often reload the page after a visit to the bKash app, so the
// unfinished order is kept until this tab is closed or the order is placed.
const DRAFT = "ab-order-draft";
function readDraft() {
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT));
    return { f: { ...EMPTY, ...d?.f }, qty: d?.qty || {}, attempt: d?.attempt };
  } catch {
    return { f: EMPTY, qty: {} };
  }
}
function writeDraft(d) {
  try {
    if (d) sessionStorage.setItem(DRAFT, JSON.stringify(d));
    else sessionStorage.removeItem(DRAFT);
  } catch {
    /* storage blocked */
  }
}

const inputCls = (bad) =>
  `block w-full px-4 py-3.5 rounded-xl border-[1.5px] text-[17px] font-medium bg-white text-gray-900 placeholder:text-gray-400 placeholder:font-normal transition focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 ${
    bad ? "border-red-600 bg-red-50/50" : "border-gray-300"
  }`;

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function OrderPage() {
  const [lang, switchLang] = useOrderLang();
  const [params, setParams] = useSearchParams();
  const [draft] = useState(readDraft);
  const [f, setF] = useState(draft.f);
  const [qty, setQty] = useState(draft.qty); // copies per book id
  const [catalog, setCatalog] = useState({ books: BOOKS, delivery: DELIVERY });
  const { books, delivery } = catalog;
  const [ready, setReady] = useState(false); // the admin's list has arrived, or could not be loaded
  const [errors, setErrors] = useState({});
  const [formErr, setFormErr] = useState("");
  const [extra, setExtra] = useState(!!(draft.f.institution || draft.f.note));
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);
  const [failedWa, setFailedWa] = useState(""); // WhatsApp link of an order that could not be saved
  const attemptRef = useRef(draft.attempt || { key: "", oid: "", sheet: false }); // the order being sent; trying again keeps its number
  const formRef = useRef(null);
  const titleRef = useRef(null);
  const policyRef = useRef(null);

  useEffect(() => {
    api.get("/public/orders/catalog").then(({ data }) => {
      if (!Array.isArray(data?.books)) return;
      const fee = Object.fromEntries((data.delivery || []).map((d) => [d.value, d.fee]));
      setCatalog({ books: data.books.map(fromCatalog), delivery: DELIVERY.map((d) => ({ ...d, fee: fee[d.value] ?? d.fee })) });
    }).catch(() => {}).finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!done) writeDraft({ f, qty, attempt: attemptRef.current });
  }, [f, qty, done]);

  const t = T[lang];
  const en = lang === "en";
  const num = (n) => (en ? String(n) : bnNum(n));
  const tk = (n) => "৳" + num(n.toLocaleString("en-IN"));

  const c = useMemo(() => {
    const copies = books.reduce((s, b) => s + (qty[b.id] || 0), 0);
    const bulk = copies >= BULK;
    const full = books.reduce((s, b) => s + (qty[b.id] || 0) * b.full, 0);
    const booksTotal = books.reduce((s, b) => s + (qty[b.id] || 0) * (bulk ? b.d30 : b.d20), 0);
    const del = copies ? delivery.find((d) => d.value === f.delivery)?.fee || 0 : 0;
    return { copies, bulk, full, books: booksTotal, del, total: booksTotal + del, pct: bulk ? 30 : 20 };
  }, [qty, f.delivery, books, delivery]);

  const office = f.delivery === OFFICE;
  const bkash = f.payment === BKASH_PAY;
  const chosen = books.filter((b) => qty[b.id]);
  const itemsText = chosen.map((b) => `${en ? b.sen : b.sbn} × ${num(qty[b.id])}`).join(", ");

  // What is missing in each step.
  const check = (n) => {
    if (n === 1) return { books: !c.copies };
    if (n === 2) return { delivery: !f.delivery, name: !f.name.trim(), phone: !isMobile(cleanPhone(f.phone)), address: !office && f.address.trim().length < 5 };
    return { trx: f.trx.trim().length < 4, payer: !bkash && f.payer.trim().length < 2 };
  };
  const ok = (n) => !Object.values(check(n)).some(Boolean);

  // The step is in the address, so the phone's Back button goes one step back.
  // A step cannot be opened before the ones in front of it are filled in.
  const wanted = Number(params.get("step")) || 1;
  const step = wanted >= 3 && ok(1) && ok(2) ? 3 : wanted >= 2 && ok(1) ? 2 : 1;
  const goTo = (n, replace = false) => {
    setErrors({});
    setFormErr("");
    setParams((p) => {
      const q = new URLSearchParams(p);
      if (n > 1) q.set("step", n);
      else q.delete("step");
      return q;
    }, { replace });
  };

  // An address that asks for a later step is corrected, so filling in this step
  // never jumps ahead by itself.
  useEffect(() => {
    if (ready && wanted !== step) goTo(step, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, wanted, step]);

  // The open sample pages are in the address too, so the phone's Back button closes them.
  const navigate = useNavigate();
  const insideBook = books.find((b) => b.id === params.get("inside") && hasInside(b.id));
  const openedInside = useRef(false);
  const openInside = (id) => {
    openedInside.current = true;
    setParams((p) => {
      const q = new URLSearchParams(p);
      q.set("inside", id);
      return q;
    });
  };
  const closeInside = () => {
    if (openedInside.current) {
      openedInside.current = false;
      navigate(-1);
      return;
    }
    setParams((p) => {
      const q = new URLSearchParams(p);
      q.delete("inside");
      return q;
    }, { replace: true });
  };

  const screen = done ? "done" : step;
  const firstScreen = useRef(true);
  useEffect(() => {
    if (firstScreen.current) {
      firstScreen.current = false;
      return;
    }
    window.scrollTo(0, 0);
    titleRef.current?.focus({ preventScroll: true });
  }, [screen]);

  const setValue = (k, v) => {
    setF((p) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: false }));
  };
  const set = (k) => (e) => setValue(k, e.target.value);
  const setBook = (id, v) => {
    setQty((p) => ({ ...p, [id]: clampQty(v) }));
    setErrors({});
  };
  const addSet = () => {
    setQty((p) => Object.fromEntries(books.map((b) => [b.id, clampQty((p[b.id] || 0) + 1)])));
    setErrors({});
  };
  const input = (k) => formRef.current?.querySelector(`[name="${k}"]`);
  const field = (k) => ({
    name: k,
    value: f[k],
    onChange: set(k),
    "aria-invalid": !!errors[k],
    className: inputCls(errors[k]),
  });

  function next(e) {
    e.preventDefault();
    if (sending) return;
    const bad = check(step);
    setErrors(bad);
    const first = Object.keys(bad).find((k) => bad[k]);
    if (first) {
      const el = input(first);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (step < 3) goTo(step + 1);
    else submit();
  }

  async function submit() {
    setFormErr("");
    setFailedWa("");
    const v = Object.fromEntries(Object.entries(f).map(([k, x]) => [k, x.trim()]));
    const phone = cleanPhone(v.phone);

    const key = JSON.stringify([v, qty]);
    if (attemptRef.current.key !== key) attemptRef.current = { key, oid: makeOrderId(), sheet: false };
    writeDraft({ f, qty, attempt: attemptRef.current });
    const items = chosen.map((b) => `${b.sbn} × ${qty[b.id]}`).join(", ");
    const data = {
      order_id: attemptRef.current.oid,
      lang,
      type: v.institution ? INSTITUTION : PERSONAL,
      institution: v.institution,
      name: v.name,
      phone,
      address: office ? OFFICE : v.address,
      delivery: v.delivery,
      ...Object.fromEntries(books.map((b) => [b.id, qty[b.id] || 0])),
      copies: c.copies,
      discount: c.pct + "%",
      full: c.full,
      books: c.books,
      delivery_fee: c.del,
      total: c.total,
      payment: v.payment,
      payer: bkash ? "" : v.payer, // the TrxID is enough to find a bKash payment
      trx: v.trx.toUpperCase(),
      note: v.note,
      items,
      source: "albayaninstitute.com/order",
    };
    const waLink = (oid) => {
      const msg =
        `আসসালামু আলাইকুম। আমি কায়েদাতুল বায়ান সিরিজ প্রি-অর্ডার করেছি।\nঅর্ডার নং: ${oid}\n` +
        (data.institution ? `প্রতিষ্ঠান: ${data.institution}\n` : "") +
        `নাম: ${data.name}\nমোবাইল: ${phone}\nঠিকানা: ${data.address}\nবই: ${items}\n` +
        `ডেলিভারি: ${data.delivery} (${c.del} টাকা)\nমোট: ${c.total} টাকা (${c.pct}% ছাড়)\n` +
        `পেমেন্ট: ${data.payment}, ${data.payer ? `প্রেরক: ${data.payer}, ` : ""}TrxID: ${data.trx}`;
      return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
    };

    setSending(true);
    // The order counts only when the institute database has it, because that is
    // what the office sees. The Google Sheet is a backup copy.
    let saved = null;
    let error = null;
    try {
      saved = await saveOrder(data);
    } catch (err) {
      error = err;
    }
    const status = error?.response?.status || 0;
    const refused = status >= 400 && status < 500; // the server said no, so there is no order to back up
    if (saved?.orderNo) data.order_id = saved.orderNo;
    if (ORDER_ENDPOINT && !refused && !attemptRef.current.sheet) {
      attemptRef.current.sheet = true;
      fetch(ORDER_ENDPOINT, { method: "POST", mode: "no-cors", keepalive: true, body: new URLSearchParams(data) }).catch(() => {});
    }
    setSending(false);
    if (!saved?.orderNo) {
      if (error?.response?.data?.code === "TRX_USED") {
        setErrors({ trx: "used" });
        setFormErr(t.trxUsed);
        input("trx")?.focus();
      } else if (refused && error.response.data?.message) {
        setFormErr(error.response.data.message);
      } else {
        setFormErr(status ? t.notSaved : t.net);
        setFailedWa(waLink(data.order_id));
      }
      return;
    }
    writeDraft(null);
    setDone({ oid: data.order_id, phone, itemsText, total: c.total, wa: waLink(data.order_id) });
    goTo(1, true);
  }

  return (
    <div className="min-h-screen bg-stone-100 text-gray-900 pb-28" style={{ fontFamily: "'Hind Siliguri', system-ui, sans-serif" }}>
      <SEO
        title={t.seo}
        description="কায়েদাতুল বায়ান কিডস ১-৪ ও তাজভীদুল বায়ান প্রি-অর্ডার করুন। ২০% ছাড়, ১০ কপি বা বেশি নিলে ৩০% ছাড়। Pre-order Qayedatul Bayan Kids 1-4 and Tajweedul Bayan from Al Bayan Publications, Sylhet."
        keywords="Qayedatul Bayan, কায়েদাতুল বায়ান, Tajweedul Bayan, তাজভীদুল বায়ান, Al Bayan Publications, আল বায়ান প্রকাশনা, pre-order, Sylhet"
        image="/order/k1.jpg"
        imageAlt="Qayedatul Bayan Kids 1 cover"
      />
      <OrderHeader lang={lang} onLang={switchLang} to="/track-order" label={t.track} icon={PackageSearch} />

      {!done && step === 1 && (
        <section className="text-white text-center px-5 pt-6 pb-7 bg-[radial-gradient(120%_90%_at_50%_0%,#cf2a3c_0%,#b82025_50%,#7a1418_100%)]">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3.5 py-1 text-sm font-semibold">
            <span className="w-2 h-2 rounded-full bg-green-400" /> {t.pre}
          </span>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold leading-tight" style={heading}>{t.h1}</h1>
          <p className="mt-1.5 font-semibold text-amber-200">{t.offer}</p>
        </section>
      )}

      <main className="max-w-2xl mx-auto px-3.5 pt-4">
        {done ? (
          <Card>
            <div className="text-center">
              <CheckCircle2 className="w-20 h-20 mx-auto text-green-600" strokeWidth={1.6} />
              <h1 ref={titleRef} tabIndex={-1} className="text-3xl font-extrabold text-green-700 mt-2 focus:outline-none" style={heading}>{t.doneH}</h1>
              <p className="mt-2 text-[17px]">{t.doneP}</p>
              <div className="mt-5 rounded-2xl bg-stone-100 px-4 py-3.5">
                <p className="text-sm text-gray-500">{t.oid}</p>
                <p className="text-2xl font-extrabold tracking-wide select-all">{done.oid}</p>
                <p className="mt-1 text-[15px] text-gray-700">{done.itemsText} · <b>{tk(done.total)}</b></p>
              </div>
              <p className="mt-4 text-[15px] text-gray-700">{t.doneT(done.phone)}</p>
              <Link to={`/track-order?q=${encodeURIComponent(done.oid)}`} className="mt-5 flex items-center justify-center gap-2 py-4 rounded-2xl bg-indigo-600 text-white text-xl font-extrabold hover:bg-indigo-700 transition" style={heading}>
                <PackageSearch className="w-6 h-6" /> {t.doneB}
              </Link>
              <a href={done.wa} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 px-4 py-2 text-green-700 font-bold hover:underline">
                <MessageCircle className="w-5 h-5" /> {t.doneWa}
              </a>
            </div>
          </Card>
        ) : (
          <form onSubmit={next} noValidate id="order-form" ref={formRef}>
            <Steps step={step} names={t.steps} num={num} onBack={goTo} />

            <Card>
              <p className="text-sm font-bold text-gray-500">{t.stepOf(step)}</p>
              <h2 ref={titleRef} tabIndex={-1} className="text-2xl font-extrabold text-gray-900 leading-tight mb-2 focus:outline-none" style={heading}>
                {[t.s1, t.s2, t.s3][step - 1]}
              </h2>

              {/* 1. Books */}
              {step === 1 && (
                <>
                  {books.map((b) => (
                    <BookRow
                      key={b.id}
                      book={b}
                      name={en ? b.en : b.bn}
                      price={c.bulk ? b.d30 : b.d20}
                      n={qty[b.id] || 0}
                      onChange={(v) => setBook(b.id, v)}
                      onInside={hasInside(b.id) ? () => openInside(b.id) : null}
                      tk={tk}
                      t={t}
                    />
                  ))}
                  {books.length > 1 && (
                    <button type="button" onClick={addSet} className="w-full mt-3 py-3 rounded-xl border-[1.5px] border-dashed border-indigo-600 text-indigo-700 text-[17px] font-bold hover:bg-indigo-50 transition">
                      + {t.set(num(books.length))}
                    </button>
                  )}
                  <div aria-live="polite">
                    {(c.bulk || c.copies >= NUDGE_FROM) && (
                      <p className={`mt-3 flex items-center gap-2 rounded-xl px-3.5 py-2.5 font-bold ${c.bulk ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800"}`}>
                        <Gift className="w-5 h-5 flex-shrink-0" /> {c.bulk ? t.yay(tk(c.full - c.books)) : t.nudge(BULK - c.copies)}
                      </p>
                    )}
                  </div>
                  {errors.books && <p role="alert" className="mt-3 font-bold text-red-600 text-center">{t.booksE}</p>}
                </>
              )}

              {/* 2. Delivery */}
              {step === 2 && (
                <>
                  <div className="grid gap-2.5 mt-3" role="radiogroup" aria-label={t.s2}>
                    {delivery.map((d) => {
                      const on = f.delivery === d.value;
                      return (
                        <label key={d.value} className={`flex items-center gap-3 rounded-xl border-2 px-3.5 py-3 text-[17px] font-bold cursor-pointer transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-indigo-600/20 ${on ? "border-indigo-600 bg-indigo-50/60 text-indigo-700" : errors.delivery ? "border-red-300" : "border-gray-200 hover:border-gray-300"}`}>
                          <input type="radio" name="delivery" value={d.value} checked={on} onChange={set("delivery")} className="sr-only" />
                          <d.icon className="w-6 h-6 flex-shrink-0" strokeWidth={1.8} />
                          <span className="flex-1">{en ? d.en : d.bn}</span>
                          <span className={d.fee ? "" : "text-green-700"}>{d.fee ? tk(d.fee) : t.free}</span>
                          <span className={`w-6 h-6 rounded-full border-2 grid place-items-center flex-shrink-0 ${on ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-300"}`}>{on && <Check className="w-4 h-4" strokeWidth={3} />}</span>
                        </label>
                      );
                    })}
                  </div>
                  {errors.delivery && <ErrorText>{t.dlvE}</ErrorText>}
                  {office && <p className="mt-2.5 flex gap-2 text-[15px] text-gray-700"><MapPin className="w-5 h-5 text-indigo-600 flex-shrink-0" /> {t.office}</p>}

                  <Field label={t.name} err={errors.name && t.nameE}>
                    <input {...field("name")} autoComplete="name" maxLength={80} />
                  </Field>
                  <Field label={t.phone} err={errors.phone && t.phoneE}>
                    <input {...field("phone")} type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" maxLength={20} />
                  </Field>
                  {!office && (
                    <Field label={t.addr} err={errors.address && t.addrE}>
                      <textarea {...field("address")} rows={2} autoComplete="street-address" placeholder={t.addrP} maxLength={300} />
                    </Field>
                  )}
                  {extra ? (
                    <>
                      <Field label={t.inst} hint={t.opt}>
                        <input {...field("institution")} autoComplete="organization" maxLength={120} />
                      </Field>
                      <Field label={t.note} hint={t.opt}>
                        <textarea {...field("note")} rows={2} maxLength={300} />
                      </Field>
                    </>
                  ) : (
                    <button type="button" onClick={() => setExtra(true)} className="mt-4 inline-flex items-center gap-1.5 text-left text-[15px] font-semibold text-indigo-700 hover:underline">
                      <Plus className="w-4 h-4 flex-shrink-0" /> {t.extra}
                    </button>
                  )}
                </>
              )}

              {/* 3. Payment */}
              {step === 3 && (
                <>
                  <div className="mt-3 rounded-xl bg-stone-100 px-3.5 py-3 text-[15px]">
                    <div className="flex justify-between gap-3">
                      <span className="text-gray-700">{itemsText}</span>
                      <button type="button" onClick={() => goTo(1)} className="flex-shrink-0 self-start font-bold text-indigo-700 underline">{t.edit}</button>
                    </div>
                    <p className="mt-1 font-semibold">{t.booksL} {tk(c.books)} + {t.dlvL} {c.del ? tk(c.del) : t.free} = {t.totalL} {tk(c.total)}</p>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1" role="radiogroup" aria-label={t.s3}>
                    {[[BKASH_PAY, t.pB], [BANK_PAY, t.pI]].map(([value, label]) => (
                      <label key={value} className={`rounded-lg py-2.5 text-center text-[17px] font-bold cursor-pointer transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-indigo-600/20 ${f.payment === value ? "bg-white text-indigo-700 shadow-sm" : "text-gray-600"}`}>
                        <input type="radio" name="payment" value={value} checked={f.payment === value} onChange={set("payment")} className="sr-only" />
                        {label}
                      </label>
                    ))}
                  </div>

                  <ol className="mt-4 space-y-5">
                    <PayStep n={num(1)} title={bkash ? t.p1B : t.p1I}>
                      <CopyBox key={f.payment} text={bkash ? BKASH : BANK_ACCOUNT} t={t} />
                      {!bkash && <p className="mt-1.5 text-sm text-gray-600">{t.bank}</p>}
                    </PayStep>
                    <PayStep n={num(2)} title={t.p2}>
                      <CopyBox text={String(c.total)} show={tk(c.total)} t={t} />
                    </PayStep>
                    <PayStep n={num(3)} title={t.p3}>
                      <input {...field("trx")} aria-label={t.p3} maxLength={40} autoComplete="off" autoCapitalize="characters" placeholder={t.trxP} />
                      {errors.trx === true ? <ErrorText>{t.trxE}</ErrorText> : <p className="mt-1.5 text-sm text-gray-600">{bkash ? t.trxH : t.trxHI}</p>}
                      {!bkash && (
                        <Field label={t.payerI} err={errors.payer && t.payerE}>
                          <input {...field("payer")} maxLength={60} autoComplete="off" />
                        </Field>
                      )}
                    </PayStep>
                  </ol>

                  {formErr && <p role="alert" className="mt-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-red-700 font-semibold">{formErr}</p>}
                  {failedWa && (
                    <a href={failedWa} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-green-600 text-white font-bold hover:bg-green-700">
                      <MessageCircle className="w-5 h-5" /> {t.waSend}
                    </a>
                  )}
                  <p className="mt-4 text-sm text-gray-500">
                    {t.agree} <a href="#policy" onClick={() => { policyRef.current.open = true; }} className="font-semibold text-indigo-700 underline">{t.agreeL}</a> {t.agree2}
                  </p>
                </>
              )}
            </Card>
          </form>
        )}

        <a href={`tel:${PHONE_TEL}`} className="flex items-center justify-center gap-2 py-2 mb-3 text-[15px] text-gray-700">
          <Phone className="w-4 h-4 text-indigo-700" /> {t.help} <b className="text-indigo-700">{PHONE}</b>
        </a>

        <details id="policy" ref={policyRef} className="group bg-white rounded-2xl px-4 sm:px-5 mb-4 border border-gray-100 scroll-mt-20">
          <summary className="flex items-center justify-between py-3.5 font-bold text-[15px] cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            {t.polH} <ChevronDown className="w-5 h-5 text-gray-400 transition group-open:rotate-180" />
          </summary>
          <div className="pb-4">
            <Policy title={t.dlvH} items={t.dlvP} />
            <Policy title={t.refH} items={t.refP} />
          </div>
        </details>
      </main>

      <footer className="text-center text-[13px] text-gray-500 px-4 pb-6 max-w-xl mx-auto">
        {t.sell}<br />{t.addrOff}<br />{t.foot}
      </footer>

      {insideBook && <BookPreview key={insideBook.id} code={insideBook.id} name={en ? insideBook.en : insideBook.bn} lang={lang} onClose={closeInside} />}

      {/* The one main button of every step */}
      {!done && (
        <div className="fixed inset-x-0 bottom-0 z-30 bg-white border-t border-gray-200 shadow-[0_-6px_20px_rgba(0,0,0,0.08)] pb-[env(safe-area-inset-bottom)]">
          <div className="max-w-2xl mx-auto px-3.5 py-2.5 flex items-center gap-3">
            {step > 1 && (
              <button type="button" onClick={() => goTo(step - 1)} aria-label={t.back} className="w-12 h-14 rounded-xl border-[1.5px] border-gray-300 grid place-items-center text-gray-700 flex-shrink-0 hover:border-indigo-300">
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <div className="flex-shrink-0 min-w-[76px]" aria-live="polite">
              {c.copies ? (
                <>
                  <small className="block text-[13px] text-gray-500 leading-tight">{t.copies(c.copies)}</small>
                  <b className="block text-2xl font-extrabold leading-tight" style={heading}>{tk(c.total)}</b>
                </>
              ) : (
                <small className="text-[15px] text-gray-500">{t.none}</small>
              )}
            </div>
            <button
              type="submit"
              form="order-form"
              disabled={sending}
              className={`flex-1 h-14 rounded-xl text-xl font-extrabold inline-flex items-center justify-center gap-2 transition active:scale-[0.99] disabled:opacity-70 disabled:cursor-wait ${c.copies ? "bg-indigo-600 text-white hover:bg-indigo-700" : "bg-gray-200 text-gray-500"}`}
              style={heading}
            >
              {step < 3 ? <>{t.next} <ArrowRight className="w-5 h-5" /></> : sending ? t.sending : <><Check className="w-6 h-6" /> {t.go}</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function Card({ children }) {
  return <section className="bg-white rounded-2xl px-4 sm:px-6 py-5 mb-3 shadow-sm border border-gray-100">{children}</section>;
}

function Steps({ step, names, num, onBack }) {
  return (
    <ol className="flex items-center gap-2 mb-3 px-1">
      {names.map((name, i) => {
        const n = i + 1;
        const past = n < step;
        const on = n === step;
        return (
          <li key={name} aria-current={on ? "step" : undefined} className={`flex items-center gap-2 ${n < 3 ? "flex-1" : ""}`}>
            <button type="button" disabled={!past} onClick={() => onBack(n)} className={`inline-flex items-center gap-1.5 text-[15px] font-bold ${on ? "text-indigo-700" : past ? "text-green-700" : "text-gray-500"}`}>
              <span className={`w-7 h-7 rounded-full grid place-items-center text-sm ${on ? "bg-indigo-600 text-white" : past ? "bg-green-600 text-white" : "bg-gray-200 text-gray-600"}`}>
                {past ? <Check className="w-4 h-4" strokeWidth={3} /> : num(n)}
              </span>
              {name}
            </button>
            {n < 3 && <span className={`flex-1 h-0.5 rounded ${past ? "bg-green-600" : "bg-gray-300"}`} aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}

function BookRow({ book, name, price, n, onChange, onInside, tk, t }) {
  const btn = "w-11 h-12 grid place-items-center text-2xl font-bold text-indigo-700 bg-indigo-50 active:bg-indigo-100";
  return (
    <div className="flex items-center gap-3 py-3 border-t first:border-t-0 border-gray-100">
      {book.cover ? (
        <img src={book.cover} alt={`${name} ${t.cover}`} width="60" height="85" className="w-[60px] aspect-[360/509] object-cover rounded-[3px_7px_7px_3px] shadow-md bg-gray-100 flex-shrink-0" />
      ) : (
        <span className="w-[60px] aspect-[360/509] rounded-[3px_7px_7px_3px] shadow-md bg-indigo-50 text-indigo-300 grid place-items-center flex-shrink-0"><BookOpen className="w-6 h-6" /></span>
      )}
      <div className="flex-1 min-w-0">
        <p className="font-bold text-[17px] leading-snug">{name}</p>
        <p className="mt-0.5"><b className="text-xl text-indigo-700" style={heading}>{tk(price)}</b> {price < book.full && <s className="text-[15px] text-gray-500">{tk(book.full)}</s>}</p>
        {onInside && (
          <button type="button" onClick={onInside} aria-label={`${name}: ${t.inside}`} className="mt-0.5 py-1 inline-flex items-center gap-1.5 text-[15px] font-semibold text-indigo-700 underline underline-offset-4">
            <BookOpen className="w-4 h-4 flex-shrink-0" /> {t.inside}
          </button>
        )}
      </div>
      {n ? (
        <div className="flex items-center rounded-xl overflow-hidden border-[1.5px] border-indigo-600 flex-shrink-0">
          <button type="button" onClick={() => onChange(n - 1)} aria-label={`${name}: ${t.less}`} className={btn}>−</button>
          <input name="books" type="text" inputMode="numeric" value={n} onChange={(e) => onChange(e.target.value)} onFocus={(e) => e.target.select()} aria-label={`${name} ${t.copiesOf}`} className="w-10 h-12 text-center font-bold text-lg focus:outline-none" />
          <button type="button" onClick={() => onChange(n + 1)} aria-label={`${name}: ${t.more}`} className={btn}>+</button>
        </div>
      ) : (
        <button name="books" type="button" onClick={() => onChange(1)} aria-label={`${name}: ${t.take}`} className="h-12 px-5 rounded-xl bg-indigo-600 text-white text-[17px] font-bold inline-flex items-center gap-1.5 flex-shrink-0 hover:bg-indigo-700 transition">
          <Plus className="w-5 h-5" strokeWidth={2.5} /> {t.take}
        </button>
      )}
    </div>
  );
}

function ErrorText({ children }) {
  return <span role="alert" className="block text-red-600 text-[15px] font-semibold mt-1.5">{children}</span>;
}

function Field({ label, hint, err, children }) {
  return (
    <label className="block mt-4">
      <span className="block font-bold text-[16px] mb-1.5">{label} {hint && <span className="font-normal text-sm text-gray-500">{hint}</span>}</span>
      {children}
      {err && <ErrorText>{err}</ErrorText>}
    </label>
  );
}

function PayStep({ n, title, children }) {
  return (
    <li>
      <p className="flex items-center gap-2.5 mb-2 font-bold text-[17px] leading-snug">
        <span className="w-8 h-8 rounded-full bg-indigo-600 text-white grid place-items-center font-extrabold flex-shrink-0" style={heading}>{n}</span>
        {title}
      </p>
      {children}
    </li>
  );
}

function CopyBox({ text, show, t }) {
  const [state, setState] = useState("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("ok");
    } catch {
      setState("fail");
    }
    setTimeout(() => setState("idle"), 2200);
  };
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border-[1.5px] border-gray-300 pl-3.5 pr-2 py-2">
      <span className="min-w-0 text-lg sm:text-xl font-extrabold break-all">{show || text}</span>
      <button type="button" onClick={copy} className={`flex-shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2.5 text-[15px] font-bold ${state === "ok" ? "bg-green-600 text-white" : "bg-indigo-50 text-indigo-700"}`}>
        {state === "ok" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        {state === "ok" ? t.copied : state === "fail" ? t.copyFail : t.copy}
      </button>
    </div>
  );
}

function Policy({ title, items }) {
  return (
    <div className="mt-3 first:mt-0">
      <h3 className="font-bold">{title}</h3>
      <ul className="mt-1 space-y-1.5 text-[15px] text-gray-700 list-disc pl-5 marker:text-indigo-400">
        {items.map((x) => <li key={x}>{x}</li>)}
      </ul>
    </div>
  );
}
