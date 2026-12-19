import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Download, Printer, Loader2 } from "lucide-react";
import { toPng } from "html-to-image";
import studentApi from "../../services/studentApi";
import Certificate, { CERT_W, CERT_H } from "../../components/Certificate";
import SEO from "../../components/SEO";
import Bi from "../../components/Bi";
import { Spinner, ErrorBox, errMsg } from "../../components/ui";
import QuizShell from "./QuizShell";
import { studentSignedIn } from "../../lib/studentSession";
import SignInPrompt from "./SignInPrompt";

const BACK = { to: "/quiz", en: "All quizzes", bn: "সব কুইজ" };

// Shows the certificate scaled to the screen; the real node stays full size for download.
export function ScaledCertificate({ c, certRef }) {
  const box = useRef(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(1, (box.current?.clientWidth || CERT_W) / CERT_W));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return (
    <div ref={box} className="w-full cert-print-area">
      <div className="cert-print-size" style={{ height: CERT_H * scale }}>
        <div className="cert-print-scale shadow-2xl rounded-sm overflow-hidden" style={{ width: CERT_W, transform: `scale(${scale})`, transformOrigin: "top left" }}>
          <Certificate ref={certRef} c={c} />
        </div>
      </div>
    </div>
  );
}

// Printing: only the certificate, full size on one A4 landscape page.
const PRINT_CSS = `
@media print {
  @page { size: A4 landscape; margin: 0; }
  body * { visibility: hidden; }
  .cert-print-area, .cert-print-area * { visibility: visible; }
  .cert-print-area { position: fixed; left: 0; top: 0; width: ${CERT_W}px; }
  .cert-print-size { height: auto !important; }
  .cert-print-scale { transform: none !important; box-shadow: none !important; }
}`;

// /certificate/:id: the signed-in student's own certificate, to view, download or print.
export default function CertificatePage() {
  const { id } = useParams();
  const signedIn = studentSignedIn();
  const [state, setState] = useState({ loading: signedIn, data: null, error: "" });
  const [saving, setSaving] = useState(false);
  const certRef = useRef(null);

  useEffect(() => {
    if (!signedIn) return;
    studentApi.get(`/student-portal/certificates/${id}`)
      .then((r) => setState({ loading: false, data: r.data.certificate, error: "" }))
      .catch((e) => setState({ loading: false, data: null, error: errMsg(e) }));
  }, [id, signedIn]);

  const download = async () => {
    if (!certRef.current) return;
    setSaving(true);
    try {
      const url = await toPng(certRef.current, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement("a");
      a.href = url;
      a.download = `Certificate-${state.data.certificateNo}.png`;
      a.click();
    } catch {
      window.alert("Could not make the image. Use Print and choose Save as PDF.");
    } finally {
      setSaving(false);
    }
  };

  if (!signedIn) return <QuizShell back={BACK}><SEO title="Certificate" noindex /><div className="mt-10"><SignInPrompt next={`/certificate/${id}`} /></div></QuizShell>;

  return (
    <QuizShell back={BACK} wide>
      <SEO title="My certificate" noindex />
      <style>{PRINT_CSS}</style>
      {state.loading ? <Spinner /> : state.error ? <div className="mt-8"><ErrorBox error={state.error} /></div> : (
        <>
          <div className="mt-6 mb-5 flex flex-wrap items-end justify-between gap-3 print:hidden">
            <div>
              <h1 className="text-2xl font-bold text-gray-900"><Bi en="Your certificate" bn="আপনার সনদপত্র" /></h1>
              <p className="text-sm text-gray-500">{state.data.quizTitle} · {state.data.score} / {state.data.totalMarks}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={download} disabled={saving} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 disabled:opacity-60">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}<Bi en="Download" bn="ডাউনলোড" />
              </button>
              <button onClick={() => window.print()} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white ring-1 ring-gray-200 text-gray-800 text-sm font-bold hover:bg-gray-50">
                <Printer className="w-4 h-4" /><Bi en="Print / PDF" bn="প্রিন্ট / পিডিএফ" />
              </button>
            </div>
          </div>
          <ScaledCertificate c={state.data} certRef={certRef} />
        </>
      )}
    </QuizShell>
  );
}
