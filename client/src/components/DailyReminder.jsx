import { useEffect, useState } from "react";
import { BookOpen, Clock, ScrollText } from "lucide-react";
import { Rosette } from "./Motifs";

// Daily Quran verse and Hadith.
//
// Time is cut into 12-hour slots that start at 12 AM and 12 PM Bangladesh time.
// Every visitor sees the same verse and hadith during a slot. Each new slot moves
// one step forward through the Quran (verse 1 to 6236, in order) and through
// Sahih al-Bukhari (hadith 1 to 7563, in order), so a past one is never shown
// again: there is no archive and no "previous" button.

const SLOT_MS = 12 * 60 * 60 * 1000;
// First slot: 19 December 2026, 12:00 AM in Bangladesh (UTC+6, no daylight saving).
const EPOCH_MS = Date.UTC(2026, 11, 18, 18, 0, 0);

const TOTAL_AYAHS = 6236;
const TOTAL_BUKHARI = 7563;

const QURAN_API = "https://api.alquran.cloud/v1/ayah";
const HADITH_API = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions";

function currentSlot(now = Date.now()) {
  return Math.max(0, Math.floor((now - EPOCH_MS) / SLOT_MS));
}

function nextChangeAt(slot) {
  return EPOCH_MS + (slot + 1) * SLOT_MS;
}

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function loadAyah(slot) {
  const number = (slot % TOTAL_AYAHS) + 1;
  const data = await getJson(`${QURAN_API}/${number}/editions/quran-uthmani,en.sahih`);
  const [arabic, english] = data.data || [];
  if (!arabic?.text || !english?.text) throw new Error("Verse text missing");
  return {
    arabic: arabic.text,
    english: english.text,
    surahArabic: arabic.surah?.name,
    surahEnglish: arabic.surah?.englishName,
    surahNumber: arabic.surah?.number,
    ayah: arabic.numberInSurah,
  };
}

async function loadHadithFrom(book, title, number) {
  const [eng, ara] = await Promise.all([
    getJson(`${HADITH_API}/eng-${book}/${number}.min.json`),
    getJson(`${HADITH_API}/ara-${book}/${number}.min.json`).catch(() => null),
  ]);
  const text = eng.hadiths?.[0]?.text?.trim();
  if (!text) throw new Error("Hadith text missing");
  return {
    english: text,
    arabic: ara?.hadiths?.[0]?.text?.trim() || "",
    source: title,
    number,
  };
}

async function loadHadith(slot) {
  const number = (slot % TOTAL_BUKHARI) + 1;
  try {
    return await loadHadithFrom("bukhari", "Sahih al-Bukhari", number);
  } catch {
    // A few Bukhari numbers have no English text: use Sahih Muslim's hadith of the same number.
    return loadHadithFrom("muslim", "Sahih Muslim", number);
  }
}

// Remember this slot's text for the visit, so moving around the site does not refetch it.
function cached(key, loader) {
  try {
    const hit = sessionStorage.getItem(key);
    if (hit) return Promise.resolve(JSON.parse(hit));
  } catch {
    // storage unavailable: just fetch
  }
  return loader().then((value) => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore
    }
    return value;
  });
}

function useSlot() {
  const [slot, setSlot] = useState(() => currentSlot());
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = setInterval(() => {
      const t = Date.now();
      setNow(t);
      setSlot(currentSlot(t));
    }, 30 * 1000);
    return () => clearInterval(tick);
  }, []);
  return { slot, now };
}

function useItem(slot, kind, loader) {
  const [state, setState] = useState({ slot: null, data: null, error: false });
  useEffect(() => {
    let alive = true;
    cached(`daily:${kind}:${slot}`, () => loader(slot))
      .then((data) => alive && setState({ slot, data, error: false }))
      .catch(() => alive && setState({ slot, data: null, error: true }));
    return () => {
      alive = false;
    };
  }, [slot, kind, loader]);
  // Never show the previous slot's text while the new one loads.
  if (state.slot !== slot) return { loading: true };
  return { loading: false, data: state.data, error: state.error };
}

