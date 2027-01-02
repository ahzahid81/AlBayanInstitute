// The ready-written WhatsApp message to the family of an absent student.
// WhatsApp only opens with the text in it; staff press send themselves.
const PHONE = "01733-235384";

// First usable number in what the office typed, as WhatsApp wants it (country code, digits only).
export const waNumber = (raw) => {
  const text = String(raw || "").replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[\s().-]/g, "");
  const bd = text.match(/(?:^|\D)(?:(?:00)?880)?0?(1[3-9]\d{8})(?!\d)/);
  if (bd) return `880${bd[1]}`;
  const abroad = text.match(/(?:\+|^00)([1-9]\d{7,14})(?!\d)/);
  return abroad && !abroad[1].startsWith("880") ? abroad[1] : "";
};

// Who to write to: the guardian, else the emergency contact, else the student.
export const absentContact = (contact) => {
  const options = [
    { to: "guardian", label: "Guardian", button: "Message guardian", raw: contact?.guardianMobile, name: contact?.guardianName },
    { to: "guardian", label: "Emergency contact", button: "Message emergency contact", raw: contact?.emergencyContact },
    { to: "student", label: "No guardian number, student's own", button: "Message student", raw: contact?.mobile },
  ];
  const found = options.map((o) => ({ ...o, number: waNumber(o.raw) })).find((o) => o.number);
  return found || null;
};

// date is "YYYY-MM-DD".
const dateBn = (date) => {
  const part = (opts) => new Intl.DateTimeFormat("bn-BD", { timeZone: "Asia/Dhaka", ...opts }).format(new Date(`${date}T12:00:00+06:00`));
  return `${part({ weekday: "long" })}, ${part({ day: "numeric" })} ${part({ month: "long" })} ${part({ year: "numeric" })}`;
};

export const absentLink = ({ contact, student, course, batch, date }) => {
  const name = `${student.nameBn || student.name} (${student.studentId})`;
  const className = [course, batch && `(${batch})`].filter(Boolean).join(" ");
  const body = contact.to === "student"
    ? `${name}, আপনি ${dateBn(date)} তারিখে ${className} ক্লাসে উপস্থিত ছিলেন না।`
    : `আপনাকে জানানো যাচ্ছে যে, আমাদের শিক্ষার্থী ${name} ${dateBn(date)} তারিখে ${className} ক্লাসে উপস্থিত ছিলেন না।`;
  const text = `আসসালামু আলাইকুম।\n\n${body}\n\nঅনুগ্রহ করে অনুপস্থিতির কারণ আমাদের জানাবেন।\n\nআল বায়ান ইনস্টিটিউট\n${PHONE}`;
  return `https://wa.me/${contact.number}?text=${encodeURIComponent(text)}`;
};
