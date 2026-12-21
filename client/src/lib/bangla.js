// Lesson quizzes are shown in Bangla only.

// Numbers in Bangla digits: 10 -> ১০.
export const bnNum = (n) => String(n).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);

// For text saved as "English / বাংলা", only the Bangla part; Arabic with an
// English reading in brackets keeps only the Arabic.
export const bn = (s) => {
  const text = String(s || "");
  const part = text.includes(" / ") ? text.split(" / ").pop() : text;
  return part.replace(/\s*\([^()]*[A-Za-z][^()]*\)\s*$/, "");
};
