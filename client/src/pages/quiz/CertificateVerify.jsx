import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ShieldCheck, ShieldX } from "lucide-react";
import api from "../../services/api";
import SEO from "../../components/SEO";
import Bi from "../../components/Bi";
import { Spinner } from "../../components/ui";
import QuizShell from "./QuizShell";

const fmt = (d) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" }) : "");

// /certificate/verify/:no: anyone can check a certificate (the QR code opens this).
export default function CertificateVerify() {
  const { no } = useParams();
  const [state, setState] = useState({ loading: true, c: null });
  useEffect(() => {
    api.get(`/public/certificates/${encodeURIComponent(no)}`)
      .then((r) => setState({ loading: false, c: r.data.certificate }))
      .catch(() => setState({ loading: false, c: null }));
  }, [no]);

  return (
    <QuizShell>
      <SEO title="Verify certificate" noindex />
      <div className="mt-10 max-w-lg mx-auto">
        {state.loading ? <Spinner /> : state.c ? (
          <div className="bg-white rounded-3xl border border-emerald-200 shadow-sm p-8 text-center">
            <ShieldCheck className="w-14 h-14 mx-auto text-emerald-600" />
            <h1 className="mt-3 text-xl font-bold text-emerald-700"><Bi en="This certificate is genuine" bn="এই সনদপত্রটি সঠিক" /></h1>
            <dl className="mt-6 text-left text-sm divide-y divide-gray-100">
              {[
                ["Name / নাম", [state.c.studentName, state.c.studentNameBn].filter(Boolean).join(" · ")],
                ["Student ID / স্টুডেন্ট আইডি", state.c.studentCode],
                ["Quiz / কুইজ", [state.c.quizTitle, state.c.quizTitleBn].filter(Boolean).join(" · ")],
                ["Score / নম্বর", `${state.c.score} / ${state.c.totalMarks}`],
                ["Date / তারিখ", fmt(state.c.submittedAt)],
                ["Certificate No / সনদ নং", state.c.certificateNo],
              ].map(([k, v]) => (
                <div key={k} className="py-2.5 flex justify-between gap-4"><dt className="text-gray-500">{k}</dt><dd className="font-semibold text-gray-900 text-right">{v}</dd></div>
              ))}
            </dl>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-red-200 shadow-sm p-8 text-center">
            <ShieldX className="w-14 h-14 mx-auto text-red-500" />
            <h1 className="mt-3 text-xl font-bold text-red-600"><Bi en="Certificate not found" bn="সনদপত্র পাওয়া যায়নি" /></h1>
            <p className="mt-2 text-sm text-gray-500">No certificate has the number {no}. / এই নম্বরের কোনো সনদ নেই।</p>
          </div>
        )}
      </div>
    </QuizShell>
  );
}
