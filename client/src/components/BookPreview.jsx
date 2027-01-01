import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { INSIDE_PAGES, bnNum, heading } from "../pages/public/orderShared";

const FIRST = 10;
const LAST = 5;

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const T = {
  bn: { first: `প্রথম ${bnNum(FIRST)} পৃষ্ঠা`, last: `শেষ ${bnNum(LAST)} পৃষ্ঠা`, gap: (n) => `মাঝের ${bnNum(n)} পৃষ্ঠা ছাপা বইয়ে আছে`, page: (n) => `পৃষ্ঠা ${bnNum(n)}`, close: "বন্ধ করুন" },
  en: { first: `First ${FIRST} pages`, last: `Last ${LAST} pages`, gap: (n) => `The ${n} pages in between are in the printed book`, page: (n) => `page ${n}`, close: "Close" },
};

// Full-screen reader for the free sample pages of one book.
export default function BookPreview({ code, name, lang, onClose }) {
  const ref = useRef(null);
  const t = T[lang];
  const total = INSIDE_PAGES[code];

  useEffect(() => {
    const dialog = ref.current;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    dialog.showModal();
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = overflow;
      dialog.close();
    };
  }, []);

  const group = (title, pages) => (
    <section>
      <h3 className="py-3 text-center font-bold text-white">{title}</h3>
      <div className="grid gap-3">
        {pages.map((p) => (
          <img
            key={p}
            src={`/order/inside/${code}/${String(p).padStart(2, "0")}.webp`}
            alt={`${name}, ${t.page(p)}`}
            width="1100"
            height="1456"
            loading={p === 1 ? "eager" : "lazy"}
            className="block w-full h-auto rounded-lg bg-white"
          />
        ))}
      </div>
    </section>
  );

  return (
    <dialog
      ref={ref}
      aria-label={name}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 w-full h-dvh max-w-none max-h-none overflow-y-auto overscroll-contain bg-stone-800 text-gray-900"
      style={{ fontFamily: "'Hind Siliguri', system-ui, sans-serif" }}
    >
      <div className="sticky top-0 z-10 bg-white shadow-md">
        <div className="max-w-3xl mx-auto pl-4 pr-2 py-2 flex items-center justify-between gap-3">
          <h2 className="font-extrabold text-lg leading-snug" style={heading}>{name}</h2>
          <button type="button" onClick={onClose} className="h-11 px-4 rounded-xl bg-gray-100 font-bold inline-flex items-center gap-1.5 flex-shrink-0 hover:bg-gray-200 transition">
            <X className="w-5 h-5" /> {t.close}
          </button>
        </div>
      </div>
      <div className="max-w-3xl mx-auto px-2 sm:px-4 pb-10">
        {group(t.first, range(1, FIRST))}
        <p className="my-6 rounded-xl border border-dashed border-white/40 px-4 py-5 text-center text-[17px] font-semibold text-amber-200">{t.gap(total - FIRST - LAST)}</p>
        {group(t.last, range(total - LAST + 1, total))}
      </div>
    </dialog>
  );
}
