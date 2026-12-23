import { Link } from "react-router-dom";

// Top bar of the public order and tracking pages.
export default function OrderHeader({ lang, onLang, to, label, icon: Icon }) {
  const next = lang === "en" ? "bn" : "en";
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl border-b border-gray-100">
      <div className="max-w-2xl mx-auto px-3.5 py-2.5 flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-2.5 min-w-0">
          <img src="/AlBayanLogo.png" alt="Al Bayan Institute" className="w-10 h-10 object-contain flex-shrink-0" />
          <span className="hidden sm:inline text-lg font-bold text-gray-900 leading-tight">Al Bayan Institute</span>
        </Link>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Link to={to} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-indigo-50 text-indigo-700 text-sm font-bold hover:bg-indigo-100 transition">
            <Icon className="w-4 h-4" /> {label}
          </Link>
          <button type="button" lang={next} onClick={() => onLang(next)} className="px-3.5 py-2 rounded-full border border-gray-300 text-sm font-bold text-gray-700 hover:border-indigo-300 hover:text-indigo-700 transition">
            {next === "en" ? "English" : "বাংলা"}
          </button>
        </div>
      </div>
    </header>
  );
}
