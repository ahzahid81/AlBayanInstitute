import { useEffect, useRef, useState } from "react";
import { BookOpen, Plus, Pencil, Trash2, Save, Eye, EyeOff, ImagePlus } from "lucide-react";
import api from "../../services/api";
import Toast from "../../components/Toast";
import { PageHeader, Card, Button, Badge, Field, Input, Modal, Spinner, ErrorBox, Table, Empty, useFetch, money, errMsg, fileUrl } from "../../components/ui";

const EMPTY = { title: "", titleEn: "", shortBn: "", shortEn: "", full: "", d20: "", d30: "", active: true };

const Cover = ({ src }) => (src
  ? <img src={src} alt="" className="w-11 h-16 object-cover rounded-md shadow-sm bg-gray-100 flex-shrink-0" />
  : <span className="w-11 h-16 rounded-md bg-indigo-50 text-indigo-300 flex items-center justify-center flex-shrink-0"><BookOpen className="w-5 h-5" /></span>);

// Admin: the books, prices and delivery charges shown on the website.
export default function Books() {
  const { data, loading, error, reload } = useFetch("/book-catalog");
  const [edit, setEdit] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [fees, setFees] = useState([]);
  const [busy, setBusy] = useState("");
  const [toast, setToast] = useState(null);
  const fileRef = useRef(null);
  useEffect(() => { if (data) setFees(data.delivery); }, [data]);

  const run = async (name, fn) => {
    setBusy(name);
    try {
      const r = await fn();
      setToast({ message: r.data.message, type: "success" });
      reload();
      return true;
    } catch (e) {
      setToast({ message: errMsg(e), type: "error" });
      return false;
    } finally {
      setBusy("");
    }
  };

  const open = (b) => { setPhoto(null); setEdit(b ? { ...EMPTY, ...b } : { ...EMPTY }); };
  const set = (k) => (e) => setEdit((x) => ({ ...x, [k]: e.target.value }));
  // The website says "20% off" and "30% off", so fill those prices in.
  const setFull = (e) => {
    const full = e.target.value;
    const off = (p) => (full === "" ? "" : Math.round((Number(full) * (100 - p)) / 100));
    setEdit((x) => ({ ...x, full, d20: off(20), d30: off(30) }));
  };

  const save = async () => {
    const fd = new FormData();
    Object.keys(EMPTY).forEach((k) => fd.append(k, edit[k] ?? ""));
    if (photo) fd.append("cover", photo);
    const cfg = { headers: { "Content-Type": "multipart/form-data" } };
    if (await run("save", () => (edit._id ? api.put(`/book-catalog/books/${edit._id}`, fd, cfg) : api.post("/book-catalog/books", fd, cfg)))) setEdit(null);
  };
  const remove = (b) => {
    if (!window.confirm(`Delete "${b.title}"? It leaves the website. Orders already placed keep it.`)) return;
    run("delete", () => api.delete(`/book-catalog/books/${b._id}`));
  };
  const toggle = (b) => run("toggle", () => api.put(`/book-catalog/books/${b._id}`, { active: !b.active }));

  if (loading && !data) return <Spinner />;
  return (
    <div className="max-w-6xl mx-auto">
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeader icon={BookOpen} title="Books and Prices" subtitle="The books shown on the home page, the order page and in phone orders." actions={<Button icon={Plus} onClick={() => open(null)}>Add book</Button>} />
      <ErrorBox error={error} onRetry={reload} />
      <Card padded={false} className="mb-5">
        <Table rows={data?.books || []} empty={<Empty icon={BookOpen} title="No books yet" text="The website shows no books until you add one." />}
          columns={[
            { key: "title", label: "Book", render: (b) => <div className="flex items-center gap-3"><Cover src={fileUrl(b.cover)} /><div><p className="font-semibold text-gray-900">{b.title}</p><p className="text-xs text-gray-500">{b.titleEn}</p></div></div> },
            { key: "full", label: "Printed price", className: "text-right", render: (b) => money(b.full) },
            { key: "d20", label: "1-9 copies", className: "text-right", render: (b) => <b>{money(b.d20)}</b> },
            { key: "d30", label: "10+ copies", className: "text-right", render: (b) => <b className="text-emerald-700">{money(b.d30)}</b> },
            { key: "active", label: "Website", render: (b) => (b.active ? <Badge color="green">Shown</Badge> : <Badge>Hidden</Badge>) },
            { key: "a", label: "", className: "text-right", render: (b) => (
              <div className="flex justify-end gap-1">
                <Button size="sm" variant="ghost" icon={b.active ? EyeOff : Eye} title={b.active ? "Hide" : "Show"} disabled={!!busy} onClick={() => toggle(b)} />
                <Button size="sm" variant="ghost" icon={Pencil} title="Edit" onClick={() => open(b)} />
                <Button size="sm" variant="ghost" icon={Trash2} title="Delete" className="text-red-500" disabled={!!busy} onClick={() => remove(b)} />
              </div>
            ) },
          ]} />
      </Card>

      <Card title="Delivery charges">
        <div className="grid sm:grid-cols-3 gap-4">
          {fees.map((d, i) => (
            <Field key={d.value} label={`${d.value} (৳)`}><Input type="number" min="0" value={d.fee} onChange={(e) => setFees((l) => l.map((x, n) => (n === i ? { ...x, fee: e.target.value } : x)))} /></Field>
          ))}
        </div>
        <Button className="mt-4" icon={Save} loading={busy === "fees"} onClick={() => run("fees", () => api.put("/book-catalog/delivery", { delivery: fees }))}>Save charges</Button>
      </Card>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?._id ? "Edit book" : "Add book"}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button icon={Save} loading={busy === "save"} onClick={save}>Save</Button></>}>
        {edit && <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Name (Bangla)" required><Input value={edit.title} onChange={set("title")} /></Field>
            <Field label="Name (English)"><Input value={edit.titleEn} onChange={set("titleEn")} /></Field>
            <Field label="Short name (Bangla)" hint="For the price list"><Input value={edit.shortBn} onChange={set("shortBn")} /></Field>
            <Field label="Short name (English)"><Input value={edit.shortEn} onChange={set("shortEn")} /></Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Printed price (৳)" required><Input type="number" min="0" value={edit.full} onChange={setFull} /></Field>
            <Field label="1-9 copies (৳)" hint="20% off" required><Input type="number" min="0" value={edit.d20} onChange={set("d20")} /></Field>
            <Field label="10+ copies (৳)" hint="30% off" required><Input type="number" min="0" value={edit.d30} onChange={set("d30")} /></Field>
          </div>
          <div className="flex items-center gap-3">
            <Cover src={fileUrl(edit.cover)} />
            <div className="min-w-0">
              <Button size="sm" variant="secondary" icon={ImagePlus} onClick={() => fileRef.current?.click()}>{edit.cover ? "Change cover" : "Add cover"}</Button>
              <p className="text-xs text-gray-500 mt-1 truncate">{photo ? photo.name : "JPG, PNG or WEBP, up to 5 MB"}</p>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={edit.active} onChange={(e) => setEdit((x) => ({ ...x, active: e.target.checked }))} />Show on the website</label>
        </div>}
      </Modal>
    </div>
  );
}
