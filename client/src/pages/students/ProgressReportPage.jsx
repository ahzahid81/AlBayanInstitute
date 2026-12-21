import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import ProgressReport from "../../components/ProgressReport";
import { Button, Spinner, ErrorBox, useFetch } from "../../components/ui";

// Office view of one student's progress report.
export default function ProgressReportPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(`/progress-report/student/${id}`);
  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-3 print:hidden"><Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(`/students/${id}`)}>Back to student</Button></div>
      {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : data && <ProgressReport data={data} />}
    </div>
  );
}
