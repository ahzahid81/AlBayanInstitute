import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Building2,
  CheckCircle2,
  Copy,
  Gift,
  Landmark,
  Lock,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  RotateCcw,
  School,
  Smartphone,
  Store,
  Tag,
  Truck,
  User,
} from "lucide-react";
import SEO from "../../components/SEO";
import api from "../../services/api";
import { fileUrl } from "../../components/ui";

const logo = "/AlBayanLogo.png";

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

// Google Apps Script web-app URL that writes each order to the Google Sheet.
// While it is empty, the finished order is sent to us on WhatsApp instead.
const ORDER_ENDPOINT = "https://script.google.com/macros/s/AKfycbx5Pb9fVG5RfTdiTCxjFHTyICUskGqKyZ428TcXqyuu5YxKid_0uDJnSwG4XpsvX-Xy/exec";
const WHATSAPP = "8801733235384";
const PHONE = "01733-235384";
const PHONE_TEL = "+8801733235384";
const BKASH = "01727723883";
const BANK_ACCOUNT = "20503090200199202";
const BULK = 10; // copies in total for the 30% price

// Shown until the list saved by the admin (Books and Prices) arrives, or if it cannot be loaded.
const BOOKS = [
  { id: "k1", cover: "/order/k1.jpg", bn: "কায়েদাতুল বায়ান কিডস-১", en: "Qayedatul Bayan Kids 1", sbn: "কিডস-১", sen: "Kids 1", full: 230, d20: 184, d30: 161 },
  { id: "k2", cover: "/order/k2.jpg", bn: "কায়েদাতুল বায়ান কিডস-২", en: "Qayedatul Bayan Kids 2", sbn: "কিডস-২", sen: "Kids 2", full: 210, d20: 168, d30: 147 },
  { id: "k3", cover: "/order/k3.jpg", bn: "কায়েদাতুল বায়ান কিডস-৩", en: "Qayedatul Bayan Kids 3", sbn: "কিডস-৩", sen: "Kids 3", full: 190, d20: 152, d30: 133 },
  { id: "k4", cover: "/order/k4.jpg", bn: "কায়েদাতুল বায়ান কিডস-৪", en: "Qayedatul Bayan Kids 4", sbn: "কিডস-৪", sen: "Kids 4", full: 175, d20: 140, d30: 123 },
  { id: "tj", cover: "/order/tj.jpg", bn: "তাজভীদুল বায়ান", en: "Tajweedul Bayan", sbn: "তাজভীদুল বায়ান", sen: "Tajweedul Bayan", full: 220, d20: 176, d30: 154 },
];

