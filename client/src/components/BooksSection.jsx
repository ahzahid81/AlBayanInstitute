import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, ShoppingCart, Truck, PackageSearch } from "lucide-react";
import api from "../services/api";
import { Rosette, StarDivider } from "./Motifs";

// Fallback when the API is unreachable; the server list is the source of truth.
const FALLBACK = [
  { code: "k1", title: "কায়েদাতুল বায়ান কিডস-১", full: 230, d20: 184 },
  { code: "k2", title: "কায়েদাতুল বায়ান কিডস-২", full: 210, d20: 168 },
  { code: "k3", title: "কায়েদাতুল বায়ান কিডস-৩", full: 190, d20: 152 },
  { code: "k4", title: "কায়েদাতুল বায়ান কিডস-৪", full: 175, d20: 140 },
  { code: "tj", title: "তাজভীদুল বায়ান", full: 220, d20: 176 },
];
const COLORS = ["from-rose-400 to-pink-600", "from-amber-400 to-orange-600", "from-emerald-400 to-teal-600", "from-sky-400 to-indigo-600", "from-indigo-600 to-purple-800"];

export default function BooksSection() {
  const [books, setBooks] = useState(FALLBACK);
  useEffect(() => {
    api.get("/public/orders/catalog").then((r) => { if (r.data?.books?.length) setBooks(r.data.books); }).catch(() => {});
  }, []);

  return (
    <section id="books" className="relative py-20 px-6 scroll-mt-20 bg-gradient-to-b from-amber-50/80 via-amber-50/50 to-white overflow-hidden">
      <div className="pointer-events-none absolute -top-24 right-0 w-96 h-96 rounded-full bg-amber-200/30 blur-3xl" />
      <div className="relative max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h3 className="inline-flex items-center gap-2 text-xs font-bold text-indigo-600 uppercase tracking-[0.16em]"><span className="w-6 h-px bg-gradient-to-r from-transparent to-indigo-300" aria-hidden="true" />Our books<span className="w-6 h-px bg-gradient-to-l from-transparent to-indigo-300" aria-hidden="true" /></h3>
          <h2 className="text-3xl sm:text-[2.75rem] sm:leading-tight font-extrabold tracking-tight text-gray-900 mt-3">Qayedatul Bayan series</h2>
          <StarDivider className="mt-4" />
          <p className="text-gray-500 mt-3 max-w-2xl mx-auto text-sm leading-relaxed">
            The books we teach with, written for children learning Arabic and correct Quran reading. Order for home or
            for your madrasa, with delivery by courier anywhere in Bangladesh.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {books.map((b, i) => (
            <div key={b.code} className="card-glow group bg-white rounded-2xl overflow-hidden border border-amber-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition duration-300">
              <div className="px-5 sm:px-6 pt-6 pb-2">
                <div className="book-3d aspect-[3/4]">
                  <div className="book h-full shadow-[10px_14px_24px_-10px_rgb(28_26_24/0.45)]">
                    <div className={`relative w-full h-full rounded-r-md rounded-l-sm bg-gradient-to-br ${COLORS[i % COLORS.length]} flex flex-col items-center justify-center text-white p-4 text-center overflow-hidden`}>
                    {/* Book spine and a soft sheen, so the cover reads as a book */}
                    <span className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/25 via-black/10 to-transparent" aria-hidden="true" />
                    <span className="absolute inset-y-0 left-3 w-px bg-white/25" aria-hidden="true" />
                    <span className="absolute -inset-y-4 -left-1/2 w-1/3 rotate-12 bg-white/15 blur-md translate-x-0 group-hover:translate-x-[400%] transition-transform duration-1000" aria-hidden="true" />
                    <span className="absolute inset-y-3 left-6 right-3 rounded-lg border border-white/45" aria-hidden="true" />
                    <span className="absolute inset-y-4 left-7 right-4 rounded-md border border-white/20" aria-hidden="true" />
                    <span className="relative ml-3 flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24">
                      <Rosette className="absolute inset-0 w-full h-full text-white/55" strokeWidth={0.6} />
                      <BookOpen className="relative w-8 h-8 drop-shadow" />
                    </span>
                    <p className="relative ml-3 mt-3 px-2 font-bold leading-snug drop-shadow-sm" style={{ fontFamily: "'Hind Siliguri', system-ui, sans-serif" }}>{b.title}</p>
                  </div>
                  </div>
                </div>
              </div>
              <div className="p-4">
                <p className="text-sm text-gray-400 line-through">৳{b.full}</p>
                <p className="text-xl font-extrabold text-indigo-700">৳{b.d20}<span className="text-xs font-semibold text-emerald-600 ml-1">20% off</span></p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link to="/order" className="btn-shine inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-600/25 transition active:scale-[0.98]"><ShoppingCart className="w-4 h-4" />Order books</Link>
          <Link to="/track-order" className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-white border border-gray-200 text-gray-800 font-bold shadow-sm hover:border-indigo-200 hover:text-indigo-700 transition active:scale-[0.98]"><PackageSearch className="w-4 h-4" />Track your order</Link>
        </div>
        <p className="mt-4 text-center text-sm text-gray-500 flex items-center justify-center gap-2"><Truck className="w-4 h-4" />30% off on 10 or more copies in total.</p>
      </div>
    </section>
  );
}
