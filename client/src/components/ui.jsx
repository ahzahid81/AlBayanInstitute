/* eslint-disable react-refresh/only-export-components -- shared UI kit: components plus small helpers */
// Shared building blocks for the admin panel, so every screen looks the same.
import { useCallback, useEffect, useRef, useState } from "react";
import { bdDateInput, bdToday } from "../utils/bdTime";
import { Loader2, X, Inbox } from "lucide-react";
import api from "../services/api";

export const cx = (...c) => c.filter(Boolean).join(" ");

export const money = (n) => `৳${Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—");
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
// Today in Bangladesh (the server works in Asia/Dhaka), whatever the device clock zone.
export const todayStr = () => bdToday();
export const toInputDate = (d) => (d ? bdDateInput(d) : "");
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const errMsg = (e, fallback = "Something went wrong") => e?.response?.data?.message || e?.message || fallback;
export const currentUser = () => { try { return JSON.parse(localStorage.getItem("teacher")) || {}; } catch { return {}; } };
export const batchLabel = (b) => (b ? `${b.name}${b.code ? ` (${b.code})` : ""}` : "");

// Fetch a URL and keep it fresh: const { data, loading, error, reload } = useFetch("/batches")
export function useFetch(url, { initial = null, deps = [] } = {}) {
  const [state, setState] = useState({ data: initial, loading: !!url, error: null });
  const latest = useRef(0);
  const load = useCallback(async () => {
    const id = ++latest.current; // a slower, older answer must not replace a newer one
    if (!url) { setState({ data: initial, loading: false, error: null }); return; }
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await api.get(url);
      if (id === latest.current) setState({ data: res.data, loading: false, error: null });
    } catch (e) {
      if (id === latest.current) setState((s) => ({ ...s, loading: false, error: errMsg(e) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, ...deps]);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load, setData: (d) => setState((s) => ({ ...s, data: typeof d === "function" ? d(s.data) : d })) };
}

export function PageHeader({ title, subtitle, actions, icon: Icon }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 print:hidden">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-600/25 ring-1 ring-inset ring-white/15 flex items-center justify-center flex-shrink-0">
            <Icon className="w-5 h-5" strokeWidth={2} />
          </div>
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">{title}</h1>
          {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = "", title, actions, padded = true }) {
  return (
    <div className={cx("bg-white rounded-2xl border border-gray-200/70 shadow-sm shadow-gray-900/[0.03] transition-shadow duration-200", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-gray-100 bg-gradient-to-b from-gray-50/70 to-transparent rounded-t-2xl">
          {title && <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-gray-900"><span className="w-1 h-4 rounded-full bg-gradient-to-b from-indigo-500 to-amber-400" aria-hidden="true" />{title}</h2>}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={padded ? "p-5" : ""}>{children}</div>
    </div>
  );
}

const BTN = {
  primary: "bg-gradient-to-b from-indigo-500 to-indigo-600 text-white hover:from-indigo-600 hover:to-indigo-700 shadow-md shadow-indigo-600/25 ring-1 ring-inset ring-white/15",
  secondary: "bg-white text-gray-700 border border-gray-200 shadow-xs hover:bg-gray-50 hover:border-gray-300",
  danger: "bg-gradient-to-b from-red-500 to-red-600 text-white hover:from-red-600 hover:to-red-700 shadow-md shadow-red-600/20",
  ghost: "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
  success: "bg-gradient-to-b from-emerald-500 to-emerald-600 text-white hover:from-emerald-600 hover:to-emerald-700 shadow-md shadow-emerald-600/20",
  soft: "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100 hover:bg-indigo-100",
};

export function Button({ variant = "primary", size = "md", icon: Icon, loading, children, className = "", ...props }) {
  const sz = size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-sm";
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className={cx("inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition duration-150 hover:-translate-y-px active:translate-y-0 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100", sz, BTN[variant], className)}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : Icon ? <Icon className={size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4"} /> : null}
      {children}
    </button>
  );
}

const INPUT = "w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 shadow-xs transition hover:border-gray-300 focus:outline-none focus:ring-4 focus:ring-indigo-500/15 focus:border-indigo-500 disabled:bg-gray-50 disabled:text-gray-500";

export function Field({ label, hint, required, children, className = "" }) {
  return (
    <label className={cx("block", className)}>
      {label && (
        <span className="block text-xs font-semibold text-gray-700 mb-1.5">
          {label} {required && <span className="text-red-500">*</span>}
        </span>
      )}
      {children}
      {hint && <span className="block text-xs text-gray-400 mt-1">{hint}</span>}
    </label>
  );
}

export const Input = ({ className = "", ...p }) => <input {...p} className={cx(INPUT, className)} />;
export const Textarea = ({ className = "", ...p }) => <textarea rows={3} {...p} className={cx(INPUT, className)} />;
export function Select({ options = [], placeholder, className = "", ...p }) {
  return (
    <select {...p} className={cx(INPUT, "pr-8", className)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (typeof o === "string" ? <option key={o} value={o}>{statusLabel(o)}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
    </select>
  );
}

const BADGE = {
  gray: "bg-gray-100 text-gray-700 ring-1 ring-gray-200",
  green: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  red: "bg-red-50 text-red-700 ring-1 ring-red-200",
  amber: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  blue: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
  indigo: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200",
  purple: "bg-purple-50 text-purple-700 ring-1 ring-purple-200",
};
export const Badge = ({ color = "gray", children, className = "" }) => (
  <span className={cx("inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap", BADGE[color], className)}>{children}</span>
);

const STATUS_COLOR = {
  Active: "green", Running: "green", Paid: "green", Delivered: "green", Verified: "green", Admitted: "green", Present: "green", Completed: "blue", Pass: "green",
  Upcoming: "blue", New: "blue", Approved: "indigo", Confirmed: "indigo", Packed: "purple", Shipped: "indigo", Contacted: "amber", Partial: "amber", Late: "amber", Leave: "amber", Suspended: "amber", Unverified: "amber",
  Inactive: "gray", Archived: "gray", Alumni: "purple", Due: "red", Dropped: "red", Cancelled: "red", Rejected: "red", Returned: "red", Absent: "red", Fail: "red", Refunded: "gray", Waived: "gray",
};
// Display-only American spelling for stored status values (the stored value stays "Cancelled").
export const statusLabel = (s) => (s === "Cancelled" ? "Canceled" : s);
export const StatusBadge = ({ status }) => <Badge color={STATUS_COLOR[status] || "gray"}>{statusLabel(status)}</Badge>;

export function Spinner({ label = "Loading..." }) {
  return (
    <div className="py-16 text-center">
      <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
      <p className="text-sm text-gray-400 mt-3">{label}</p>
    </div>
  );
}

export function Empty({ icon: Icon = Inbox, title = "Nothing here yet", text, action }) {
  return (
    <div className="py-14 px-4 text-center">
      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-50 to-amber-50/60 ring-1 ring-indigo-100 flex items-center justify-center mx-auto">
        <Icon className="w-7 h-7 text-indigo-400" strokeWidth={1.75} />
      </div>
      <p className="text-base font-semibold text-gray-800 mt-4">{title}</p>
      {text && <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 flex items-center justify-between gap-3 animate-fade-in">
      <span>{error}</span>
      {onRetry && <button onClick={onRetry} className="font-semibold underline">Retry</button>}
    </div>
  );
}

export function StatCard({ label, value, sub, icon: Icon, tone = "indigo", onClick }) {
  const glows = { indigo: "bg-indigo-100/70", green: "bg-emerald-100/70", red: "bg-red-100/70", amber: "bg-amber-100/70", blue: "bg-blue-100/70", purple: "bg-purple-100/70" };
  const lines = { indigo: "from-indigo-500 to-amber-400", green: "from-emerald-500 to-emerald-300", red: "from-red-500 to-red-300", amber: "from-amber-500 to-amber-300", blue: "from-blue-500 to-blue-300", purple: "from-purple-500 to-purple-300" };
  const tones = { indigo: "bg-indigo-50 text-indigo-600 ring-indigo-100", green: "bg-emerald-50 text-emerald-600 ring-emerald-100", red: "bg-red-50 text-red-600 ring-red-100", amber: "bg-amber-50 text-amber-600 ring-amber-100", blue: "bg-blue-50 text-blue-600 ring-blue-100", purple: "bg-purple-50 text-purple-600 ring-purple-100" };
  return (
    <div onClick={onClick} className={cx("group relative overflow-hidden bg-white rounded-2xl border border-gray-200/70 p-5 shadow-sm shadow-gray-900/[0.03] transition duration-200", onClick && "cursor-pointer hover:shadow-lg hover:-translate-y-0.5 hover:border-gray-300/80")}>
      <span className={cx("pointer-events-none absolute -right-8 -top-8 w-28 h-28 rounded-full opacity-60 blur-2xl transition-opacity duration-300 group-hover:opacity-100", glows[tone] || glows.indigo)} aria-hidden="true" />
      <span className={cx("pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r opacity-0 transition-opacity duration-300 group-hover:opacity-100", lines[tone] || lines.indigo)} aria-hidden="true" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">{label}</p>
          <p className="text-2xl font-bold tracking-tight text-gray-900 mt-1.5 truncate tabular-nums">{value}</p>
          {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
        </div>
        {Icon && <div className={cx("w-11 h-11 rounded-xl ring-1 flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-105", tones[tone])}><Icon className="w-5 h-5" /></div>}
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, wide }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-start sm:items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm overflow-y-auto animate-fade-in" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={cx("accent-top bg-white rounded-2xl shadow-2xl ring-1 ring-gray-900/5 w-full my-8 animate-fade-up", wide ? "max-w-3xl" : "max-w-lg")}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold tracking-tight text-gray-900">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition" aria-label="Close"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5">{children}</div>
        {footer && <div className="px-5 py-4 border-t border-gray-100 bg-gray-50/60 rounded-b-2xl flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

// Simple table. columns: [{ key, label, render?(row), className? }]
export function Table({ columns, rows, rowKey = "_id", empty, onRowClick }) {
  if (!rows?.length) return empty || <Empty />;
  return (
    <div className="overflow-x-auto rounded-2xl">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wider bg-gradient-to-b from-gray-50 to-gray-50/40 border-b border-gray-200/70">
            {columns.map((c) => <th key={c.key} className={cx("px-4 py-3 whitespace-nowrap", c.className)}>{c.label}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((r, i) => (
            <tr key={r[rowKey] || i} onClick={onRowClick ? () => onRowClick(r) : undefined} className={cx("transition-colors hover:bg-indigo-50/40", onRowClick && "cursor-pointer")}>
              {columns.map((c) => <td key={c.key} className={cx("px-4 py-3 align-top", c.className)}>{c.render ? c.render(r, i) : r[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="flex gap-1 p-1 bg-gray-100/80 ring-1 ring-gray-200/60 rounded-xl w-fit max-w-full overflow-x-auto print:hidden">
      {tabs.map((t) => (
        <button key={t.value} onClick={() => onChange(t.value)} className={cx("px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition", value === t.value ? "bg-white text-indigo-700 shadow-md shadow-gray-900/5 ring-1 ring-gray-200/70" : "text-gray-600 hover:text-gray-900 hover:bg-white/60")}>
          {t.label}{t.count !== undefined && <span className={cx("ml-1.5 text-xs tabular-nums", value === t.value ? "text-indigo-400" : "text-gray-400")}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

const AVATAR = { 8: "w-8 h-8", 9: "w-9 h-9", 10: "w-10 h-10", 12: "w-12 h-12", 16: "w-16 h-16" };
export function Avatar({ src, name, size = 9 }) {
  const initials = String(name || "?").split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase();
  const sz = AVATAR[size] || AVATAR[9];
  return src ? (
    <img src={fileUrl(src)} alt={name} className={`${sz} rounded-full object-cover ring-2 ring-white flex-shrink-0`} />
  ) : (
    <div className={`${sz} rounded-full bg-gradient-to-br from-indigo-50 to-indigo-100 text-indigo-700 ring-1 ring-indigo-100 flex items-center justify-center text-xs font-bold flex-shrink-0`}>{initials}</div>
  );
}

// Course + batch pickers used on many screens.
export function useCoursesAndBatches({ all = true } = {}) {
  const courses = useFetch(`/courses?all=1`, { initial: [] });
  const batches = useFetch(`/batches${all ? "?all=1" : ""}`, { initial: [] });
  return { courses: courses.data || [], batches: batches.data || [], loading: courses.loading || batches.loading, reload: () => { courses.reload(); batches.reload(); } };
}

export function CourseBatchFilter({ course, batch, onChange, courses, batches, allowAllBatches = true, batchStatus }) {
  const visible = batches.filter((b) => (!course || (b.course?._id || b.course) === course) && (!batchStatus || batchStatus.includes(b.status)));
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      <Select value={course} onChange={(e) => onChange({ course: e.target.value, batch: "" })} placeholder="All courses" options={courses.map((c) => ({ value: c._id, label: c.name }))} />
      <Select value={batch} onChange={(e) => onChange({ course, batch: e.target.value })} placeholder={allowAllBatches ? "All batches" : "Choose batch"} options={visible.map((b) => ({ value: b._id, label: `${b.name} (${b.code})${course ? "" : ` — ${b.course?.name || ""}`}` }))} />
    </div>
  );
}

// Uploaded files are served by the API server, not the website.
const API_ORIGIN = String(import.meta.env.VITE_API_URL || "").replace(/\/api\/?$/, "");
export const fileUrl = (p) => (!p ? "" : /^(https?:|data:|blob:)/.test(p) ? p : p.startsWith("/uploads") ? `${API_ORIGIN}${p}` : p);

export const COURSE_CATEGORIES = ["Arabic Language", "Quran", "Islamic Studies", "Shariah", "Spoken Arabic", "Kids", "Other"];
export const WEEK_DAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
export const BATCH_STATUSES = ["Upcoming", "Running", "Completed", "Cancelled"];
export const ENROLL_STATUSES = ["Active", "Completed", "Dropped", "Suspended"];
export const fmtTime = (t) => {
  if (!t) return "";
  const [h, m] = String(t).split(":").map(Number);
  if (Number.isNaN(h)) return t;
  return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};
export const scheduleText = (b) => [b?.days?.length ? b.days.join(", ") : "", b?.startTime ? `${fmtTime(b.startTime)}${b.endTime ? `–${fmtTime(b.endTime)}` : ""}` : ""].filter(Boolean).join(" · ");

// Shows a newly created password once. It is not stored anywhere readable afterwards.
export function PasswordModal({ info, onClose }) {
  const [copied, setCopied] = useState(false);
  if (!info) return null;
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${info.login}\n${info.password}`); setCopied(true); } catch { /* clipboard blocked */ }
  };
  return (
    <Modal open onClose={onClose} title={info.title || "New password"} footer={<><Button variant="secondary" onClick={copy}>{copied ? "Copied" : "Copy"}</Button><Button onClick={onClose}>I have noted it</Button></>}>
      <p className="text-sm text-gray-600">Give this to {info.name || "the user"} now. For security it is shown only once; if it is lost, reset the password again.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs text-gray-500 font-semibold">{info.loginLabel || "Login"}</p><p className="text-lg font-bold font-mono break-all">{info.login}</p></div>
        <div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs text-emerald-700 font-semibold">Password</p><p className="text-lg font-bold font-mono break-all">{info.password}</p></div>
      </div>
    </Modal>
  );
}
