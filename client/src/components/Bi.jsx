// A label in English with its Bangla beside it.
export default function Bi({ en, bn, className = "" }) {
  return (
    <span className={className}>
      {en} <span className="font-normal opacity-70">/ {bn}</span>
    </span>
  );
}
