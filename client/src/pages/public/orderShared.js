import { useEffect, useState } from "react";

// Shared by the public order page and the tracking page.
export const PHONE = "01733-235384";
export const PHONE_TEL = "+8801733235384";
export const heading = { fontFamily: "'Anek Bangla', 'Hind Siliguri', sans-serif" };

export const bnNum = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
export const toEnDigits = (s) => String(s).replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d));
// "+880 1712-345678", "৮৮০১৭১২..." and "1712345678" all become 01712345678.
export const cleanPhone = (s) =>
  toEnDigits(s).replace(/[^\d]/g, "").replace(/^(00)?88(?=01)/, "").replace(/^880(?=1)/, "0").replace(/^(?=1[3-9]\d{8}$)/, "0");
export const isMobile = (s) => /^01[3-9]\d{8}$/.test(s);

function initialLang() {
  const q = new URLSearchParams(window.location.search).get("lang");
  let saved = null;
  try {
    saved = localStorage.getItem("ab-lang");
  } catch {
    /* storage blocked */
  }
  return (q || saved) === "en" ? "en" : "bn";
}

// The chosen language, remembered for the next visit, and the Bangla fonts.
export function useOrderLang() {
  const [lang, setLang] = useState(initialLang);

  useEffect(() => {
    const id = "order-fonts";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Anek+Bangla:wght@500;600;700;800&family=Hind+Siliguri:wght@400;500;600;700&display=swap";
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    const prev = document.documentElement.lang;
    document.documentElement.lang = lang;
    return () => {
      document.documentElement.lang = prev;
    };
  }, [lang]);

  const switchLang = (l) => {
    setLang(l);
    try {
      localStorage.setItem("ab-lang", l);
    } catch {
      /* storage blocked */
    }
  };
  return [lang, switchLang];
}
