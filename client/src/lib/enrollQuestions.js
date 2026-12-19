// Extra questions on the Enroll form, by course name (courses live in the database).
// Ilm: Quran tilawat + Arabic. Sarf / Nahu: Arabic only. Other courses: none.
const ILM = /\bilm\b|ইলম/i;
const SARF_NAHU = /sarf|sorf|saraf|nahu|nahw|সরফ|সারফ|নাহু|নাহব/i;

export const LEVELS = [
  { value: "Very good", bn: "খুব ভালো" },
  { value: "Good", bn: "ভালো" },
  { value: "Medium", bn: "মাঝারি" },
];

export function enrollQuestions(course) {
  const text = `${course?.name || ""} ${course?.nameBn || ""}`;
  if (ILM.test(text)) return { quran: true, arabic: true };
  if (SARF_NAHU.test(text)) return { quran: false, arabic: true };
  return { quran: false, arabic: false };
}
