import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, ShoppingCart, Truck, PackageSearch } from "lucide-react";
import api from "../services/api";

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
    <section id="books" className="py-20 px-6 scroll-mt-20 bg-amber-50/60">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h3 className="text-sm font-semibold text-indigo-600 uppercase tracking-wider">Our books</h3>
          <h2 className="text-3xl font-bold text-gray-900 mt-3">Qayedatul Bayan series</h2>
          <p className="text-gray-500 mt-3 max-w-2xl mx-auto text-sm leading-relaxed">
            The books we teach with, written for children learning Arabic and correct Quran reading. Order for home or
            for your madrasa, with delivery by courier anywhere in Bangladesh.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {books.map((b, i) => (
            <div key={b.code} className="bg-white rounded-2xl overflow-hidden border border-amber-100 shadow-sm hover:shadow-lg transition">
              <div className={`aspect-[3/4] bg-gradient-to-br ${COLORS[i % COLORS.length]} flex flex-col items-center justify-center text-white p-4 text-center`}>
                <BookOpen className="w-10 h-10 opacity-80" />
                <p className="mt-3 font-bold leading-snug" style={{ fontFamily: "'Hind Siliguri', system-ui, sans-serif" }}>{b.title}</p>
              </div>
              <div className="p-4">
                <p className="text-sm text-gray-400 line-through">৳{b.full}</p>
                <p className="text-xl font-extrabold text-indigo-700">৳{b.d20}<span className="text-xs font-semibold text-emerald-600 ml-1">20% off</span></p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link to="/order" className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200"><ShoppingCart className="w-4 h-4" />Order books</Link>
          <Link to="/track-order" className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-white border border-gray-200 text-gray-800 font-bold hover:bg-gray-50"><PackageSearch className="w-4 h-4" />Track your order</Link>
        </div>
        <p className="mt-4 text-center text-sm text-gray-500 flex items-center justify-center gap-2"><Truck className="w-4 h-4" />30% off on 10 or more copies in total.</p>
      </div>
    </section>
  );
}
