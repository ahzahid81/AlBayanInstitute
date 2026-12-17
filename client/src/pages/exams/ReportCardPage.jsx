import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";
import ReportCard from "../../components/exam/ReportCard";
import { Button, Spinner, ErrorBox, useFetch } from "../../components/ui";

export default function ReportCardPage() {
  const { examId, studentId } = useParams();
  const navigate = useNavigate();
  const { data, loading, error } = useFetch(`/exams/${examId}/results/student/${studentId}`);
  return (
    <div className="max-w-4xl mx-auto">
      <style>{`@media print { @page { size: A4; margin: 8mm; } }`}</style>
      <div className="flex justify-between mb-4 print:hidden">
        <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(-1)}>Back</Button>
        <Button icon={Printer} onClick={() => window.print()} disabled={!data}>Print</Button>
      </div>
      {loading ? <Spinner /> : error ? <ErrorBox error={error} /> : data && <ReportCard data={data} />}
    </div>
  );
}
