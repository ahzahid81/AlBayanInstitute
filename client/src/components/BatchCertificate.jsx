import { useId } from "react";
import { QRCodeSVG } from "qrcode.react";
import signaturePrincipal from "../assets/signature-principal.png";
import { CERT_W as W, CERT_H as H, certificateUrl } from "../lib/certificate";

// The course certificate, drawn at A4 landscape size: Arabic on the right,
// English on the left. The ornament follows the Prophet's Mosque in Madinah
// (the red and white arches, the dome and the minarets) in the logo's red.
const LOGO = "/AlBayanLogo.png";
const FONTS = "https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Aref+Ruqaa:wght@700&family=EB+Garamond:wght@400;500;600;700&display=swap";
const RED = "#b82025";
const DEEP = "#8c171c";
const GOLD = "#b08a45";
const INK = "#1d1a18";
const SOFT = "#5f5852";
const HAIR = "#dccdb2";
const PAPER = "#fffdf8";
const ruqaa = { fontFamily: "'Aref Ruqaa', Amiri, serif" };
const naskh = { fontFamily: "Amiri, 'Traditional Arabic', serif" };
const latin = { fontFamily: "'EB Garamond', Garamond, Georgia, serif" };

const TZ = "Asia/Dhaka";
const format = (locale, d) => (d ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(new Date(d)) : "");
const dateEn = (d) => format("en-GB", d);
const dateAr = (d) => (d ? `${format("ar-EG-u-nu-arab", d)}م` : "");
const hijriAr = (d) => format("ar-SA-u-ca-islamic-umalqura-nu-arab", d);
const HIJRI_MONTHS = ["Muharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Jumada al-Ula", "Jumada al-Akhirah", "Rajab", "Shaban", "Ramadan", "Shawwal", "Dhu al-Qadah", "Dhu al-Hijjah"];
const hijriEn = (d) => {
  if (!d) return "";
  const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric", timeZone: TZ }).formatToParts(new Date(d));
  const get = (t) => parseInt(parts.find((p) => p.type === t)?.value, 10);
  return `${get("day")} ${HIJRI_MONTHS[get("month") - 1]} ${get("year")} AH`;
};
// The exam result's own divisions (server/utils/grading.js).
const DIVISION_AR = { Outstanding: "ممتاز مرتفع", Excellent: "ممتاز", "Very Good": "جيد جدًّا", Good: "جيد", Average: "متوسط", Pass: "مقبول" };

// Long names get smaller type so they stay on one line.
const fit = (text, size, room) => (String(text).length > room ? Math.max(size * 0.4, (size * room) / String(text).length) : size);

