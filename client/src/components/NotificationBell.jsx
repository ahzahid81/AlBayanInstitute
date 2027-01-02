import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bell, NotebookPen, PlayCircle, ClipboardCheck, CheckCircle2, CalendarOff, X } from "lucide-react";
import studentApi from "../services/studentApi";

// Student portal bell: homework, new videos, quizzes and enrollment news.
// onOpen(tab) switches the portal to the tab a notification points to.
const ICONS = {
  homework: { icon: NotebookPen, cls: "bg-emerald-50 text-emerald-600" },
  video: { icon: PlayCircle, cls: "bg-indigo-50 text-indigo-600" },
  quiz: { icon: ClipboardCheck, cls: "bg-amber-50 text-amber-600" },
  holiday: { icon: CalendarOff, cls: "bg-amber-50 text-amber-700" },
  enrollment: { icon: CheckCircle2, cls: "bg-rose-50 text-rose-600" },
};

const ago = (d) => {
  const s = Math.max(0, (Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

export default function NotificationBell({ onOpen }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ unread: 0, notifications: [] });
  const [loaded, setLoaded] = useState(false);
  const [pos, setPos] = useState({ top: 0, right: 0 });
  const box = useRef(null);
  const panel = useRef(null);

  const load = useCallback(() => {
    studentApi.get("/student-portal/notifications").then((r) => { setData(r.data); setLoaded(true); }).catch(() => setLoaded(true));
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!box.current?.contains(e.target) && !panel.current?.contains(e.target)) setOpen(false); };
    const place = () => { const r = box.current?.getBoundingClientRect(); if (!r) return; const w = Math.min(352, window.innerWidth - 16); setPos({ top: r.bottom + 8, right: Math.max(8, Math.min(window.innerWidth - r.right, window.innerWidth - w - 8)) }); };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, [open]);

  const markAll = () => {
    setData((d) => ({ unread: 0, notifications: d.notifications.map((n) => ({ ...n, read: true })) }));
    studentApi.post("/student-portal/notifications/read", {}).catch(() => {});
  };

  const openItem = (n) => {
    if (!n.read) {
      setData((d) => ({ unread: Math.max(0, d.unread - 1), notifications: d.notifications.map((x) => (x.key === n.key ? { ...x, read: true } : x)) }));
      studentApi.post("/student-portal/notifications/read", { key: n.key }).catch(() => {});
    }
    setOpen(false);
    onOpen?.(n.tab);
  };

  const { unread, notifications } = data;
  return (
    <div className="relative" ref={box}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        className="relative inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur hover:bg-white/20 transition"
      >
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-amber-400 text-gray-900 ring-2 ring-white/80 shadow text-[11px] font-bold leading-5 text-center tabular-nums">{unread > 9 ? "9+" : unread}</span>
        )}
      </button>
      {open && createPortal(
        <div ref={panel} style={{ top: pos.top, right: pos.right }} className="fixed w-[22rem] max-w-[calc(100vw-1rem)] z-50 rounded-2xl bg-white text-gray-800 shadow-2xl shadow-gray-900/20 ring-1 ring-gray-200 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <p className="font-bold">Notifications</p>
            <div className="flex items-center gap-1">
              {unread > 0 && <button onClick={markAll} className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 px-2 py-1 rounded-lg hover:bg-indigo-50">Mark all read</button>}
              <button onClick={() => setOpen(false)} aria-label="Close" className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"><X className="w-4 h-4" /></button>
            </div>
          </div>
          <div className="max-h-[26rem] overflow-y-auto">
            {!loaded ? (
              <p className="p-6 text-center text-sm text-gray-500">Loading…</p>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center">
                <Bell className="w-8 h-8 mx-auto text-gray-300" />
                <p className="mt-2 text-sm font-semibold text-gray-600">No notifications yet</p>
                <p className="text-xs text-gray-400 mt-1">New homework, videos, quizzes and enrollment news will show here.</p>
              </div>
            ) : (
              notifications.map((n) => {
                const { icon: Icon, cls } = ICONS[n.type] || ICONS.enrollment;
                return (
                  <button key={n.key} onClick={() => openItem(n)} className={`w-full text-left flex gap-3 px-4 py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition ${n.read ? "" : "bg-indigo-50/40"}`}>
                    <span className={`w-9 h-9 flex-shrink-0 rounded-xl flex items-center justify-center ${cls}`}><Icon className="w-4 h-4" /></span>
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center gap-2">
                        <span className={`text-sm truncate ${n.read ? "font-medium text-gray-700" : "font-bold text-gray-900"}`}>{n.title}</span>
                        {!n.read && <span className="w-2 h-2 rounded-full bg-rose-500 flex-shrink-0" />}
                      </span>
                      <span className="block text-sm text-gray-600 line-clamp-2">{n.text}</span>
                      <span className="block text-[11px] text-gray-400 mt-0.5">{[n.meta, ago(n.at)].filter(Boolean).join(" · ")}</span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
