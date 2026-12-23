import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Download, Loader2, Printer, ShieldCheck, ShieldX } from "lucide-react";
import { toPng } from "html-to-image";
import { useReactToPrint } from "react-to-print";
import api from "../../services/api";
import SEO from "../../components/SEO";
import Bi from "../../components/Bi";
import CertificatePreview from "../../components/CertificatePreview";
import { Button, Spinner, errMsg } from "../../components/ui";
import { CERT_PRINT_CSS } from "../../lib/certificate";

// /certificate/:token opens from the QR code. The token is random, so one
// certificate's link says nothing about another's.
export default function CertificateView() {
  const { token } = useParams();
  const [state, setState] = useState({ loading: true, c: null, error: "" });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const sheet = useRef(null);
  const c = state.c;
  const print = useReactToPrint({ contentRef: sheet, documentTitle: c ? `Certificate ${c.certificateNo}` : "Certificate", pageStyle: CERT_PRINT_CSS });

  useEffect(() => {
    let on = true;
    api.get(`/public/certificates/${encodeURIComponent(token)}`)
      .then((r) => on && setState({ loading: false, c: r.data.certificate, error: "" }))
      .catch((e) => on && setState({ loading: false, c: null, error: e.response?.status === 404 ? "" : errMsg(e) }));
    return () => { on = false; };
  }, [token]);

  const download = async () => {
    setSaving(true);
    setSaveError("");
    try {
      const a = document.createElement("a");
      a.href = await toPng(sheet.current, { pixelRatio: 2 });
      a.download = `Certificate-${c.certificateNo}.png`;
      a.click();
    } catch {
      setSaveError("Could not make the picture. Use Print and choose Save as PDF. / ছবি তৈরি হয়নি। প্রিন্ট চেপে Save as PDF বেছে নিন।");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <SEO title="Certificate" noindex />
      <header className="bg-white border-b border-gray-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <Link to="/" className="inline-flex items-center gap-3">
            <img src="/AlBayanLogo.png" alt="" className="w-9 h-9 object-contain" />
            <span className="text-lg font-bold text-gray-900">Al Bayan Institute</span>
          </Link>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {state.loading ? <Spinner /> : c ? (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-9 h-9 text-emerald-600 flex-shrink-0" />
                <div>
                  <h1 className="text-lg font-bold text-gray-900"><Bi en="This certificate is genuine" bn="এই সনদপত্রটি সঠিক" /></h1>
                  <p className="text-sm text-gray-500">{c.studentName} · {c.certificateNo}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button icon={saving ? Loader2 : Download} onClick={download} disabled={saving}><Bi en="Download" bn="ডাউনলোড" /></Button>
                <Button variant="secondary" icon={Printer} onClick={() => print()}><Bi en="Print" bn="প্রিন্ট" /></Button>
              </div>
            </div>
            {saveError && <p className="mb-4 text-sm text-red-600">{saveError}</p>}
            <CertificatePreview c={c} sheetRef={sheet} />
          </>
        ) : (
          <div className="mt-10 max-w-lg mx-auto bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center">
            <ShieldX className="w-14 h-14 mx-auto text-red-500" />
            <h1 className="mt-3 text-xl font-bold text-gray-900"><Bi en="Certificate not found" bn="সনদপত্র পাওয়া যায়নি" /></h1>
            <p className="mt-2 text-sm text-gray-500">{state.error || "Scan the QR code on the certificate again. / সনদপত্রের কিউআর কোডটি আবার স্ক্যান করুন।"}</p>
          </div>
        )}
      </main>
    </div>
  );
}
