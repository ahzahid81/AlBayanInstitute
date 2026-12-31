// Decorative geometric motifs for the public pages. All are aria-hidden: they carry no content.

const point = (i, n, r) => {
  const a = (Math.PI * 2 * i) / n - Math.PI / 2;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
};

// Star polygon: n points on a circle, each joined to the one `step` places on.
const starLines = (n, step, r) =>
  Array.from({ length: n }, (_, i) => {
    const [x1, y1] = point(i, n, r);
    const [x2, y2] = point(i + step, n, r);
    return `M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`;
  }).join("");

// Solid eight-pointed star centred on (cx, cy).
const solidStar = (cx, cy, r) =>
  Array.from({ length: 16 }, (_, i) => {
    const a = (Math.PI * i) / 8 - Math.PI / 2;
    const d = i % 2 ? r * 0.45 : r;
    return `${i ? "L" : "M"}${(cx + d * Math.cos(a)).toFixed(2)} ${(cy + d * Math.sin(a)).toFixed(2)}`;
  }).join("") + "z";

const OUTER = starLines(16, 6, 46);
const INNER = starLines(16, 5, 17.5);
const DIVIDER_STAR = solidStar(12, 12, 12);
const FINIAL_STAR = solidStar(60, 8, 8);

// Sixteen-pointed rosette drawn in fine lines.
export function Rosette({ className = "", strokeWidth = 0.35 }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth={strokeWidth} className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="49" />
      <circle cx="50" cy="50" r="46" />
      <path d={OUTER} />
      <circle cx="50" cy="50" r="17.5" />
      <path d={INNER} />
    </svg>
  );
}

// Heading underline: two fading lines that meet at an eight-pointed star.
export function StarDivider({ align = "center", className = "" }) {
  return (
    <span className={`flex items-center gap-2 ${align === "center" ? "justify-center" : ""} ${className}`} aria-hidden="true">
      <span className={`h-px bg-gradient-to-r from-transparent to-indigo-400 ${align === "center" ? "w-14" : "w-6"}`} />
      <svg viewBox="0 0 24 24" className="w-4 h-4 text-amber-500" fill="currentColor">
        <path d={DIVIDER_STAR} />
      </svg>
      <span className="h-px w-14 bg-gradient-to-l from-transparent to-indigo-400" />
    </span>
  );
}

// Cover for a course or event that has no picture: its first letter inside a pointed arch.
export function ArchCover({ letter, className = "" }) {
  return (
    <div className={`relative w-full h-full flex items-center justify-center overflow-hidden ${className}`}>
      <span className="absolute inset-0 geo-gold opacity-[0.13]" aria-hidden="true" />
      <svg viewBox="0 0 120 130" fill="none" stroke="currentColor" className="absolute left-1/2 bottom-0 h-[88%] -translate-x-1/2 text-amber-300 transition-transform duration-700 origin-bottom group-hover:scale-[1.04]" aria-hidden="true">
        <path d="M14 130V66C14 40 40 32 60 10C80 32 106 40 106 66V130" fill="rgb(0 0 0 / 0.22)" strokeWidth="1.4" strokeOpacity="0.75" />
        <path d="M21 130V68C21 46 43 38 60 20C77 38 99 46 99 68V130" strokeWidth="0.7" strokeOpacity="0.45" />
        <path d={FINIAL_STAR} fill="currentColor" stroke="none" />
      </svg>
      <span className="relative mt-[12%] text-5xl font-extrabold text-amber-300 leading-none" style={{ fontFamily: "var(--font-display)" }}>{letter}</span>
    </div>
  );
}

// Lantern hanging from the top of its section. `cord` is a height class for the cord.
export function Lantern({ className = "", cord = "h-32", size = "w-11", delay = "0s" }) {
  return (
    <div className={`sway pointer-events-none absolute top-0 flex flex-col items-center ${className}`} style={{ animationDelay: delay }} aria-hidden="true">
      <span className={`w-px bg-gradient-to-b from-amber-400/20 to-amber-500 ${cord}`} />
      <span className={`relative ${size}`}>
        <span className="lamp-glow absolute left-1/2 top-[58%] w-[300%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full" />
        <svg viewBox="0 0 60 112" className="relative block w-full h-auto" fill="none" strokeLinejoin="round">
          <circle cx="30" cy="5" r="3.6" stroke="#d97706" strokeWidth="1.6" />
          <path d="M30 9C31 17 47 22 48 34H12C13 22 29 17 30 9Z" fill="#99191e" stroke="#7a1418" />
          <path d="M8 34H52L49 40H11Z" fill="#f59e0b" />
          <path d="M11 40H49L54 62L46 88H14L6 62Z" fill="#fef3c7" stroke="#b45309" strokeWidth="1.4" />
          <path d="M23 40L20 62L24 88M37 40L40 62L36 88M6 62H54" stroke="#b45309" strokeWidth="1.1" />
          <path d="M30 48L34 58L44 62L34 66L30 77L26 66L16 62L26 58Z" fill="#fbbf24" stroke="#d97706" strokeWidth="0.9" />
          <path d="M14 88H46L43 94H17Z" fill="#f59e0b" />
          <path d="M20 94H40L34 101H26Z" fill="#99191e" />
          <path d="M30 101V108" stroke="#d97706" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="30" cy="109.5" r="2" fill="#f59e0b" />
        </svg>
      </span>
    </div>
  );
}

// Icon on an eight-pointed star.
export function StarBadge({ icon: Icon, className = "", iconClass = "" }) {
  return (
    <span className="relative inline-flex w-[4.5rem] h-[4.5rem] flex-shrink-0" aria-hidden="true">
      <span className={`khatim absolute inset-0 transition duration-700 group-hover:rotate-45 ${className}`} />
      <Icon className={`relative m-auto w-7 h-7 transition-colors duration-300 ${iconClass}`} strokeWidth={1.8} />
    </span>
  );
}

// The pointed-arch shape used by .arch-window; render once on a page that uses it.
const ARCH = "M0 1V.3C0 .19 .3 .15 .5 0C.7 .15 1 .19 1 .3V1Z";
export function ArchWindowDefs() {
  return (
    <svg className="absolute w-0 h-0" aria-hidden="true">
      <clipPath id="arch-window" clipPathUnits="objectBoundingBox"><path d={ARCH} /></clipPath>
    </svg>
  );
}
export function ArchOutline({ className = "" }) {
  return (
    <svg viewBox="0 0 1 1" preserveAspectRatio="none" fill="none" stroke="currentColor" className={className} aria-hidden="true">
      <path d={ARCH} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