// A round arch of alternating red and white stones, as in the mosque's halls.
function Arch({ cx, cy, inner, outer, stones }) {
  const at = (r, a) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy - r * Math.sin(a)).toFixed(2)}`;
  return (
    <g>
      {Array.from({ length: stones }, (_, i) => {
        const a = (Math.PI * i) / stones;
        const b = (Math.PI * (i + 1)) / stones;
        return <path key={i} d={`M${at(inner, a)} L${at(outer, a)} A${outer} ${outer} 0 0 0 ${at(outer, b)} L${at(inner, b)} A${inner} ${inner} 0 0 1 ${at(inner, a)}Z`} fill={i % 2 ? PAPER : RED} />;
      })}
      {[inner, outer].map((r) => <path key={r} d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke={GOLD} strokeWidth="0.8" />)}
    </g>
  );
}

// A slim column with a small gold capital and base.
const Column = ({ x, top, bottom, w = 5 }) => (
  <g>
    <rect x={x - w / 2} y={top + 5} width={w} height={bottom - top - 9} fill={PAPER} stroke={GOLD} strokeWidth="0.7" />
    <path d={`M${x - w} ${top} H${x + w} L${x + w / 2} ${top + 5} H${x - w / 2}Z`} fill={GOLD} />
    <rect x={x - w} y={bottom - 4} width={w * 2} height="4" fill={GOLD} />
  </g>
);

// The arcade across the top: a tall arch for the logo between rows of small ones.
function Arcade() {
  const base = 148;
  const small = { inner: 17, outer: 24.5, step: 49 };
  const first = W / 2 + 108;
  const count = 7;
  const xs = Array.from({ length: count }, (_, i) => first + i * small.step);
  return (
    <g>
      {[1, -1].map((side) => {
        const X = (x) => (side === 1 ? x : W - x);
        return (
          <g key={side}>
            {xs.map((x) => <Arch key={x} cx={X(x)} cy={98} inner={small.inner} outer={small.outer} stones={11} />)}
            {[...xs.map((x) => x - small.step / 2), xs[count - 1] + small.step / 2].map((x) => <Column key={x} x={X(x)} top={98} bottom={base} />)}
          </g>
        );
      })}
      <Arch cx={W / 2} cy={118} inner={60} outer={76} stones={19} />
      {[-68, 68].map((d) => <Column key={d} x={W / 2 + d} top={118} bottom={base} w={9} />)}
      <line x1={W / 2 - 108 - small.step * 6.5 - 8} x2={W / 2 + 108 + small.step * 6.5 + 8} y1={base} y2={base} stroke={GOLD} strokeWidth="1" />
    </g>
  );
}

// A minaret in line work. h = its full height above the ground line.
const Minaret = ({ x, y, h }) => {
  const s = h / 200;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-13 0 V-72 H13 V0 M-10 -78 V-122 H10 V-78 M-7 -128 V-158 H7 V-128" />
      <path d="M-18 -72 H18 L14 -78 H-14Z M-14 -122 H14 L11 -128 H-11Z M-10 -158 H10 L7 -163 H-7Z" />
      <path d="M-6 -163 C-9 -172 -3 -178 0 -184 C3 -178 9 -172 6 -163 M0 -184 V-192" />
      <path d="M3 -199 A4 4 0 1 0 3 -192 A3.2 3.2 0 1 1 3 -199" />
      <path d="M-5 -14 V-44 A5 5 0 0 1 5 -44 V-14Z M-4 -88 V-106 A4 4 0 0 1 4 -106 V-88Z" />
    </g>
  );
};

// The mosque's skyline as a pale engraving behind the text.
function Skyline() {
  const y = 618;
  return (
    <g fill="none" stroke={GOLD} strokeWidth="1.3" strokeLinejoin="round" opacity="0.15">
      {[[104, 300], [392, 215], [W - 392, 215], [W - 104, 300]].map(([x, h]) => <Minaret key={x} x={x} y={y} h={h} />)}
      {/* dome on its drum */}
      <g transform={`translate(${W / 2} ${y}) scale(0.88)`}>
        <path d="M-92 -92 C-112 -150 -66 -206 0 -232 C66 -206 112 -150 92 -92Z" />
        {[-58, -30, 0, 30, 58].map((d) => <path key={d} d={`M${d * 1.35} -92 C${d * 1.75} -150 ${d} -200 0 -232`} />)}
        <path d="M-98 -92 H98 V-84 H-98Z M-90 -84 V-52 H90 V-84 M-104 -52 H104 V-44 H-104Z M0 -232 V-256" />
        <path d="M6 -272 A8.5 8.5 0 1 0 6 -257 A7 7 0 1 1 6 -272" />
        {[-72, -48, -24, 0, 24, 48, 72].map((d) => <path key={d} d={`M${d - 6} -56 V-70 A6 6 0 0 1 ${d + 6} -70 V-56`} />)}
      </g>
      {/* wall with its row of arches */}
      <path d={`M90 ${y - 44} H${W - 90} M90 ${y} H${W - 90}`} />
      {Array.from({ length: 31 }, (_, i) => 111 + i * 30).map((x) => <path key={x} d={`M${x - 9} ${y} V${y - 22} A9 9 0 0 1 ${x + 9} ${y - 22} V${y}`} />)}
    </g>
  );
}

// A red band between fine gold lines, with an eight-pointed star at each corner.
function Frame() {
  const m = 24;
  const box = (d, stroke, width) => <rect x={d} y={d} width={W - 2 * d} height={H - 2 * d} fill="none" stroke={stroke} strokeWidth={width} />;
  return (
    <g>
      {box(m - 6, GOLD, 0.8)}
      {box(m, RED, 4)}
      {box(m + 6, GOLD, 0.8)}
      {box(m + 11, RED, 0.6)}
      {[[m, m], [W - m, m], [m, H - m], [W - m, H - m]].map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`} stroke={GOLD} strokeWidth="1">
          <rect x="-9" y="-9" width="18" height="18" fill={PAPER} />
          <rect x="-9" y="-9" width="18" height="18" fill={PAPER} transform="rotate(45)" />
          <rect x="-4.5" y="-4.5" width="9" height="9" fill={RED} stroke="none" />
          <rect x="-4.5" y="-4.5" width="9" height="9" fill={RED} stroke="none" transform="rotate(45)" />
        </g>
      ))}
    </g>
  );
}