// Values are stored in Bangla so every order looks the same in the sheet.
const DELIVERY = [
  { value: "সিলেট শহরের ভেতরে কুরিয়ার", fee: 60, icon: Truck, bn: "সিলেট শহরের ভেতরে", en: "Inside Sylhet city" },
  { value: "সিলেট শহরের বাইরে কুরিয়ার", fee: 120, icon: Package, bn: "সিলেট শহরের বাইরে", en: "Outside Sylhet city" },
  { value: "অফিস থেকে সংগ্রহ", fee: 0, icon: Store, bn: "অফিস থেকে নেব", en: "Pick up from office" },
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
    home: "হোম",
    pub: "আল বায়ান প্রকাশনা",
    h1: "কায়েদাতুল বায়ান সিরিজ",
    sub: "প্রি-অর্ডার চলছে",
    by: "শায়েখ সাঈদ বিন নূরুজ্জামান মাদানীর গবেষণা ও সংকলনে",
    c1: "কিডস ১-৪ + তাজভীদুল বায়ান",
    c2: "২০% ছাড়",
    c3: "১০+ কপিতে ৩০% ছাড়",
    ptH: "মূল্য তালিকা",
    thB: "বই",
    thP: "মুদ্রিত মূল্য",
    th20: ["১-৯ কপি", "২০% ছাড়"],
    th30: ["১০+ কপি", "৩০% ছাড়"],
    offerB: "সব বই মিলিয়ে ১০ কপি বা বেশি নিলে প্রতিটি বইয়ে ৩০% ছাড়।",
    offer: "ব্যক্তি, পরিবার বা মাদ্রাসা, সবার জন্য একই সুযোগ।",
    s1: "আপনার তথ্য",
    s1p: "বই পাঠানো ও যোগাযোগের জন্য",
    tInd: "ব্যক্তিগত",
    tIndS: "নিজে বা পরিবারের জন্য",
    tMad: "মাদ্রাসা / প্রতিষ্ঠান",
    tMadS: "শিক্ষার্থীদের জন্য",
    inst: "প্রতিষ্ঠানের নাম",
    instE: "প্রতিষ্ঠানের নাম লিখুন",
    name: "আপনার নাম",
    contact: "দায়িত্বশীলের নাম",
    nameE: "নাম লিখুন",
    phone: "মোবাইল নম্বর",
    phoneE: "সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন",
    addr: "পূর্ণ ঠিকানা",
    addrH: "(বাসা/গ্রাম, এলাকা, থানা, জেলা)",
    addrE: "বই পাঠানোর ঠিকানা লিখুন",
    dlv: "বই কীভাবে নেবেন?",
    free: "ফ্রি",
    s2: "বই নির্বাচন",
    s2p: "প্রতিটি বই কয় কপি নেবেন",
    cover: "বইয়ের কভার",
    tenPlus: "১০+ কপিতে",
    less: "এক কপি কমান",
    more: "এক কপি বাড়ান",
    copiesOf: "কপি সংখ্যা",
    set: (n) => `＋ পুরো সেট যোগ করুন (${n}টি বই, একটি করে)`,
    nudge: (n) => <>আর মাত্র <b>{bnNum(n)} কপি</b> যোগ করলেই সব বইয়ে ৩০% ছাড় পাবেন!</>,
    yay: (s) => `মাশাআল্লাহ! আপনি ৩০% ছাড় পাচ্ছেন, সাশ্রয় ${s}`,
    sC: "মোট কপি",
    sF: "মুদ্রিত মূল্য",
    sOff: (p) => `ছাড় (${bnNum(p)}%)`,
    sB: "বইয়ের মূল্য",
    sD: "ডেলিভারি চার্জ",
    sDOff: " (অফিস থেকে সংগ্রহ)",
    sT: "পরিশোধযোগ্য",
    booksE: "অন্তত একটি বই নির্বাচন করুন",
    s3: "মূল্য পরিশোধ",
    s3p: "পুরো মূল্য অগ্রিম পরিশোধ করে অর্ডার নিশ্চিত করুন",
    payN: (
      <>
        নিচের যেকোনো মাধ্যমে <b>পরিশোধযোগ্য পুরো টাকা</b> (ডেলিভারি চার্জসহ) পাঠান, তারপর ট্রানজেকশন আইডি লিখে
        অর্ডার জমা দিন। প্রয়োজনে <a href={`tel:${PHONE_TEL}`} className="font-bold">{PHONE}</a> নম্বরে যোগাযোগ করুন।
      </>
    ),
    pB: "বিকাশ",
    pBS: "সেন্ড মানি",
    pI: "ব্যাংক",
    pIS: "ইসলামী ব্যাংক",
    accB: "বিকাশ পার্সোনাল নম্বর (সেন্ড মানি)",
    accI: (
      <>
        ইসলামী ব্যাংক বাংলাদেশ পিএলসি, জিন্দাবাজার শাখা, সিলেট
        <br />
        হিসাবের নাম: <b>Saidul Hasan</b>
      </>
    ),
    copy: "কপি",
    copied: "✓ কপি হয়েছে",
    copyFail: "চেপে ধরে কপি করুন",
    amt: "পাঠাতে হবে:",
    payerB: "যে বিকাশ নম্বর থেকে পাঠিয়েছেন",
    payerI: "প্রেরকের নাম / হিসাব নম্বর",
    payerIP: "যে নামে বা হিসাব থেকে পাঠিয়েছেন",
    payerE: "এই ঘরটি পূরণ করুন",
    trx: "ট্রানজেকশন আইডি",
    trxP: "যেমন: BKX7A9C2DQ",
    trxE: "ট্রানজেকশন আইডি লিখুন",
    note: "কিছু বলার থাকলে",
    opt: "(ঐচ্ছিক)",
    help: "পেমেন্ট মিলিয়ে আমরা ফোনে অর্ডার কনফার্ম করব।",
    agree: "অর্ডার জমা দিয়ে আপনি নিচের ডেলিভারি ও বাতিল/রিফান্ড নীতিতে সম্মত হচ্ছেন।",
    fix: "লাল চিহ্নিত ঘরগুলো ঠিক করে আবার চেষ্টা করুন।",
    net: `ইন্টারনেট সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন, অথবা ${PHONE} নম্বরে কল করুন।`,
    notSaved: `দুঃখিত, আপনার অর্ডারটি জমা হয়নি। আবার চেষ্টা করুন, অথবা নিচের বাটনে চেপে WhatsApp-এ অর্ডারটি পাঠান। প্রয়োজনে ${PHONE} নম্বরে কল করুন।`,
    trxUsed: `এই ট্রানজেকশন আইডি আগে একবার ব্যবহার হয়েছে। আইডিটি মিলিয়ে দেখুন, অথবা ${PHONE} নম্বরে কল করুন।`,
    go: "অর্ডার নিশ্চিত করুন",
    sending: "জমা হচ্ছে...",
    secure: "আপনার তথ্য শুধু অর্ডার ও ডেলিভারির কাজে ব্যবহার হবে",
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
    sellH: "বিক্রেতা",
    sell: "আল বায়ান প্রকাশনা, আল বায়ান ইনস্টিটিউটের প্রকাশনা বিভাগ",
    addrOff: "সুবিদবাজার, আইয়ুব কমপ্লেক্স, দ্বিতীয় তলা, সিলেট",
    foot: "দ্রষ্টব্য: মুদ্রাস্ফীতি বা কাঁচামালের মূল্য বৃদ্ধির কারণে বইয়ের মূল্য বাড়তে পারে।",
    stCopies: (c, p) => `${bnNum(c)} কপি · ${bnNum(p)}% ছাড়`,
    stGo: "পরিশোধ ও অর্ডার →",
    oid: "অর্ডার নং:",
    doneOkH: "জাযাকাল্লাহু খাইরান!",
    doneOkP: "আপনার প্রি-অর্ডার সফলভাবে জমা হয়েছে।",
    doneOkWa: "WhatsApp-এ অর্ডারের তথ্য পাঠান",
    doneWaH: "আর একটি ধাপ বাকি!",
    doneWaP: "WhatsApp-এ আপনার অর্ডারের বার্তাটি খুলেছে। সেটি Send করলেই অর্ডার সম্পন্ন হবে। না খুললে নিচের সবুজ বাটনে চাপুন।",
    doneWaWa: "WhatsApp-এ অর্ডার পাঠান",
    doneHelp: `পেমেন্ট মিলিয়ে আমরা খুব শীঘ্রই ফোন করব। প্রয়োজনে ${PHONE} নম্বরে যোগাযোগ করুন।`,
    rName: "নাম",
    rPhone: "মোবাইল",
    rBooks: "বই",
    rCopies: "মোট কপি",
    rOff: (p) => ` (${bnNum(p)}% ছাড়)`,
    rDel: "ডেলিভারি চার্জ",
    rDelFree: "ফ্রি (অফিস থেকে সংগ্রহ)",
    rPaid: "পরিশোধিত",
    rTrx: "ট্রানজেকশন আইডি",
  },
  en: {
    seo: "Pre-order: Qayedatul Bayan Series",
    home: "Home",
    pub: "Al Bayan Publications",
    h1: "Qayedatul Bayan Series",
    sub: "Pre-order now open",
    by: "Researched and compiled by Shaykh Sayeed bin Nuruzzaman Madani",
    c1: "Kids 1-4 + Tajweedul Bayan",
    c2: "20% off",
    c3: "30% off on 10+ copies",
    ptH: "Price list",
    thB: "Book",
    thP: "Printed price",
    th20: ["1-9 copies", "20% off"],
    th30: ["10+ copies", "30% off"],
    offerB: "Order 10 or more copies in total and get 30% off every book.",
    offer: "The same offer for individuals, families and madrasas.",
    s1: "Your details",
    s1p: "For delivery and contact",
    tInd: "Individual",
    tIndS: "For yourself or family",
    tMad: "Madrasa / Institution",
    tMadS: "For students",
    inst: "Institution name",
    instE: "Enter the institution name",
    name: "Your name",
    contact: "Contact person",
    nameE: "Enter your name",
    phone: "Mobile number",
    phoneE: "Enter a valid 11-digit mobile number",
    addr: "Full address",
    addrH: "(house/village, area, thana, district)",
    addrE: "Enter the delivery address",
    dlv: "How will you receive the books?",
    free: "Free",
    s2: "Choose books",
    s2p: "How many copies of each book",
    cover: "cover",
    tenPlus: "10+ copies:",
    less: "One less",
    more: "One more",
    copiesOf: "copies",
    set: (n) => `＋ Add the full set (${n} books, one each)`,
    nudge: (n) => <>Add just <b>{n} more {n === 1 ? "copy" : "copies"}</b> to get 30% off every book!</>,
    yay: (s) => `MashaAllah! You get 30% off and save ${s}`,
    sC: "Total copies",
    sF: "Printed price",
    sOff: (p) => `Discount (${p}%)`,
    sB: "Books total",
    sD: "Delivery charge",
    sDOff: " (office pickup)",
    sT: "Total payable",
    booksE: "Please choose at least one book",
    s3: "Payment",
    s3p: "Pay the full amount in advance to confirm your order",
    payN: (
      <>
        Send the <b>full payable amount</b> (including delivery) by any method below, then enter the transaction ID and
        submit. For help call <a href={`tel:${PHONE_TEL}`} className="font-bold">{PHONE}</a>.
      </>
    ),
    pB: "bKash",
    pBS: "Send Money",
    pI: "Bank",
    pIS: "Islami Bank",
    accB: "bKash personal number (Send Money)",
    accI: (
      <>
        Islami Bank Bangladesh PLC, Zindabazar Branch, Sylhet
        <br />
        Account name: <b>Saidul Hasan</b>
      </>
    ),
    copy: "Copy",
    copied: "✓ Copied",
    copyFail: "Long-press to copy",
    amt: "Amount to send:",
    payerB: "bKash number you sent from",
    payerI: "Sender's name / account number",
    payerIP: "Name or account you sent from",
    payerE: "Please fill in this field",
    trx: "Transaction ID",
    trxP: "e.g. BKX7A9C2DQ",
    trxE: "Enter the transaction ID",
    note: "Anything else?",
    opt: "(optional)",
    help: "We will check your payment and call to confirm the order.",
    agree: "By placing the order you agree to the delivery and cancellation/refund policy below.",
    fix: "Please fix the fields marked in red and try again.",
    net: `Connection problem. Please try again, or call ${PHONE}.`,
    notSaved: `Sorry, your order was not submitted. Please try again, or press the button below to send it on WhatsApp. For help call ${PHONE}.`,
    trxUsed: `This transaction ID was already used. Please check it, or call ${PHONE}.`,
    go: "Confirm order",
    sending: "Submitting...",
    secure: "Your details are used only for this order and its delivery",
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
    sellH: "Seller",
    sell: "Al Bayan Publications, the publishing wing of Al Bayan Institute",
    addrOff: "Subidbazar, Ayub Complex, 2nd floor, Sylhet",
    foot: "Note: book prices may rise due to inflation or higher material costs.",
    stCopies: (c, p) => `${c} copies · ${p}% off`,
    stGo: "Pay & order →",
    oid: "Order no:",
    doneOkH: "JazakAllahu khairan!",
    doneOkP: "Your pre-order has been received.",
    doneOkWa: "Send order details on WhatsApp",
    doneWaH: "One last step!",
    doneWaP: "Your order message has opened in WhatsApp. Tap Send to complete the order. If it did not open, tap the green button below.",
    doneWaWa: "Send order on WhatsApp",
    doneHelp: `We will check your payment and call you soon. For help call ${PHONE}.`,
    rName: "Name",
    rPhone: "Mobile",
    rBooks: "Books",
    rCopies: "Copies",
    rOff: (p) => ` (${p}% off)`,
    rDel: "Delivery",
    rDelFree: "Free (office pickup)",
    rPaid: "Paid",
    rTrx: "Transaction ID",
  },
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function bnNum(n) {
  return String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
}
const toEnDigits = (s) => s.replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d));
const cleanPhone = (s) => toEnDigits(s).replace(/[^\d]/g, "").replace(/^88/, "");
const isMobile = (s) => /^01[3-9]\d{8}$/.test(s);
const clampQty = (v) => Math.min(5000, Math.max(0, parseInt(toEnDigits(String(v)), 10) || 0));