function formatLeft(ms) {
  const totalMin = Math.max(0, Math.ceil(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export default function DailyReminder() {
  const { slot, now } = useSlot();
  const ayah = useItem(slot, "ayah", loadAyah);
  const hadith = useItem(slot, "hadith", loadHadith);
  const left = formatLeft(nextChangeAt(slot) - now);

  return (
    <section id="daily" className="relative pt-28 sm:pt-32 pb-28 sm:pb-32 px-6 scroll-mt-20 overflow-hidden bg-gradient-to-br from-indigo-900 via-indigo-950 to-purple-950">
      <div className="pointer-events-none absolute -top-40 -right-32 w-[32rem] h-[32rem] rounded-full bg-indigo-600/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-48 -left-32 w-[34rem] h-[34rem] rounded-full bg-amber-500/15 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 geo-gold opacity-[0.07]" aria-hidden="true" />
      <div className="arch-edge text-gray-50" aria-hidden="true" />
      <div className="arch-edge arch-edge-bottom text-white" aria-hidden="true" />

      <div className="relative max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 ring-1 ring-amber-300/30 text-amber-300 text-xs font-bold uppercase tracking-[0.2em]">
            <BookOpen className="w-3.5 h-3.5" /> Daily Wisdom
          </span>
          <h2 className="mt-5 text-3xl sm:text-5xl font-extrabold text-white leading-tight">
            Today&rsquo;s{" "}
            <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-amber-500 bg-clip-text text-transparent">Quran and Hadith</span>
          </h2>
          <p className="mt-4 inline-flex items-center gap-2 text-indigo-100/70 text-sm">
            <Clock className="w-4 h-4 text-amber-300/80" />
            A new verse and hadith every 12 hours. Next in {left}.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 lg:gap-8">
          <Card
            icon={BookOpen}
            label="Verse of the Quran"
            item={ayah}
            render={(a) => (
              <>
                <p dir="rtl" lang="ar" className="font-arabic text-2xl sm:text-3xl leading-[2.1] text-white text-right">
                  {a.arabic}
                </p>
                <p className="mt-6 text-indigo-50/90 leading-relaxed">{a.english}</p>
                <Footer>
                  Surah {a.surahEnglish} ({a.surahNumber}:{a.ayah})
                  {a.surahArabic && (
                    <span dir="rtl" lang="ar" className="font-arabic text-base text-amber-200/80">
                      {a.surahArabic}
                    </span>
                  )}
                </Footer>
              </>
            )}
          />
          <Card
            icon={ScrollText}
            label="Hadith of the day"
            item={hadith}
            render={(h) => (
              <>
                {h.arabic && (
                  <p dir="rtl" lang="ar" className="font-arabic text-xl sm:text-2xl leading-[2.1] text-white text-right line-clamp-[8]">
                    {h.arabic}
                  </p>
                )}
                <p className={`${h.arabic ? "mt-6" : ""} text-indigo-50/90 leading-relaxed whitespace-pre-line`}>{h.english}</p>
                <Footer>
                  {h.source}, Hadith {h.number}
                </Footer>
              </>
            )}
          />
        </div>
      </div>
    </section>
  );
}

function Card({ icon: Icon, label, item, render }) {
  return (
    <article className="relative flex flex-col rounded-3xl bg-white/[0.06] ring-1 ring-white/10 backdrop-blur-sm p-7 sm:p-9 shadow-xl shadow-black/20">
      <span className="pointer-events-none absolute inset-2.5 rounded-[1.15rem] border border-amber-300/25" aria-hidden="true" />
      <Rosette className="pointer-events-none hidden sm:block absolute right-7 top-7 w-14 h-14 text-amber-300/50" strokeWidth={0.8} />
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
          <Icon className="w-5 h-5 text-indigo-950" />
        </div>
        <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-amber-200">{label}</h3>
      </div>
      <div className="flex-1 flex flex-col">
        {item.loading ? (
          <div className="flex flex-col gap-3" aria-label="Loading">
            <div className="h-6 w-full rounded bg-white/10 animate-pulse" />
            <div className="h-6 w-4/5 self-end rounded bg-white/10 animate-pulse" />
            <div className="h-4 w-full mt-4 rounded bg-white/10 animate-pulse" />
            <div className="h-4 w-2/3 rounded bg-white/10 animate-pulse" />
          </div>
        ) : item.error ? (
          <p className="text-indigo-100/70 text-sm">Could not load right now. Please check your connection and refresh the page.</p>
        ) : (
          render(item.data)
        )}
      </div>
    </article>
  );
}

function Footer({ children }) {
  return (
    <div className="mt-auto pt-6">
      <p className="pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-amber-300/90">
        {children}
      </p>
    </div>
  );
}
