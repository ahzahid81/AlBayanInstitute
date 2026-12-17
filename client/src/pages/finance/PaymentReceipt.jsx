import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import api from "../../services/api";
import studentApi from "../../services/studentApi";
import { Button, Spinner, ErrorBox, fmtDate, errMsg } from "../../components/ui";
import { amountInWords } from "../../lib/numberWords";

const tk = (n) => `৳${Number(n || 0).toLocaleString("en-US")}`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function ReceiptCopy({ data, copy }) {
  const { payment: p, items, student, institute } = data;
  return (
    <div className="receipt-copy bg-white border border-gray-300 rounded-xl p-6 text-[13px] text-gray-800 relative overflow-hidden">
      {p.isVoided && <div className="absolute inset-0 flex items-center justify-center pointer-events-none"><span className="text-6xl font-black text-red-500/20 -rotate-12">CANCELLED</span></div>}
      <div className="flex items-start justify-between gap-4 border-b-2 border-indigo-700 pb-3">
        <div className="flex items-center gap-3">
          <img src="/AlBayanLogo.png" alt="" className="w-14 h-14 object-contain" />
          <div>
            <p className="text-xl font-extrabold text-indigo-800 leading-tight">{institute?.name || "Al Bayan Institute"}</p>
            {institute?.nameBn && <p className="text-sm font-semibold text-gray-700">{institute.nameBn}</p>}
            <p className="text-[11px] text-gray-500">{institute?.address}</p>
            <p className="text-[11px] text-gray-500">{[institute?.phone, institute?.website].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="inline-block px-3 py-1 rounded-md bg-indigo-700 text-white text-xs font-bold tracking-wider">MONEY RECEIPT</p>
          <p className="text-[11px] text-gray-500 mt-1">{copy}</p>
          <QRCodeSVG value={`${p.receiptNo}|${p.studentId}|${p.paidAmount}`} size={56} className="ml-auto mt-1" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-1 py-3">
        <p><span className="text-gray-500">Receipt no:</span> <b className="font-mono">{p.receiptNo}</b>{p.manualReceiptNo ? ` (${p.manualReceiptNo})` : ""}</p>
        <p className="text-right"><span className="text-gray-500">Date:</span> <b>{fmtDate(p.receiveDate)}</b></p>
        <p><span className="text-gray-500">Student:</span> <b>{student?.name || p.studentName}</b></p>
        <p className="text-right"><span className="text-gray-500">ID:</span> <b className="font-mono">{p.studentId}</b></p>
        {p.courseSummary && <p className="col-span-2"><span className="text-gray-500">Course:</span> {p.courseSummary}</p>}
      </div>
      <table className="w-full border border-gray-300">
        <thead className="bg-gray-100"><tr className="text-left"><th className="px-2 py-1.5 border-b border-gray-300">#</th><th className="px-2 py-1.5 border-b border-gray-300">Description</th><th className="px-2 py-1.5 border-b border-gray-300 text-right">Amount</th><th className="px-2 py-1.5 border-b border-gray-300 text-right">Discount</th><th className="px-2 py-1.5 border-b border-gray-300 text-right">Paid</th></tr></thead>
        <tbody>
          {items.map((it, i) => (
            <tr key={it._id} className="border-b border-gray-200">
              <td className="px-2 py-1.5">{i + 1}</td>
              <td className="px-2 py-1.5">{it.feeName}{it.applicableType === "Month" && it.month ? ` (${MONTHS[it.month - 1]} ${it.year})` : ""}<span className="text-gray-500 text-[11px]">{it.courseName ? ` — ${it.courseName}` : ""}</span></td>
              <td className="px-2 py-1.5 text-right">{tk(it.payableAmount)}</td>
              <td className="px-2 py-1.5 text-right">{it.discount ? tk(it.discount) : "—"}</td>
              <td className="px-2 py-1.5 text-right font-semibold">{tk(it.paidAmount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-gray-50 font-bold"><td colSpan={2} className="px-2 py-1.5 text-right">Total</td><td className="px-2 py-1.5 text-right">{tk(p.totalAmount)}</td><td className="px-2 py-1.5 text-right">{tk(p.totalDiscount)}</td><td className="px-2 py-1.5 text-right text-indigo-800">{tk(p.paidAmount)}</td></tr>
        </tfoot>
      </table>
      <div className="flex justify-between gap-4 mt-2 text-[12px]">
        <p><span className="text-gray-500">In words:</span> <i>{amountInWords(p.paidAmount)}</i></p>
        {p.dueAmount > 0 && <p className="text-red-600 font-semibold whitespace-nowrap">Still due: {tk(p.dueAmount)}</p>}
      </div>
      <p className="text-[12px] mt-1"><span className="text-gray-500">Paid by:</span> {p.paymentMethod}{p.transactionId ? ` · TrxID ${p.transactionId}` : ""}{p.senderNumber ? ` · ${p.senderNumber}` : ""}</p>
      {p.remarks && <p className="text-[12px]"><span className="text-gray-500">Note:</span> {p.remarks}</p>}
      <div className="flex justify-between items-end mt-10 text-[12px]">
        <div className="text-center"><div className="w-36 border-t border-gray-400 pt-1">Student / Guardian</div></div>
        <div className="text-center"><p className="text-[11px] text-gray-500 mb-1">{p.receivedBy?.name}</p><div className="w-36 border-t border-gray-400 pt-1">Received by</div></div>
      </div>
    </div>
  );
}

export default function PaymentReceipt() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const isStudent = !localStorage.getItem("teacher") && !!localStorage.getItem("studentToken");

  useEffect(() => {
    (isStudent ? studentApi : api).get(`/payments/receipt/${id}`)
      .then((r) => setData(r.data))
      .catch((e) => setError(errMsg(e)));
  }, [id, isStudent]);

  return (
    <div className="min-h-screen bg-gray-100 py-6 px-3 print:bg-white print:p-0">
      <style>{`@media print { @page { size: A4; margin: 10mm; } .receipt-copy { break-inside: avoid; border-radius: 0; } }`}</style>
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-between mb-4 print:hidden">
          <Button variant="secondary" icon={ArrowLeft} onClick={() => (window.history.length > 1 ? navigate(-1) : navigate(isStudent ? "/student-portal" : "/finance/payments"))}>Back</Button>
          <Button icon={Printer} onClick={() => window.print()} disabled={!data}>Print</Button>
        </div>
        {error ? <ErrorBox error={error} /> : !data ? <Spinner /> : (
          <div className="space-y-4 print:space-y-0">
            <ReceiptCopy data={data} copy="Student copy" />
            {!isStudent && <>
              <div className="border-t-2 border-dashed border-gray-400 my-4 print:my-3" />
              <ReceiptCopy data={data} copy="Office copy" />
            </>}
          </div>
        )}
      </div>
    </div>
  );
}