function initialLang() {
  if (typeof window === "undefined") return "bn";
  const q = new URLSearchParams(window.location.search).get("lang");
  let saved = null;
  try {
    saved = localStorage.getItem("ab-lang");
  } catch {
    /* storage blocked */
  }
  return (q || saved) === "en" ? "en" : "bn";
}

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

const inputCls = (bad) =>
  `block w-full px-4 py-3 rounded-xl border-[1.5px] text-base font-medium bg-white text-gray-900 transition focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 ${
    bad ? "border-red-600 bg-red-50/50" : "border-gray-300"
  }`;

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const EMPTY = { type: PERSONAL, institution: "", name: "", phone: "", address: "", delivery: DELIVERY[0].value, payment: BKASH_PAY, payer: "", trx: "", note: "" };

export default function OrderPage() {
  const [lang, setLang] = useState(initialLang);
  const [f, setF] = useState(EMPTY);
  const [qty, setQty] = useState({}); // copies per book id
  const [catalog, setCatalog] = useState({ books: BOOKS, delivery: DELIVERY });
  const { books, delivery } = catalog;
  const [errors, setErrors] = useState({});
  const [formErr, setFormErr] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);
  const [failedWa, setFailedWa] = useState(""); // WhatsApp link of an order that could not be saved
  const attemptRef = useRef({ key: "", oid: "", sheet: false }); // the order being sent; trying again keeps its number
  const refs = useRef({});
  const doneRef = useRef(null);

  useEffect(() => {
    api.get("/public/orders/catalog").then(({ data }) => {
      if (!Array.isArray(data?.books)) return;
      const fee = Object.fromEntries((data.delivery || []).map((d) => [d.value, d.fee]));
      setCatalog({ books: data.books.map(fromCatalog), delivery: DELIVERY.map((d) => ({ ...d, fee: fee[d.value] ?? d.fee })) });
    }).catch(() => {});
  }, []);

  const t = T[lang];
  const en = lang === "en";
  const num = (n) => (en ? String(n) : bnNum(n));
  const tk = (n) => "৳" + num(n.toLocaleString("en-IN"));

  // Bangla fonts used across the order page.
  useEffect(() => {
    const id = "order-fonts";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Anek+Bangla:wght@500;600;700;800&family=Hind+Siliguri:wght@400;500;600;700&display=swap";
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    const prev = document.documentElement.lang;
    document.documentElement.lang = lang;
    return () => {
      document.documentElement.lang = prev;
    };
  }, [lang]);

  useEffect(() => {
    if (done && doneRef.current) {
      doneRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      doneRef.current.focus({ preventScroll: true });
    }
  }, [done]);

  const switchLang = (l) => {
    setLang(l);
    try {
      localStorage.setItem("ab-lang", l);
    } catch {
      /* storage blocked */
    }
  };

  const c = useMemo(() => {
    const copies = books.reduce((s, b) => s + (qty[b.id] || 0), 0);
    const bulk = copies >= BULK;
    const full = books.reduce((s, b) => s + (qty[b.id] || 0) * b.full, 0);
    const booksTotal = books.reduce((s, b) => s + (qty[b.id] || 0) * (bulk ? b.d30 : b.d20), 0);
    const fee = delivery.find((d) => d.value === f.delivery).fee;
    const del = copies ? fee : 0;
    return { copies, bulk, full, books: booksTotal, del, total: booksTotal + del, pct: bulk ? 30 : 20 };
  }, [qty, f.delivery, books, delivery]);

  const set = (k) => (e) => {
    const v = e.target.value;
    setF((p) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: false }));
  };
  const setBook = (id, v) => {
    setQty((p) => ({ ...p, [id]: clampQty(v) }));
    setErrors((p) => ({ ...p, books: false }));
  };
  const addSet = () => {
    setQty((p) => Object.fromEntries(books.map((b) => [b.id, clampQty((p[b.id] || 0) + 1)])));
    setErrors((p) => ({ ...p, books: false }));
  };

  const inst = f.type !== PERSONAL;
  const bkash = f.payment === BKASH_PAY;
  const isOffice = f.delivery === DELIVERY[2].value;

  async function submit(e) {
    e.preventDefault();
    const v = Object.fromEntries(Object.entries(f).map(([k, x]) => [k, x.trim()]));
    const phone = cleanPhone(v.phone);
    const payer = bkash ? cleanPhone(v.payer) : v.payer;
    const bad = {
      institution: inst && !v.institution,
      name: !v.name,
      phone: !isMobile(phone),
      address: v.address.length < 5,
      books: !c.copies,
      payer: bkash ? !isMobile(payer) : payer.length < 2,
      trx: v.trx.length < 4,
    };
    setErrors(bad);
    const first = Object.keys(bad).find((k) => bad[k]);
    if (first) {
      setFormErr(t.fix);
      const el = refs.current[first];
      if (el) {
        el.focus({ preventScroll: true });
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }
    setFormErr("");
    setFailedWa("");

    const key = JSON.stringify([v, qty]);
    if (attemptRef.current.key !== key) attemptRef.current = { key, oid: makeOrderId(), sheet: false };
    const oid = attemptRef.current.oid;
    const chosen = books.filter((b) => (qty[b.id] || 0));
    const items = chosen.map((b) => `${b.sbn} × ${(qty[b.id] || 0)}`).join(", ");
    const data = {
      order_id: oid,
      lang,
      type: v.type,
      institution: inst ? v.institution : "",
      name: v.name,
      phone,
      address: v.address,
      delivery: v.delivery,
      ...Object.fromEntries(books.map((b) => [b.id, (qty[b.id] || 0)])),
      copies: c.copies,
      discount: c.pct + "%",
      full: c.full,
      books: c.books,
      delivery_fee: c.del,
      total: c.total,
      payment: v.payment,
      payer,
      trx: v.trx.toUpperCase(),
      note: v.note,
      items,
      source: "albayaninstitute.com/order",
    };

    const msg =
      `আসসালামু আলাইকুম। আমি কায়েদাতুল বায়ান সিরিজ প্রি-অর্ডার করেছি।\nঅর্ডার নং: ${oid}\n` +
      (inst ? `প্রতিষ্ঠান: ${data.institution}\n` : "") +
      `নাম: ${data.name}\nমোবাইল: ${phone}\nঠিকানা: ${data.address}\nবই: ${items}\n` +
      `ডেলিভারি: ${data.delivery} (${c.del} টাকা)\nমোট: ${c.total} টাকা (${c.pct}% ছাড়)\n` +
      `পেমেন্ট: ${data.payment}, প্রেরক: ${payer}, TrxID: ${data.trx}`;
    const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;

    // Open WhatsApp straight from the click, before any await, so pop-up blockers allow it.
    if (!ORDER_ENDPOINT) window.open(wa, "_blank", "noopener");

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
        refs.current.trx?.focus();
      } else if (refused && error.response.data?.message) {
        setFormErr(error.response.data.message);
      } else {
        setFormErr(status ? t.notSaved : t.net);
        setFailedWa(wa);
      }
      return;
    }
    setDone({ oid: data.order_id, data, calc: c, chosen: chosen.map((b) => ({ ...b, q: (qty[b.id] || 0) })), wa });
  }

  return (
    <div
      className="min-h-screen bg-stone-100 text-gray-900 pb-24"
      style={{ fontFamily: "'Hind Siliguri', system-ui, sans-serif" }}
    >
      <SEO
        title={t.seo}
        description="কায়েদাতুল বায়ান কিডস ১-৪ ও তাজভীদুল বায়ান প্রি-অর্ডার করুন। ২০% ছাড়, ১০ কপি বা বেশি নিলে ৩০% ছাড়। Pre-order Qayedatul Bayan Kids 1-4 and Tajweedul Bayan from Al Bayan Publications, Sylhet."
        keywords="Qayedatul Bayan, কায়েদাতুল বায়ান, Tajweedul Bayan, তাজভীদুল বায়ান, Al Bayan Publications, আল বায়ান প্রকাশনা, pre-order, Sylhet"
        image="/order/k1.jpg"
        imageAlt="Qayedatul Bayan Kids 1 cover"
      />

      {/* Site header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <img src={logo} alt="Al Bayan Institute" className="w-10 h-10 object-contain flex-shrink-0" />
            <span className="text-base sm:text-lg font-bold text-gray-900 leading-tight">Al Bayan Institute</span>
          </Link>
          <div role="group" aria-label="Language / ভাষা" className="inline-flex rounded-full bg-gray-100 p-1 gap-0.5 flex-shrink-0">
            {[
              ["bn", "বাংলা"],
              ["en", "English"],
            ].map(([code, label]) => (
              <button
                key={code}
                type="button"
                aria-pressed={lang === code}
                disabled={!!done}
                onClick={() => switchLang(code)}
                className={`px-3 py-1.5 rounded-full text-sm font-bold transition ${
                  lang === code ? "bg-indigo-600 text-white shadow" : "text-gray-600 hover:text-indigo-600"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden text-white text-center px-5 pt-8 pb-16 bg-[radial-gradient(120%_90%_at_50%_0%,#cf2a3c_0%,#b82025_50%,#7a1418_100%)]">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1 text-sm font-semibold">
          <span className="relative flex w-2 h-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75 animate-ping" />
            <span className="relative inline-flex w-2 h-2 rounded-full bg-green-400" />
          </span>
          {t.pub}
        </span>
        <h1 className="mt-3 text-4xl sm:text-5xl font-extrabold leading-tight" style={{ fontFamily: "'Anek Bangla', 'Hind Siliguri', sans-serif" }}>
          {t.h1}
        </h1>
        <p className="text-xl sm:text-2xl font-bold text-indigo-200" style={{ fontFamily: "'Anek Bangla', 'Hind Siliguri', sans-serif" }}>
          {t.sub}
        </p>
        <p className="mt-2 mx-auto max-w-md text-sm text-indigo-100/90">{t.by}</p>

        <div className="flex justify-center items-end mt-5 mx-auto h-32 sm:h-40 max-w-md" aria-hidden="true">
          {[0, 1, 4, 2, 3].map((n) => books[n]).filter((b) => b?.cover).map((b, i) => {
            const rot = [-16, -8, 0, 8, 16][i];
            const y = [10, 2, 0, 2, 10][i];
            return (
              <img
                key={b.id}
                src={b.cover}
                alt=""
                className={`${i === 2 ? "w-20 sm:w-28 z-10" : "w-16 sm:w-24"} aspect-[360/509] object-cover rounded-[4px_8px_8px_4px] border-2 border-white shadow-2xl -mx-2.5 sm:-mx-3.5 origin-bottom`}
                style={{ transform: `rotate(${rot}deg) translateY(${y}px)` }}
              />
            );
          })}
        </div>

        <div className="flex flex-wrap justify-center gap-2 mt-5">
          {[
            [BookOpen, t.c1],
            [Tag, t.c2],
            [Gift, t.c3],
          ].map(([Icon, label]) => (
            <span key={label} className="inline-flex items-center gap-1.5 bg-white text-indigo-700 rounded-full px-3 py-1 text-sm font-bold shadow">
              <Icon className="w-4 h-4" /> {label}
            </span>
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent" />
      </section>

      <main className="relative max-w-2xl mx-auto -mt-9 px-3.5">
        {/* Price list */}
        <Card>
          <h2 className="text-xl font-extrabold text-indigo-700 mb-3" style={heading}>{t.ptH}</h2>
          <table className="w-full text-[15px]">
            <thead>
              <tr className="text-xs font-semibold text-gray-500 leading-tight">
                <th className="text-left pb-2 pr-1">{t.thB}</th>
                <th className="text-right pb-2 px-1">{t.thP}</th>
                <th className="text-right pb-2 px-1">{t.th20[0]}<br />{t.th20[1]}</th>
                <th className="text-right pb-2 pl-1 text-green-700">{t.th30[0]}<br />{t.th30[1]}</th>
              </tr>
            </thead>
            <tbody>
              {books.map((b) => (
                <tr key={b.id} className="border-t border-gray-100">
                  <td className="py-2.5 pr-1 font-semibold">{en ? b.sen : b.sbn}</td>
                  <td className="py-2.5 px-1 text-right whitespace-nowrap"><s className="text-gray-400">{tk(b.full)}</s></td>
                  <td className="py-2.5 px-1 text-right whitespace-nowrap font-bold">{tk(b.d20)}</td>
                  <td className="py-2.5 pl-1 text-right whitespace-nowrap font-extrabold text-green-700">{tk(b.d30)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex gap-3 items-center mt-3 rounded-2xl border border-green-200 bg-green-50 px-3 py-2.5 text-[14.5px] text-green-900">
            <Gift className="w-6 h-6 flex-shrink-0 text-green-700" />
            <span><b className="text-base">{t.offerB}</b><br />{t.offer}</span>
          </div>
        </Card>

        {!done && (
          <form onSubmit={submit} noValidate>
            {/* 1. Details */}
            <Card>
              <StepHead n={1} title={t.s1} sub={t.s1p} num={num} />
              <div className="grid grid-cols-2 gap-2.5" role="radiogroup">
                <Choice name="type" value={PERSONAL} checked={f.type === PERSONAL} onChange={set("type")} icon={User} label={t.tInd} small={t.tIndS} />
                <Choice name="type" value={INSTITUTION} checked={f.type === INSTITUTION} onChange={set("type")} icon={School} label={t.tMad} small={t.tMadS} />
              </div>
              {inst && (
                <Field label={t.inst} req err={errors.institution && t.instE}>
                  <input ref={(el) => (refs.current.institution = el)} value={f.institution} onChange={set("institution")} autoComplete="organization" maxLength={120} aria-invalid={!!errors.institution} className={inputCls(errors.institution)} />
                </Field>
              )}
              <div className="grid sm:grid-cols-2 gap-x-3">
                <Field label={inst ? t.contact : t.name} req err={errors.name && t.nameE}>
                  <input ref={(el) => (refs.current.name = el)} value={f.name} onChange={set("name")} autoComplete="name" maxLength={80} aria-invalid={!!errors.name} className={inputCls(errors.name)} />
                </Field>
                <Field label={t.phone} req err={errors.phone && t.phoneE}>
                  <input ref={(el) => (refs.current.phone = el)} value={f.phone} onChange={set("phone")} type="tel" inputMode="numeric" autoComplete="tel" placeholder="01XXXXXXXXX" maxLength={14} aria-invalid={!!errors.phone} className={inputCls(errors.phone)} />
                </Field>
              </div>
              <Field label={t.addr} hint={t.addrH} req err={errors.address && t.addrE}>
                <textarea ref={(el) => (refs.current.address = el)} value={f.address} onChange={set("address")} rows={2} autoComplete="street-address" maxLength={300} aria-invalid={!!errors.address} className={inputCls(errors.address) + " resize-y min-h-[72px]"} />
              </Field>
              <div className="mt-4">
                <span className="block font-semibold text-[15px] mb-1.5">{t.dlv}</span>
                <div className="grid grid-cols-1 min-[421px]:grid-cols-3 gap-2.5" role="radiogroup">
                  {delivery.map((d) => (
                    <Choice
                      key={d.value}
                      name="delivery"
                      value={d.value}
                      checked={f.delivery === d.value}
                      onChange={set("delivery")}
                      icon={d.icon}
                      label={en ? d.en : d.bn}
                      fee={d.fee ? tk(d.fee) : t.free}
                      compact
                    />
                  ))}
                </div>
              </div>
            </Card>

            {/* 2. Books */}
            <Card>
              <StepHead n={2} title={t.s2} sub={t.s2p} num={num} />
              <div>
                {books.map((b, i) => (
                  <div key={b.id} className="flex items-center gap-3 py-3 border-t first:border-t-0 border-gray-100">
                    {b.cover ? (
                      <img src={b.cover} alt={en ? `${b.en} ${t.cover}` : `${b.bn} ${t.cover}`} width="58" height="82" loading="lazy" className="w-[58px] aspect-[360/509] object-cover rounded-[3px_7px_7px_3px] shadow-md bg-gray-100 flex-shrink-0" />
                    ) : (
                      <span className="w-[58px] aspect-[360/509] rounded-[3px_7px_7px_3px] shadow-md bg-indigo-50 text-indigo-300 grid place-items-center flex-shrink-0"><BookOpen className="w-6 h-6" /></span>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-bold leading-snug">{en ? b.en : b.bn}</div>
                      <div className="text-[13.5px] text-gray-500">
                        <s>{tk(b.full)}</s> <b className="text-gray-900">{tk(b.d20)}</b> · {t.tenPlus} {tk(b.d30)}
                      </div>
                    </div>
                    <div className={`flex items-center rounded-xl overflow-hidden border-[1.5px] flex-shrink-0 ${(qty[b.id] || 0) ? "border-indigo-600" : "border-gray-200"}`}>
                      <button type="button" onClick={() => setBook(b.id, (qty[b.id] || 0) - 1)} aria-label={`${en ? b.en : b.bn}: ${t.less}`} className="w-9 h-10 bg-indigo-50 text-indigo-700 text-xl font-bold active:bg-indigo-100">−</button>
                      <input
                        ref={i === 0 ? (el) => (refs.current.books = el) : undefined}
                        type="number"
                        min="0"
                        max="5000"
                        inputMode="numeric"
                        value={(qty[b.id] || 0)}
                        onChange={(e) => setBook(b.id, e.target.value)}
                        aria-label={`${en ? b.en : b.bn} ${t.copiesOf}`}
                        className="w-11 h-10 text-center font-bold text-[17px] border-0 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      />
                      <button type="button" onClick={() => setBook(b.id, (qty[b.id] || 0) + 1)} aria-label={`${en ? b.en : b.bn}: ${t.more}`} className="w-9 h-10 bg-indigo-50 text-indigo-700 text-xl font-bold active:bg-indigo-100">+</button>
                    </div>
                  </div>
                ))}
              </div>
              <button type="button" onClick={addSet} className="w-full mt-3 py-2.5 rounded-xl border-[1.5px] border-dashed border-indigo-600 text-indigo-700 font-bold hover:bg-indigo-50 transition">
                {t.set(num(books.length))}
              </button>

              <div aria-live="polite">
                {c.copies > 0 && !c.bulk && (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 px-3 py-2.5 font-semibold text-[14.5px]">
                    {t.nudge(BULK - c.copies)}
                    <div className="h-1.5 rounded-full bg-amber-100 mt-2 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-amber-500 to-orange-400 transition-all" style={{ width: `${(c.copies / BULK) * 100}%` }} />
                    </div>
                  </div>
                )}
                {c.bulk && (
                  <div className="mt-3 rounded-xl border border-green-200 bg-green-50 text-green-800 px-3 py-2.5 font-semibold text-[14.5px]">
                    🎉 {t.yay(tk(c.full - c.books))}
                  </div>
                )}
              </div>

              <div className="mt-4 rounded-2xl bg-gray-900 text-white px-4 py-3.5 text-[15px]">
                <Row a={t.sC} b={num(c.copies)} />
                <Row a={t.sF} b={tk(c.full)} />
                <Row a={t.sOff(c.pct)} b={"− " + tk(c.full - c.books)} cls="text-green-300" />
                <Row a={t.sB} b={tk(c.books)} />
                <Row a={t.sD + (isOffice ? t.sDOff : "")} b={c.del ? tk(c.del) : c.copies ? t.free : tk(0)} />
                <div className="flex justify-between border-t border-white/20 mt-1.5 pt-2 text-2xl font-extrabold" style={heading}>
                  <span>{t.sT}</span>
                  <span>{tk(c.total)}</span>
                </div>
              </div>
              {errors.books && <p className="mt-2 font-semibold text-red-600">{t.booksE}</p>}
            </Card>

            {/* 3. Payment */}
            <Card id="pay">
              <StepHead n={3} title={t.s3} sub={t.s3p} num={num} />
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 px-3 py-2.5 text-[14.5px] mb-3 [&_b]:text-indigo-700 [&_a]:text-indigo-700">{t.payN}</div>
              <div className="grid grid-cols-2 gap-2.5" role="radiogroup">
                <Choice name="payment" value={BKASH_PAY} checked={bkash} onChange={set("payment")} icon={Smartphone} label={t.pB} small={t.pBS} />
                <Choice name="payment" value={BANK_PAY} checked={!bkash} onChange={set("payment")} icon={Landmark} label={t.pI} small={t.pIS} />
              </div>
              {bkash ? (
                <Account label={t.accB} number={BKASH} t={t} />
              ) : (
                <Account label={t.accI} number={BANK_ACCOUNT} t={t} />
              )}
              <p className="mt-2.5 text-[15px]">
                {t.amt} <b className="text-xl font-extrabold text-indigo-700" style={heading}>{tk(c.total)}</b>
              </p>
              <div className="grid sm:grid-cols-2 gap-x-3">
                <Field label={bkash ? t.payerB : t.payerI} req err={errors.payer && t.payerE}>
                  <input ref={(el) => (refs.current.payer = el)} value={f.payer} onChange={set("payer")} maxLength={60} autoComplete="off" inputMode={bkash ? "numeric" : "text"} placeholder={bkash ? "01XXXXXXXXX" : t.payerIP} aria-invalid={!!errors.payer} className={inputCls(errors.payer)} />
                </Field>
                <Field label={t.trx} req err={errors.trx === true && t.trxE}>
                  <input ref={(el) => (refs.current.trx = el)} value={f.trx} onChange={set("trx")} maxLength={40} autoComplete="off" placeholder={t.trxP} aria-invalid={!!errors.trx} className={inputCls(errors.trx)} />
                </Field>
              </div>
              <Field label={t.note} hint={t.opt}>
                <textarea value={f.note} onChange={set("note")} rows={2} maxLength={300} className={inputCls(false) + " resize-y min-h-[72px]"} />
              </Field>
              <p className="flex gap-2 items-start mt-3.5 text-sm text-gray-500">ℹ️ <span>{t.help}</span></p>
              <p className="text-sm text-gray-500 mt-1">
                {t.agree} <a href="#policy" className="text-indigo-700 font-semibold underline">{t.polH}</a>
              </p>
              <p role="alert" className="text-red-600 font-semibold text-center min-h-[22px] mt-2.5">{formErr}</p>
              {failedWa && (
                <a href={failedWa} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 my-2 px-6 py-3 rounded-full bg-green-600 text-white font-bold hover:bg-green-700">
                  <MessageCircle className="w-5 h-5" /> {t.doneWaWa}
                </a>
              )}
              <button
                type="submit"
                disabled={sending}
                className="w-full mt-1.5 py-4 rounded-2xl bg-gradient-to-b from-indigo-500 to-indigo-700 text-white text-2xl font-extrabold shadow-lg shadow-indigo-200 hover:brightness-105 disabled:opacity-70 disabled:cursor-wait"
                style={heading}
              >
                {sending ? t.sending : t.go}
              </button>
              <p className="flex items-center justify-center gap-1.5 text-center text-[13px] text-gray-500 mt-2">
                <Lock className="w-3.5 h-3.5" /> {t.secure}
              </p>
            </Card>
          </form>
        )}

        {done && (
          <section ref={doneRef} tabIndex={-1} className="bg-white rounded-2xl p-5 mb-4 shadow-sm border border-gray-100 text-center focus:outline-none">
            <CheckCircle2 className="w-16 h-16 mx-auto text-green-600" strokeWidth={1.6} />
            <h2 className="text-2xl font-extrabold text-green-700 mt-1" style={heading}>{ORDER_ENDPOINT ? t.doneOkH : t.doneWaH}</h2>
            <p className="mt-1.5">{ORDER_ENDPOINT ? t.doneOkP : t.doneWaP}</p>
            <span className="inline-block my-2.5 bg-stone-100 border border-dashed border-stone-300 rounded-lg px-3.5 py-1 font-bold tracking-wider">
              {t.oid} {done.oid}
            </span>
            <div className="text-left border-t border-gray-100 mt-2.5">
              {[
                [t.rName, (inst ? done.data.institution + ", " : "") + done.data.name],
                [t.rPhone, done.data.phone],
                [t.rBooks, done.chosen.map((b) => `${en ? b.sen : b.sbn} × ${num(b.q)}`).join(", ")],
                [t.rCopies, num(done.calc.copies) + t.rOff(done.calc.pct)],
                [t.rDel, done.calc.del ? tk(done.calc.del) : t.rDelFree],
                [t.rPaid, `${tk(done.calc.total)} · ${done.data.payment === BKASH_PAY ? t.pB : t.pIS}`],
                [t.rTrx, done.data.trx],
              ].map(([a, b]) => (
                <div key={a} className="flex justify-between gap-3 py-2 border-b border-gray-100 text-[15px]">
                  <span className="text-gray-500">{a}</span>
                  <span className="text-right font-semibold">{b}</span>
                </div>
              ))}
            </div>
            <p className="text-sm text-gray-500 mt-3.5">{t.doneHelp}</p>
            <a href={done.wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 mt-4 px-6 py-3 rounded-full bg-green-600 text-white font-bold hover:bg-green-700">
              <MessageCircle className="w-5 h-5" /> {ORDER_ENDPOINT ? t.doneOkWa : t.doneWaWa}
            </a>
            <Link to={`/track-order?order=${encodeURIComponent(done.oid)}&phone=${encodeURIComponent(done.data.phone)}`} className="inline-flex items-center gap-2 mt-4 ml-2 px-6 py-3 rounded-full border-2 border-indigo-600 text-indigo-700 font-bold hover:bg-indigo-50">{en ? "Track this order" : "অর্ডার ট্র্যাক করুন"}</Link>
          </section>
        )}

        {/* Policies */}
        <Card id="policy">
          <h2 className="text-xl font-extrabold text-indigo-700 mb-3" style={heading}>{t.polH}</h2>
          <Policy icon={Truck} title={t.dlvH} items={t.dlvP} />
          <Policy icon={RotateCcw} title={t.refH} items={t.refP} />
        </Card>

        {/* Seller and contact */}
        <Card>
          <div className="flex gap-3 items-start">
            <Building2 className="w-6 h-6 text-indigo-600 flex-shrink-0 mt-0.5" />
            <div className="text-[15px] leading-relaxed">
              <p className="font-bold">{t.sellH}: {t.sell}</p>
              <p className="flex items-start gap-1.5 text-gray-600 mt-1"><MapPin className="w-4 h-4 mt-1 flex-shrink-0" /> {t.addrOff}</p>
              <a href={`tel:${PHONE_TEL}`} className="inline-flex items-center gap-1.5 mt-1 text-xl font-extrabold text-indigo-700" style={heading}>
                <Phone className="w-5 h-5" /> {PHONE}
              </a>
              <p className="text-sm mt-1">
                <Link to="/" className="text-indigo-700 font-semibold">albayaninstitute.com</Link>
                {" · "}
                <a href="https://facebook.com/albayanarabi" target="_blank" rel="noopener noreferrer" className="text-indigo-700 font-semibold">facebook.com/albayanarabi</a>
              </p>
            </div>
          </div>
        </Card>
      </main>

      <footer className="text-center text-[13px] text-gray-500 px-4 pt-1 pb-6">
        {t.foot}
        <br />© {new Date().getFullYear()} {t.pub}
      </footer>

      {/* Sticky total */}
      <div
        aria-hidden="true"
        className={`fixed inset-x-0 bottom-0 z-30 bg-white border-t border-gray-200 shadow-[0_-6px_20px_rgba(0,0,0,0.1)] px-3.5 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] flex items-center justify-between gap-3 transition-transform duration-200 ${
          c.copies > 0 && !done ? "translate-y-0" : "translate-y-[110%]"
        }`}
      >
        <div>
          <small className="block text-[12.5px] text-gray-500 leading-tight">{t.stCopies(num(c.copies), c.pct)}</small>
          <b className="text-2xl font-extrabold text-indigo-700" style={heading}>{tk(c.total)}</b>
        </div>
        <a href="#pay" tabIndex={-1} className="bg-indigo-600 text-white font-bold rounded-xl px-4 py-2.5 whitespace-nowrap">{t.stGo}</a>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

const heading = { fontFamily: "'Anek Bangla', 'Hind Siliguri', sans-serif" };

function Card({ children, id }) {
  return (
    <section id={id} className="bg-white rounded-2xl px-4 sm:px-5 py-5 mb-4 shadow-sm border border-gray-100 scroll-mt-20">
      {children}
    </section>
  );
}

function StepHead({ n, title, sub, num }) {
  return (
    <div className="flex items-center gap-2.5 mb-3.5">
      <span className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-600 text-white grid place-items-center font-extrabold" style={heading}>{num(n)}</span>
      <div>
        <h2 className="text-xl font-extrabold text-indigo-700 leading-tight" style={heading}>{title}</h2>
        <p className="text-[13.5px] text-gray-500">{sub}</p>
      </div>
    </div>
  );
}

function Field({ label, hint, req, err, children }) {
  return (
    <label className="block mt-3.5">
      <span className="block font-semibold text-[15px] mb-1">
        {label} {req && <i className="not-italic text-red-600">*</i>} {hint && <em className="not-italic font-normal text-[13px] text-gray-500">{hint}</em>}
      </span>
      {children}
      {err && <span className="block text-red-600 text-[13.5px] font-semibold mt-1">{err}</span>}
    </label>
  );
}

function Choice({ name, value, checked, onChange, icon: Icon, label, small, fee, compact }) {
  return (
    <label
      className={`relative flex ${compact ? "max-[420px]:flex-row max-[420px]:justify-start max-[420px]:text-left max-[420px]:gap-2.5" : ""} flex-col items-center gap-0.5 rounded-2xl border-2 px-2 ${compact ? "py-2.5 text-[14.5px]" : "py-3"} text-center font-bold cursor-pointer transition has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-indigo-600 ${
        checked ? "border-indigo-600 bg-indigo-50/60 text-indigo-700 ring-4 ring-indigo-600/10" : "border-gray-200 hover:border-gray-300"
      }`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="absolute opacity-0 pointer-events-none" />
      <Icon className="w-6 h-6" strokeWidth={1.8} />
      <span>{label}</span>
      {small && <small className="font-medium text-gray-500 text-[12.5px]">{small}</small>}
      {fee && (
        <span className={`inline-block mt-0.5 max-[420px]:ml-auto rounded-full px-2.5 text-[13px] font-bold ${checked ? "bg-indigo-600 text-white" : "bg-indigo-50 text-indigo-700"}`}>
          {fee}
        </span>
      )}
    </label>
  );
}

function Row({ a, b, cls = "" }) {
  return (
    <div className={`flex justify-between py-0.5 ${cls || "opacity-90"}`}>
      <span>{a}</span>
      <span>{b}</span>
    </div>
  );
}

function Account({ label, number, t }) {
  const [state, setState] = useState("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(number);
      setState("ok");
    } catch {
      setState("fail");
    }
    setTimeout(() => setState("idle"), 2200);
  };
  return (
    <div className="flex items-center justify-between gap-2.5 mt-3 rounded-2xl border-[1.5px] border-indigo-100 px-3.5 py-3">
      <div className="min-w-0">
        <small className="block text-[13px] text-gray-500 leading-snug">{label}</small>
        <span className="block text-lg font-bold tracking-wide break-all">{number}</span>
      </div>
      <button type="button" onClick={copy} className="flex-shrink-0 inline-flex items-center gap-1 rounded-full bg-indigo-600 text-white px-3.5 py-1.5 text-sm font-bold">
        {state === "idle" && <Copy className="w-3.5 h-3.5" />}
        {state === "ok" ? t.copied : state === "fail" ? t.copyFail : t.copy}
      </button>
    </div>
  );
}

function Policy({ icon: Icon, title, items }) {
  return (
    <div className="mt-3 first-of-type:mt-0">
      <h3 className="flex items-center gap-2 font-bold text-[16px]">
        <Icon className="w-5 h-5 text-indigo-600" /> {title}
      </h3>
      <ul className="mt-1.5 space-y-1.5 text-[14.5px] text-gray-700 list-disc pl-6 marker:text-indigo-400">
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  );
}
