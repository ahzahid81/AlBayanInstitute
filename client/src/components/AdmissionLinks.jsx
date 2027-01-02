import { ClipboardList, Copy, ExternalLink, Share2 } from "lucide-react";
import { SITE_URL } from "../seo/config";
import { Card, Button, ErrorBox, useFetch } from "./ui";

// Always the real website address, since these links are posted on Facebook.
const BASE = import.meta.env.PROD ? SITE_URL : window.location.origin;

// Office: the public admission form of each course, to share on the Facebook page.
export default function AdmissionLinks({ onToast }) {
  const { data, error, reload } = useFetch("/courses", { initial: [] });
  const courses = data || [];

  const copy = async (c, link) => {
    try {
      await navigator.clipboard.writeText(link);
      onToast({ message: `${c.name} admission link copied. Paste it in your Facebook post.`, type: "success" });
    } catch {
      window.prompt("Copy this link:", link);
    }
  };

  if (!error && courses.length === 0) return null;
  return (
    <Card className="mb-5">
      <div className="flex items-start gap-3">
        <ClipboardList className="w-5 h-5 text-indigo-600 shrink-0" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900">Admission form links</p>
          <p className="text-xs text-gray-500">Each course has its own admission form. Share its link on the Facebook page. Every form people send comes here as a new request.</p>
        </div>
      </div>
      <ErrorBox error={error} onRetry={reload} />
      <div className="mt-3 divide-y divide-gray-100">
        {courses.map((c) => {
          const link = `${BASE}/admission/${c._id}`;
          return (
            <div key={c._id} className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 py-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900">{c.name}</p>
                <p className="text-xs font-mono text-indigo-700 mt-0.5 break-all">{link}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon={Copy} onClick={() => copy(c, link)}>Copy link</Button>
                <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`} target="_blank" rel="noreferrer"><Button size="sm" variant="secondary" icon={Share2}>Share on Facebook</Button></a>
                <a href={link} target="_blank" rel="noreferrer"><Button size="sm" variant="ghost" icon={ExternalLink}>Open</Button></a>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
