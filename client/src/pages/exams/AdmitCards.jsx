import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { IdCard, Printer, AlertTriangle, CheckCircle2 } from "lucide-react";
import AdmitCardPreview from "../../components/exam/AdmitCardPreview";
import { PageHeader, Card, Button, Select, Spinner, ErrorBox, Empty, Tabs, Table, useFetch } from "../../components/ui";

export default function AdmitCards() {
  const [params, setParams] = useSearchParams();
  const exam = params.get("exam") || "";
  const batch = params.get("batch") || "";
  const [tab, setTab] = useState("eligible");
  const [printing, setPrinting] = useState(null);
  const exams = useFetch("/exams?active=1", { initial: [] });
  const examObj = (exams.data || []).find((x) => x._id === exam);
  const batches = useFetch(examObj ? `/batches?all=1&course=${examObj.course?._id}` : null, { initial: [] });
  const data = useFetch(exam ? `/payments/admit-card/eligible?examId=${exam}${batch ? `&batch=${batch}` : ""}` : null);
  const setP = (k, v) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); if (k === "exam") p.delete("batch"); setParams(p); };
  const eligible = data.data?.students || [];
  const blocked = data.data?.blocked || [];

  const printCards = (list) => { setPrinting(list); setTimeout(() => { window.print(); }, 300); };

  if (printing) {
    return (
      <div>
        <style>{`@media print { @page { size: A4; margin: 0; } .admit-card-sheet { break-after: page; } }`}</style>
        <div className="flex gap-2 mb-4 print:hidden"><Button variant="secondary" onClick={() => setPrinting(null)}>Back</Button><Button icon={Printer} onClick={() => window.print()}>Print {printing.length} card(s)</Button></div>
        {printing.map((s) => <AdmitCardPreview key={s._id} student={s} exam={data.data.exam} bulk />)}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <PageHeader icon={IdCard} title="Admit Cards" subtitle="Students whose required fees are paid get an admit card." actions={eligible.length > 0 && <Button icon={Printer} onClick={() => printCards(eligible)}>Print all eligible ({eligible.length})</Button>} />
      <Card className="mb-5">
        <div className="grid sm:grid-cols-2 gap-3">
          <Select value={exam} onChange={(e) => setP("exam", e.target.value)} placeholder="Choose exam" options={(exams.data || []).map((x) => ({ value: x._id, label: `${x.course?.name} — ${x.examName}` }))} />
          <Select value={batch} onChange={(e) => setP("batch", e.target.value)} placeholder="All batches" options={(batches.data || []).map((b) => ({ value: b._id, label: `${b.name} (${b.code})` }))} />
        </div>
      </Card>
      {!exam ? null : data.loading ? <Spinner /> : data.error ? <ErrorBox error={data.error} /> : (
        <>
          <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={[{ value: "eligible", label: "Eligible", count: eligible.length }, { value: "blocked", label: "Fees due", count: blocked.length }]} /></div>
          <Card padded={false}>
            {tab === "eligible" ? (
              <Table rows={eligible} empty={<Empty icon={CheckCircle2} title="No eligible students yet" />}
                columns={[
                  { key: "roll", label: "Roll" },
                  { key: "name", label: "Student", render: (s) => <span><b>{s.name}</b> <span className="text-xs text-gray-400 font-mono">{s.studentId}</span></span> },
                  { key: "batchName", label: "Batch" },
                  { key: "a", label: "", className: "text-right", render: (s) => <Button size="sm" variant="ghost" icon={Printer} onClick={() => printCards([s])}>Print</Button> },
                ]} />
            ) : (
              <Table rows={blocked} empty={<Empty title="Nobody is blocked" />}
                columns={[
                  { key: "roll", label: "Roll" },
                  { key: "name", label: "Student", render: (s) => <span><b>{s.name}</b> <span className="text-xs text-gray-400 font-mono">{s.studentId}</span></span> },
                  { key: "batchName", label: "Batch" },
                  { key: "reasons", label: "Why", render: (s) => <ul className="text-xs text-red-700">{s.reasons.map((r) => <li key={r} className="flex gap-1"><AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />{r}</li>)}</ul> },
                  { key: "a", label: "", className: "text-right", render: (s) => <a href={`/finance/collect?student=${s._id}`}><Button size="sm" variant="soft">Collect</Button></a> },
                ]} />
            )}
          </Card>
        </>
      )}
    </div>
  );
}
