import { forwardRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import signaturePrincipal from "../assets/signature-principal.png";

const logo = "/AlBayanLogo.png";
export const CERT_W = 1123;
export const CERT_H = 794;

// A formal certificate in Al Bayan's red: fine rules, restrained ornament,
// classic type and plenty of space.
const RED = "#a51d2a";
const GOLD = "#b38b3f";
const INK = "#1e1e22";
const MUTED = "#6b6b72";
const HAIR = "#d9c9b0";
const ruqaa = { fontFamily: "'Aref Ruqaa', Amiri, serif" };
const naskh = { fontFamily: "Amiri, 'Traditional Arabic', serif" };
const sans = { fontFamily: "Inter, 'Hind Siliguri', sans-serif" };
const bangla = { fontFamily: "'Hind Siliguri', Inter, sans-serif" };

const TZ = "Asia/Dhaka";
const hijri = (d) => { try { return new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura-nu-arab", { day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(new Date(d)); } catch { return ""; } };
const gregorian = (d) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(new Date(d));
const arNum = (n) => Number(n).toLocaleString("ar-EG", { useGrouping: false });
const duration = (a, b) => {
  if (!a || !b) return "—";
  const s = Math.max(0, Math.round((new Date(b) - new Date(a)) / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

// Small geometric mark for the corners: a fine eight-pointed star.
const CornerMark = ({ style }) => (
  <svg viewBox="-12 -12 24 24" width="22" height="22" className="absolute" style={style}>
    <g fill="none" stroke={GOLD} strokeWidth="0.9">
      <rect x="-6.5" y="-6.5" width="13" height="13" />
      <rect x="-6.5" y="-6.5" width="13" height="13" transform="rotate(45)" />
    </g>
    <circle r="1.6" fill={RED} />
  </svg>
);

// Hairline with a small diamond in the middle.
const Rule = ({ width = 360, style }) => (
  <svg width={width} height="10" viewBox={`0 0 ${width} 10`} style={style}>
    <line x1="0" y1="5" x2={width / 2 - 12} y2="5" stroke={HAIR} strokeWidth="1" />
    <line x1={width / 2 + 12} y1="5" x2={width} y2="5" stroke={HAIR} strokeWidth="1" />
    <rect x={width / 2 - 3.5} y="1.5" width="7" height="7" fill="none" stroke={GOLD} strokeWidth="1" transform={`rotate(45 ${width / 2} 5)`} />
  </svg>
);

// Official seal: fine rings, the institute's name around the edge, logo inside.
const Seal = () => (
  <div className="relative" style={{ width: 128, height: 128 }}>
    <svg viewBox="-64 -64 128 128" width="128" height="128" className="absolute inset-0">
      <defs><path id="seal-ring" d="M0 -45 A45 45 0 1 1 -0.01 -45" /></defs>
      <circle r="62" fill="none" stroke={RED} strokeWidth="1.4" />
      <circle r="58" fill="none" stroke={RED} strokeWidth="0.6" />
      {Array.from({ length: 72 }, (_, i) => <line key={i} y1="-58" y2="-55" stroke={RED} strokeWidth="0.6" transform={`rotate(${i * 5})`} />)}
      <circle r="36" fill="none" stroke={RED} strokeWidth="0.8" />
      <text fill={RED} style={{ ...sans, fontSize: 8.4, fontWeight: 600 }}>
        <textPath href="#seal-ring" startOffset="0" textLength="276" lengthAdjust="spacing">AL BAYAN INSTITUTE · SYLHET · ARABIC &amp; SHARIAH ·</textPath>
      </text>
    </svg>
    <img src={logo} alt="" className="absolute object-contain" style={{ width: 46, height: 46, left: 41, top: 41 }} />
  </div>
);

const Detail = ({ value, sub, label, labelEn, last }) => (
  <div className="text-center" style={{ padding: "0 26px", borderLeft: last ? "none" : `1px solid ${HAIR}` }}>
    <p style={{ ...naskh, color: RED, fontSize: 20, fontWeight: 700, lineHeight: 1.25, whiteSpace: "nowrap" }}>{value}</p>
    {sub && <p dir="ltr" style={{ ...sans, color: MUTED, fontSize: 11, lineHeight: 1.3 }}>{sub}</p>}
    <p dir="rtl" style={{ ...naskh, color: MUTED, fontSize: 13, lineHeight: 1.3, marginTop: 2 }}>{label}</p>
    <p style={{ ...sans, color: "#9a9aa2", fontSize: 9, letterSpacing: "0.16em", textTransform: "uppercase" }}>{labelEn}</p>
  </div>
);

// The quiz certificate, drawn at A4 landscape size (1123 x 794 px).
const Certificate = forwardRef(function Certificate({ c }, ref) {
  const verifyUrl = `${window.location.origin}/certificate/verify/${c.certificateNo}`;
  const courseLabel = c.courseName || c.quizTitle;

  return (
    <div ref={ref} style={{ width: CERT_W, height: CERT_H, background: "#fffdf8", color: INK }} className="relative overflow-hidden select-none">
      {/* paper and watermark */}
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at center, #fffefb 45%, #fbf6ec 100%)" }} />
      <img src={logo} alt="" className="absolute object-contain" style={{ width: 300, height: 300, left: (CERT_W - 300) / 2, top: 250, opacity: 0.022 }} />

      {/* fine frame: red, gold, red */}
      <div className="absolute" style={{ inset: 18, border: `1.6px solid ${RED}` }} />
      <div className="absolute" style={{ inset: 24, border: `0.8px solid ${GOLD}` }} />
      <div className="absolute" style={{ inset: 28, border: `0.6px solid ${RED}`, opacity: 0.6 }} />
      {[{ left: 15, top: 15 }, { right: 15, top: 15 }, { left: 15, bottom: 15 }, { right: 15, bottom: 15 }].map((p, i) => <CornerMark key={i} style={p} />)}

      <div className="relative h-full flex flex-col items-center text-center" style={{ padding: "52px 120px 0" }}>
        <img src={logo} alt="Al Bayan Institute" className="object-contain" style={{ width: 58, height: 58 }} />
        <p dir="rtl" style={{ ...naskh, fontSize: 19, fontWeight: 700, color: INK, lineHeight: 1.4, marginTop: 4 }}>معهد البيان – سلهت</p>
        <p style={{ ...sans, fontSize: 10, letterSpacing: "0.42em", color: MUTED }}>AL BAYAN INSTITUTE · SYLHET</p>

        <p dir="rtl" style={{ ...ruqaa, fontSize: 58, fontWeight: 700, color: RED, lineHeight: 1.2, marginTop: 10 }}>شهادة إنجاز</p>
        <p dir="rtl" style={{ ...naskh, fontSize: 17, color: MUTED, lineHeight: 1.3, marginTop: 8 }}>في المسابقة العلمية</p>
        <p style={{ ...sans, fontSize: 10.5, letterSpacing: "0.34em", color: GOLD, marginTop: 4 }}>CERTIFICATE OF ACHIEVEMENT <span style={{ ...bangla, letterSpacing: "0.04em" }}>· কৃতিত্বের সনদপত্র</span></p>

        <Rule width={300} style={{ marginTop: 14 }} />

        <p dir="rtl" style={{ ...naskh, fontSize: 17, color: "#4a4a52", lineHeight: 1.5, marginTop: 10 }}>تُمنح هذه الشهادة من معهد البيان إلى</p>
        <p style={{ ...naskh, fontSize: 46, fontWeight: 700, color: INK, lineHeight: 1.2, marginTop: 2 }}>{c.studentName}</p>
        {c.studentNameBn && <p style={{ ...bangla, fontSize: 17, fontWeight: 500, color: "#45454d", lineHeight: 1.4 }}>{c.studentNameBn}</p>}
        <div style={{ width: 420, height: 1, marginTop: 8, background: `linear-gradient(to right, transparent, ${HAIR} 20%, ${HAIR} 80%, transparent)` }} />

        <p dir="rtl" style={{ ...naskh, fontSize: 17, color: INK, lineHeight: 1.6, marginTop: 10 }}>
          تقديرًا لاجتياز المسابقة العلمية بنجاح وتفوّق في مقرر <bdi style={{ color: RED, fontWeight: 700 }}>{courseLabel}</bdi>، مع خالص الدعاء بالتوفيق والسداد.
        </p>
        <p style={{ ...bangla, fontSize: 12, color: MUTED, lineHeight: 1.5 }}>
          For successfully passing the {c.quizTitle} · {c.quizTitleBn || c.quizTitle}-এ সফলভাবে উত্তীর্ণ হওয়ায়{c.studentCode ? ` · Student ID ${c.studentCode}` : ""}
        </p>

        <div dir="rtl" className="flex items-start justify-center" style={{ marginTop: 22 }}>
          <Detail value={`${arNum(c.score)} / ${arNum(c.totalMarks)}`} label="الإجابات الصحيحة" labelEn="Score" />
          <Detail value={duration(c.startedAt, c.submittedAt)} label="مدة الإنجاز (دقيقة)" labelEn="Time taken" />
          <Detail value={courseLabel} label="المقرر" labelEn="Course" />
          <Detail value={hijri(c.submittedAt)} sub={gregorian(c.submittedAt)} label="تاريخ الإنجاز" labelEn="Date" last />
        </div>

        {/* seal, QR and signature */}
        <div className="absolute flex flex-col items-center" style={{ left: 100, bottom: 54, width: 160 }}>
          <Seal />
        </div>
        <div className="absolute flex flex-col items-center" style={{ left: (CERT_W - 140) / 2, bottom: 50, width: 140 }}>
          <div style={{ padding: 6, background: "#fff", border: `1px solid ${HAIR}` }}>
            <QRCodeSVG value={verifyUrl} size={78} fgColor="#2a1215" level="M" />
          </div>
          <p dir="rtl" style={{ ...naskh, fontSize: 12, color: MUTED, marginTop: 5, whiteSpace: "nowrap" }}>امسح الرمز للتحقق من الشهادة</p>
          <p style={{ ...sans, fontSize: 9.5, color: MUTED, letterSpacing: "0.18em" }}>NO. {c.certificateNo}</p>
        </div>
        <div className="absolute text-center" style={{ right: 96, bottom: 54, width: 260 }}>
          <p dir="rtl" style={{ ...naskh, fontSize: 17, color: RED, lineHeight: 1.4 }}>﴿ وَقُل رَّبِّ زِدْنِي عِلْمًا ﴾</p>
          <img src={signaturePrincipal} alt="" className="mx-auto object-contain" style={{ height: 42, marginTop: 6 }} />
          <div style={{ height: 1, background: "#8c8c94", margin: "2px 20px 0" }} />
          <p dir="rtl" style={{ ...naskh, fontSize: 15, fontWeight: 700, color: INK, marginTop: 4 }}>مدير المعهد</p>
          <p dir="rtl" style={{ ...naskh, fontSize: 13, color: MUTED }}>الشيخ سعيد بن نور الزمان المدني</p>
        </div>
      </div>
    </div>
  );
});

export default Certificate;
