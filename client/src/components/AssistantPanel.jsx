import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Send, X } from "lucide-react";
import api from "../services/api";
import queryCache, { fetcher, keys } from "../services/resources";
import { getSettings } from "../services/settingsCache";
import { answer, describeOrders, fromGemini } from "../lib/assistant/answer";

const logo = "/AlBayanLogo.png";
const MINUTES = 60_000;

// What the answers are made from: the same lists the public pages show. A part
// that cannot be loaded is left out, and the assistant says so when asked about it.
const read = (key, load) => queryCache.ensure(key, load, { staleTime: 2 * MINUTES }).then((e) => (e.status === "success" ? e.data : undefined));
const loadData = async () => {
  const [courses, catalog, events, settings] = await Promise.all([
    read(`${keys.courses}:all`, () => fetcher.courses()),
    read("public:catalog", () => api.get("/public/orders/catalog").then((r) => r.data)),
    read(`${keys.events}:4`, () => fetcher.events(4)),
    getSettings().then((r) => r.data).catch(() => undefined),
  ]);
  return { courses, catalog, events, settings };
};

const findOrders = (q) =>
  api.get("/public/orders/track", { params: { q } }).then((r) => r.data.orders || []).catch((e) => (e.response?.status === 404 ? [] : null));

// Some questions can go to Google's Gemini through our server, when the office has set it up.
// Google allows that only for adults, so the visitor is asked once per visit.
const AI_KEY = "ab-assistant-ai";
const savedChoice = () => { try { return sessionStorage.getItem(AI_KEY); } catch { return null; } };
const askGemini = (question, before, lang) =>
  api.post("/public/assistant", { question, before, lang, adult: true }, { timeout: 15_000 }).then((r) => r.data).catch(() => null);
const LONG_NUMBER = /[\d০-৯][\d০-৯\s-]{4,}[\d০-৯]/;

const savedLang = () => {
  try { return localStorage.getItem("ab-lang") === "en" ? "en" : "bn"; } catch { return "bn"; }
};

const HELLO = {
  bn: { from: "bot", text: "আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহ। আল বায়ান ইনস্টিটিউটে আপনাকে স্বাগতম।\n\nআমরা শিশু ও বড়দের আরবি ভাষা ও ইসলামী শরিয়াহ শেখাই, আর কায়েদাতুল বায়ান বই প্রকাশ করি। কোর্স, ভর্তি বা বই নিয়ে প্রশ্ন করুন।\n\nদ্বীনি বিষয়ে আমি নিজে থেকে কিছু বলি না, কুরআন, সহিহ হাদিস ও আলেমদের কথা উৎসসহ দেখাই।", links: [], more: ["আল বায়ান সম্পর্কে", "কোর্স ও ফি", "ভর্তি হব কীভাবে?", "বই ও দাম", "ইলম অর্জনের ফজিলত"] },
  en: { from: "bot", text: "Assalamu alaikum wa rahmatullah. Welcome to Al Bayan Institute.\n\nWe teach the Arabic language and Islamic Shariah to children and adults, and publish the Qayedatul Bayan books. Ask me about courses, admission or books.\n\nOn Islam I say nothing from myself. I show the Quran, authentic hadith and the words of scholars, with their sources.", links: [], more: ["About Al Bayan", "Courses and fees", "How do I enroll?", "Books and prices", "Importance of seeking knowledge"] },
};
const UI = {
  bn: { title: "আল বায়ান সহকারী", sub: "আল বায়ান সম্পর্কে উত্তর দেয়", ask: "আপনার প্রশ্ন লিখুন", send: "পাঠান", close: "বন্ধ করুন", wait: "উত্তর খুঁজছে", source: "উৎস দেখুন", consent: "আপনার প্রশ্নটি ভালোভাবে বুঝতে আমি গুগলের Gemini ব্যবহার করতে পারি। তখন প্রশ্নটি গুগলের কাছে যাবে, তারা তা সংরক্ষণ ও পর্যালোচনা করতে পারে। তাই নাম, নম্বর বা ব্যক্তিগত কথা লিখবেন না। গুগলের নিয়মে এটি শুধু ১৮ বছর বা তার বেশি বয়সীদের জন্য।", yes: "আমার বয়স ১৮+, ব্যবহার করুন", no: "না, এটি ছাড়াই উত্তর দিন", ai: "কিছু উত্তর Gemini দিয়ে তৈরি, ভুল হতে পারে। ফি ও তারিখ অফিসে মিলিয়ে নিন।" },
  en: { title: "Al Bayan Assistant", sub: "Answers about Al Bayan", ask: "Write your question", send: "Send", close: "Close", wait: "Finding the answer", source: "See the source", consent: "To understand your question better, I can use Google's Gemini. Your question then goes to Google, which may keep and review it, so please leave out names, numbers and private matters. Google allows this only for people aged 18 or older.", yes: "I am 18 or older, use it", no: "No, answer without it", ai: "Some answers are written with Gemini and can be wrong. Please confirm fees and dates with the office." },
};

