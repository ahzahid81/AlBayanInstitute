import { NotebookPen } from "lucide-react";
import { Card, Badge, Empty, fmtDate } from "../../components/ui";

// Student portal Homework tab: the homework part of the Class Log for the
// student's batches. Takes the diary data the portal already loads.
export default function StudentHomework({ reports }) {
  const rows = (reports || []).flatMap((r) => r.entries.filter((e) => e.homeWork?.trim()).map((e) => ({ ...e, report: r })));
  if (!rows.length) return <Card><Empty icon={NotebookPen} title="No homework yet" text="Homework your teachers give will appear here." /></Card>;
  const latest = rows[0].report.date;
  return (
    <div className="space-y-3">
      {rows.map((e) => {
        const isNew = e.report.date === latest;
        return (
          <div key={e._id} className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all">
            <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-indigo-500 to-emerald-500" />
            <div className="pl-5 pr-4 py-4 flex gap-4">
              <div className="w-14 flex-shrink-0 flex flex-col items-center justify-center rounded-xl bg-gradient-to-br from-indigo-50 to-emerald-50 text-indigo-700 py-2">
                <span className="text-xl font-bold leading-none">{e.report.date?.slice(8, 10)}</span>
                <span className="text-[10px] font-semibold uppercase tracking-wide mt-1">{new Date(e.report.date).toLocaleString("en", { month: "short" })}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge color="indigo">{e.subject}</Badge>
                  {isNew && <Badge color="green">Latest</Badge>}
                  <span className="text-xs text-gray-500">{e.report.course?.name} · {e.report.batch?.name}</span>
                </div>
                <p className="mt-2 text-[15px] leading-relaxed text-gray-800 whitespace-pre-line">{e.homeWork}</p>
                <p className="mt-2 text-xs text-gray-400">{fmtDate(e.report.date)}{e.teacherId?.name ? ` · ${e.teacherId.name}` : ""}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
