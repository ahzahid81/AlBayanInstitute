import { useEffect, useRef, useState } from "react";
import { Search, Loader2 } from "lucide-react";
import api from "../services/api";
import { Avatar, cx } from "./ui";

// Type a name, student ID or mobile number and pick a student.
export default function StudentSearch({ onSelect, placeholder = "Search by name, student ID or mobile", autoFocus, className = "" }) {
  const [q, setQ] = useState("");
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setList([]); return undefined; }
    setLoading(true);
    const t = setTimeout(() => {
      api.get(`/students/search?q=${encodeURIComponent(term)}`)
        .then((r) => { setList(r.data || []); setOpen(true); })
        .catch(() => setList([]))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={box} className={cx("relative", className)}>
      <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
      <input
        autoFocus={autoFocus}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => list.length && setOpen(true)}
        placeholder={placeholder}
        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
      />
      {loading && <Loader2 className="w-4 h-4 text-indigo-500 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />}
      {open && q.trim().length >= 2 && !loading && (
        <div className="absolute z-30 mt-1 w-full bg-white rounded-xl border border-gray-200 shadow-lg max-h-80 overflow-y-auto">
          {list.length === 0 ? (
            <p className="px-4 py-3 text-sm text-gray-500">No student found.</p>
          ) : list.map((s) => (
            <button
              type="button"
              key={s._id}
              onClick={() => { onSelect(s); setOpen(false); setQ(""); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-indigo-50 text-left"
            >
              <Avatar src={s.photo} name={s.name} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900 truncate">{s.name} <span className="text-xs font-mono text-gray-400">{s.studentId}</span></p>
                <p className="text-xs text-gray-500 truncate">{s.mobile}{s.enrollments?.length ? ` · ${s.enrollments.filter((e) => e.status === "Active").map((e) => `${e.course?.name} (${e.batch?.name})`).join(", ")}` : ""}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