export default function AssistantPanel({ open, onClose }) {
  const [lang, setLang] = useState(savedLang);
  const [messages, setMessages] = useState(() => [HELLO[lang]]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiReady, setAiReady] = useState(false); // the server has a Gemini key
  const [choice, setChoice] = useState(savedChoice); // "yes", "no" or not asked yet
  const [pending, setPending] = useState(null); // the question that waits for that choice
  const asked = useRef([]);
  const context = useRef({ lang });
  const input = useRef(null);
  const last = useRef(null);
  const consent = useRef(null);
  const ui = UI[lang];

  useEffect(() => {
    if (!open) return undefined;
    loadData();
    api.get("/public/assistant").then((r) => setAiReady(r.data?.ai === true)).catch(() => {});
    // On a phone the keyboard would cover the suggestions, so it opens on a tap.
    if (window.matchMedia("(min-width: 640px)").matches) input.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Show a new answer from its first line.
  useEffect(() => {
    if (!open) return;
    if (pending) consent.current?.scrollIntoView({ block: "end" });
    else if (messages.length > 1) last.current?.scrollIntoView({ block: "nearest" });
  }, [messages, busy, pending, open]);

  const switchLang = (next) => {
    setLang(next);
    context.current = { ...context.current, lang: next };
    if (messages.length === 1) setMessages([HELLO[next]]);
    try { localStorage.setItem("ab-lang", next); } catch { /* storage blocked */ }
  };

  const show = (reply) => setMessages((m) => [...m, { from: "bot", ...reply }]);

  const withGemini = async (q, own) => {
    const result = await askGemini(q, asked.current.slice(-2), own.context.lang);
    if (result?.kind === "danger") return answer("suicide", {}, own.context);
    return (result && fromGemini(result, own, q)) || own;
  };

  // `typed` is false for the ready-made questions, which the built-in answers always know.
  const send = async (question, typed = false) => {
    const q = question.trim();
    if (!q || busy || pending) return;
    setText("");
    setBusy(true);
    setMessages((m) => [...m, { from: "me", text: q }]);
    const data = await loadData();
    let reply = answer(q, data, context.current);
    setLang(reply.context.lang);
    if (reply.track) {
      context.current = reply.context;
      reply = describeOrders(await findOrders(reply.track), reply.context.lang);
    } else if (typed && aiReady && !reply.sure && choice !== "no" && !LONG_NUMBER.test(q)) {
      if (choice !== "yes") {
        context.current = reply.context;
        setPending({ q, own: reply });
        setBusy(false);
        return;
      }
      reply = await withGemini(q, reply);
    }
    context.current = reply.context || context.current;
    if (typed && !LONG_NUMBER.test(q)) asked.current = [...asked.current, q].slice(-2);
    show(reply);
    setBusy(false);
  };

  const choose = async (next) => {
    const { q, own } = pending;
    setPending(null);
    setChoice(next);
    try { sessionStorage.setItem(AI_KEY, next); } catch { /* storage blocked */ }
    setBusy(true);
    const reply = next === "yes" ? await withGemini(q, own) : own;
    context.current = reply.context || context.current;
    asked.current = [...asked.current, q].slice(-2);
    show(reply);
    setBusy(false);
  };

  if (!open) return null;
  const newest = messages.length - 1;

  return (
    <section
      role="dialog"
      aria-label={ui.title}
      lang={lang}
      className="print:hidden fixed z-[55] inset-0 sm:inset-auto sm:left-6 sm:bottom-6 sm:w-[24rem] sm:h-[min(38rem,calc(100dvh-3rem))] flex flex-col overflow-hidden bg-white sm:rounded-2xl sm:ring-1 sm:ring-black/10 shadow-2xl shadow-black/30"
    >
      <header className="flex items-center gap-3 px-4 py-3 bg-indigo-700 text-white">
        <img src={logo} alt="" className="w-10 h-10 object-contain rounded-xl bg-white p-1 flex-shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 className="font-bold leading-tight truncate">{ui.title}</h2>
          <p className="text-xs text-indigo-100 truncate">{ui.sub}</p>
        </div>
        <button type="button" lang={lang === "bn" ? "en" : "bn"} onClick={() => switchLang(lang === "bn" ? "en" : "bn")} className="h-10 px-3 rounded-lg text-sm font-semibold bg-white/15 hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white transition">
          {lang === "bn" ? "English" : "বাংলা"}
        </button>
        <button type="button" onClick={onClose} aria-label={ui.close} className="w-10 h-10 -mr-1 flex items-center justify-center rounded-lg hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white transition"><X className="w-5 h-5" /></button>
      </header>

      <div role="log" className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-3 bg-gray-50">
        {messages.map((m, i) => (
          <div key={i} ref={i === newest ? last : null} className={`scroll-my-4 flex flex-col ${m.from === "me" ? "items-end" : "items-start"}`}>
            <p className={`max-w-[88%] px-4 py-2.5 rounded-2xl text-[15px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere] ${m.from === "me" ? "bg-indigo-600 text-white rounded-br-md" : "bg-white text-gray-800 ring-1 ring-gray-200 rounded-bl-md"}`}>{m.text}</p>
            {m.quotes?.map((quote) => <Quote key={quote.id} quote={quote} source={UI[m.context?.lang || lang].source} />)}
            {m.note && <p className="mt-2 max-w-[88%] text-sm text-gray-600 leading-relaxed">{m.note}</p>}
            {m.links?.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {m.links.map((l, n) => <Action key={l.label} link={l} main={n === 0} onGo={onClose} />)}
              </div>
            )}
            {i === newest && !busy && !pending && m.more?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {m.more.map((q) => (
                  <button key={q} type="button" onClick={() => send(q)} className="min-h-10 px-3.5 py-2 rounded-full bg-white ring-1 ring-indigo-200 text-sm font-semibold text-indigo-700 text-left hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-indigo-600 transition">{q}</button>
                ))}
              </div>
            )}
          </div>
        ))}
        {pending && (
          <div ref={consent} className="scroll-my-4 max-w-[88%] p-4 rounded-2xl rounded-bl-md bg-white ring-1 ring-gray-200">
            <p className="text-[15px] leading-relaxed text-gray-800">{ui.consent}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => choose("yes")} className="min-h-11 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition">{ui.yes}</button>
              <button type="button" onClick={() => choose("no")} className="min-h-11 px-4 py-2 rounded-xl bg-white text-gray-800 text-sm font-bold ring-1 ring-gray-300 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition">{ui.no}</button>
            </div>
          </div>
        )}
        {busy && <p className="text-sm text-gray-500 motion-safe:animate-pulse">{ui.wait}...</p>}
      </div>

      {aiReady && choice === "yes" && <p className="px-4 pt-2 text-xs text-gray-500 bg-white">{ui.ai}</p>}
      <form onSubmit={(e) => { e.preventDefault(); send(text, true); }} className="flex items-center gap-2 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-gray-200 bg-white">
        <input
          ref={input}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          enterKeyHint="send"
          autoComplete="off"
          placeholder={ui.ask}
          aria-label={ui.ask}
          className="flex-1 min-w-0 h-11 px-4 rounded-xl border-[1.5px] border-gray-200 text-base sm:text-[15px] focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none"
        />
        <button type="submit" disabled={busy || Boolean(pending) || !text.trim()} aria-label={ui.send} className="w-11 h-11 flex items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition"><Send className="w-5 h-5" /></button>
      </form>
    </section>
  );
}