const SEAL = 112;
function Seal() {
  const ring = useId();
  return (
    <div className="relative mx-auto" style={{ width: SEAL, height: SEAL }}>
      <svg viewBox="-64 -64 128 128" width={SEAL} height={SEAL} className="absolute inset-0">
        <defs><path id={ring} d="M0 -45 A45 45 0 1 1 -0.01 -45" /></defs>
        <circle r="62" fill={PAPER} stroke={RED} strokeWidth="1.4" />
        <circle r="58" fill="none" stroke={RED} strokeWidth="0.6" />
        <circle r="37" fill="none" stroke={RED} strokeWidth="0.8" />
        <text fill={RED} style={{ ...latin, fontSize: 9.4, fontWeight: 600 }}>
          <textPath href={`#${ring}`} textLength="278" lengthAdjust="spacing">AL BAYAN INSTITUTE · SYLHET · BANGLADESH ·</textPath>
        </text>
      </svg>
      <img src={LOGO} alt="" className="absolute object-contain" style={{ width: SEAL * 0.36, height: SEAL * 0.36, left: SEAL * 0.32, top: SEAL * 0.32 }} />
    </div>
  );
}

const Line = ({ children, style }) => <p style={{ fontSize: 17.5, lineHeight: "26px", color: INK, ...style }}>{children}</p>;
const Strong = ({ children }) => <bdi style={{ color: DEEP, fontWeight: 700 }}>{children}</bdi>;
const Name = ({ children, style }) => (
  <div style={{ height: 62, display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", color: RED, fontWeight: 700, borderBottom: `1px solid ${HAIR}`, margin: "2px 26px 10px", ...style }}>{children}</div>
);
const Facts = ({ items, style }) => (
  <div className="flex justify-center" style={{ position: "absolute", top: 282, left: 0, right: 0, ...style }}>
    {items.map(([label, value, sub], i) => (
      <div key={label} style={{ padding: "0 16px", borderInlineStart: i ? `1px solid ${HAIR}` : "none" }}>
        <p style={{ fontSize: 13, color: SOFT, lineHeight: "18px" }}>{label}</p>
        <p style={{ fontSize: 15.5, fontWeight: 700, color: INK, lineHeight: "21px", whiteSpace: "nowrap", ...(/^[\x20-\x7e]+$/.test(value) ? latin : null) }}><bdi>{value}</bdi></p>
        {sub && <p style={{ fontSize: 13, color: SOFT, lineHeight: "18px", whiteSpace: "nowrap" }}><bdi>{sub}</bdi></p>}
      </div>
    ))}
  </div>
);

export default function BatchCertificate({ c }) {
  const female = c.gender === "Female";
  const divisionAr = DIVISION_AR[c.division];
  const courseAr = /^(ال)?(دورة|مقرر|برنامج)/.test(c.courseNameAr) ? c.courseNameAr : `دورة ${c.courseNameAr}`;
  const period = c.startDate && c.endDate;
  const column = { position: "absolute", top: 248, width: 478, textAlign: "center" };
  const foot = { position: "absolute", bottom: 48, width: 300, textAlign: "center" };

  return (
    <div className="relative overflow-hidden" style={{ width: W, height: H, background: PAPER, color: INK, printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
      <link rel="stylesheet" href={FONTS} precedence="default" crossOrigin="anonymous" />
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="absolute inset-0">
        <Skyline />
        <Frame />
        <Arcade />
      </svg>
      <img src={LOGO} alt="Al Bayan Institute" className="absolute object-contain" style={{ width: 70, height: 70, left: (W - 70) / 2, top: 72 }} />

      {/* institute and title */}
      <div className="absolute" dir="ltr" style={{ ...latin, left: 62, top: 158, width: 478, textAlign: "center" }}>
        <p style={{ fontSize: 21, fontWeight: 600, lineHeight: 1.3, letterSpacing: "0.04em" }}>Al Bayan Institute, Sylhet</p>
        <p style={{ fontSize: 38, fontWeight: 600, lineHeight: 1.45, color: RED }}>Certificate of Completion</p>
      </div>
      <div className="absolute" dir="rtl" lang="ar" style={{ right: 62, top: 158, width: 478, textAlign: "center" }}>
        <p style={{ ...naskh, fontSize: 21, fontWeight: 700, lineHeight: 1.3 }}>معهد البيان، سلهت</p>
        <p style={{ ...ruqaa, fontSize: 38, fontWeight: 700, lineHeight: 1.45, color: RED }}>شهادة إتمام دورة</p>
      </div>

      {/* line between the two languages */}
      <svg width="14" height="380" className="absolute" style={{ left: W / 2 - 7, top: 172 }}>
        <path d="M7 0 V178 M7 202 V380" stroke={GOLD} strokeWidth="0.8" opacity="0.7" />
        <rect x="3" y="186" width="8" height="8" fill={RED} transform="rotate(45 7 190)" />
      </svg>

      <div dir="ltr" lang="en" style={{ ...latin, ...column, left: 62 }}>
        <Line>Al Bayan Institute certifies that</Line>
        <Name style={{ fontSize: fit(c.studentName, 36, 22) }}>{c.studentName}</Name>
        <Line>
          has successfully completed the course<br />
          <Strong>{c.courseName}</Strong>{c.batchName && <>, <bdi style={{ whiteSpace: "nowrap" }}>{c.batchName}</bdi></>}{!c.division && "."}
        </Line>
        {c.division && <Line>and passed its examination with the grade <Strong>{c.division}</Strong>.</Line>}
        {period && <Line style={{ fontSize: 16, color: SOFT }}>Held from {dateEn(c.startDate)} to {dateEn(c.endDate)}</Line>}
        <Line style={{ fontSize: 16, color: SOFT }}>We ask Allah to grant {female ? "her" : "him"} beneficial knowledge and success.</Line>
        <Facts items={[["Student ID", c.studentCode], ["Certificate No.", c.certificateNo], ["Date of issue", dateEn(c.issueDate), hijriEn(c.issueDate)]]} />
      </div>

      <div dir="rtl" lang="ar" style={{ ...naskh, ...column, right: 62 }}>
        <Line>يشهد معهد البيان بأن {female ? "الطالبة" : "الطالب"}</Line>
        <Name style={{ fontSize: fit(c.studentNameAr, 34, 30) }}>{c.studentNameAr}</Name>
        <Line>
          قد {female ? "أتمّت" : "أتمّ"} بنجاح<br />
          <Strong>{courseAr}</Strong>{c.batchNameAr && <>، <bdi style={{ whiteSpace: "nowrap" }}>{c.batchNameAr}</bdi></>}{!divisionAr && "."}
        </Line>
        {divisionAr && <Line>{female ? "واجتازت" : "واجتاز"} اختبارها بتقدير <Strong>{divisionAr}</Strong>.</Line>}
        {period && <Line style={{ fontSize: 16, color: SOFT }}>وذلك في الفترة من {dateAr(c.startDate)} إلى {dateAr(c.endDate)}</Line>}
        <Line style={{ fontSize: 16, color: SOFT }}>سائلين الله تعالى {female ? "لها" : "له"} العلم النافع والتوفيق والسداد.</Line>
        <Facts items={[["الرقم الأكاديمي", c.studentCode], ["رقم الشهادة", c.certificateNo], ["تاريخ الإصدار", hijriAr(c.issueDate), dateAr(c.issueDate)]]} />
      </div>

      {/* seal, QR code and signature */}
      <div style={{ ...foot, left: 150 }}><Seal /></div>
      <div style={{ ...foot, left: (W - 300) / 2 }}>
        <div className="mx-auto" style={{ width: 114, padding: 6, background: "#fff", border: `1px solid ${GOLD}` }}>
          <QRCodeSVG value={certificateUrl(c.token)} size={100} fgColor="#1d1a18" level="M" style={{ display: "block" }} />
        </div>
        <p style={{ fontSize: 12.5, lineHeight: 1.4, color: SOFT, marginTop: 4 }}><span style={latin}>Scan to view this certificate</span> · <span style={naskh}>امسح الرمز لعرض الشهادة</span></p>
      </div>
      <div style={{ ...foot, right: 150 }}>
        <img src={signaturePrincipal} alt="" className="mx-auto object-contain" style={{ height: 44 }} />
        <div style={{ height: 1, background: SOFT, opacity: 0.6, margin: "2px 30px 4px" }} />
        <p dir="rtl" style={{ ...naskh, fontSize: 15, fontWeight: 700, lineHeight: 1.4 }}>الشيخ سعيد بن نور الزمان المدني</p>
        <p style={{ ...latin, fontSize: 14, fontWeight: 600, lineHeight: 1.3 }}>Shaykh Sayeed bin Nuruzzaman Madani</p>
        <p style={{ fontSize: 13, color: SOFT, lineHeight: 1.4 }}><span style={latin}>Director</span> · <span style={naskh}>مدير المعهد</span></p>
      </div>
    </div>
  );
}