// The words of the Quran, a hadith or a scholar, with where they come from.
function Quote({ quote, source }) {
  return (
    <figure className="mt-2 w-full max-w-[94%] px-4 py-3 rounded-2xl bg-white ring-1 ring-gray-200">
      {quote.ar && <p dir="rtl" lang="ar" className="mb-2 font-arabic text-xl leading-[2] text-gray-900 text-right">{quote.ar}</p>}
      <blockquote className="text-[15px] leading-relaxed text-gray-800 [overflow-wrap:anywhere]">{quote.text}</blockquote>
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-x-3 text-sm">
        <span className="font-semibold text-gray-900">{quote.ref}</span>
        <a href={quote.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 min-h-10 font-semibold text-indigo-700 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-indigo-600">{source} <ArrowUpRight className="w-4 h-4" aria-hidden="true" /></a>
      </figcaption>
    </figure>
  );
}

// A page of this website closes the chat and opens; anything else opens as its own app or tab.
function Action({ link, main, onGo }) {
  const look = `inline-flex items-center gap-1.5 min-h-10 px-4 py-2 rounded-xl text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${main ? "bg-indigo-600 text-white hover:bg-indigo-700" : "bg-white text-gray-800 ring-1 ring-gray-300 hover:bg-gray-100"}`;
  if (link.to) return <Link to={link.to} onClick={onGo} className={look}>{link.label} <ArrowUpRight className="w-4 h-4" aria-hidden="true" /></Link>;
  const outside = link.href.startsWith("http");
  return <a href={link.href} {...(outside ? { target: "_blank", rel: "noreferrer" } : {})} className={look}>{link.label}{outside && <ArrowUpRight className="w-4 h-4" aria-hidden="true" />}</a>;
}
