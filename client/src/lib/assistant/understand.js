// Works out what a visitor is asking: the language, the words, and the topics.
// Everything here runs in the browser.
import { toEnDigits } from "../../pages/public/orderShared";
import { TOPICS as ISLAMIC } from "./sources";

// Lower case, one form for every Bangla letter, English digits, no punctuation.
export const normalize = (s) =>
  toEnDigits(String(s || "").normalize("NFC").toLowerCase())
    .replace(/[\u200b-\u200d]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();

// At most one letter added, dropped, changed or swapped.
const oneTypo = (a, b) => {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  const swap = a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  return swap || a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
};

// Bangla words take endings (কোর্স, কোর্সের, কোর্সগুলো), so a Bangla word matches by
// its start. English and Banglish words match whole, by a long start, or with one typo.
export const wordMatches = (token, word) => {
  if (token === word) return true;
  if (/[\u0080-\uffff]/.test(word)) return word.length >= 3 && token.startsWith(word);
  if (word.length >= 5 && token.startsWith(word)) return true;
  return word.length >= 5 && token.length >= 5 && token[0] === word[0] && oneTypo(token, word);
};

// [strong words, weak words]. A strong word alone is enough to choose the topic.
// A phrase of several words counts more than a single word.
const TOPICS = {
  track: ["track|tracking|ট্র্যাক|ট্রাক|where is my order|order status|my parcel|amar order|amar boi|আমার অর্ডার|আমার বই|অর্ডার কোথায়|পার্সেল|boi paini|বই পাইনি", "order number|অর্ডার নম্বর|অর্ডার নং"],
  refund: ["refund|cancel|রিফান্ড|বাতিল|ফেরত|batil|ferot|damaged|torn|ছেঁড়া|নষ্ট", "return|replace"],
  delivery: ["delivery|courier|shipping|ডেলিভারি|কুরিয়ার|home delivery|kuriar", "পৌঁছা|ship|send"],
  sample: ["look inside|sample|preview|pdf|পিডিএফ|নমুনা|ভেতর|ভিতর|inside the book|স্যাম্পল", ""],
  book: ["book|books|বই|বইয়ের|বইগুলো|বইটা|বইটি|বইয়ে|boi|boiyer|kitab|কিতাব|qayeda|qayedatul|kayeda|qaida|kaida|কায়েদা|কায়দা|tajweedul|তাজভীদুল|publication|প্রকাশনা", "tajweed|tajwid|তাজভীদ|তাজবীদ|copies|কপি|set|সেট"],
  pay: ["bkash|bikash|বিকাশ|nagad|নগদ|rocket|how to pay|pay online|payment method|কিভাবে টাকা|টাকা দিব|টাকা পাঠা|taka dibo|taka pathabo|পেমেন্ট|payment|receipt|রসিদ|installment|কিস্তি", "pay|paid|bank|ব্যাংক"],
  fee: ["fee|fees|price|prices|cost|costs|how much|কত টাকা|ফি|ফিস|মূল্য|দাম|খরচ|বেতন|koto taka|dam|daam|khoroch|beton|charge|tuition|expensive", "taka|টাকা|koto|কত|free|ফ্রি|amount"],
  discount: ["discount|scholarship|offer|ছাড়|বৃত্তি|ডিসকাউন্ট|chhar|poor student|গরিব|waiver", ""],
  duration: ["duration|how long|how many months|কত দিন|কতদিন|কত মাস|মেয়াদ|koto din|kotodin|koto mas|কত বছর|koto bochor|কয় মাস", "months|মাস"],
  schedule: ["schedule|class time|timing|timings|routine|রুটিন|when|start date|next batch|new batch|কবে|কখন|kobe|kokhon|kokon|সময়সূচি|ক্লাসের সময়|class kobe|নতুন ব্যাচ|which days|কোন দিন|evening|morning|weekend|friday", "batch|ব্যাচ|start|starts|শুরু|suru|shuru|time|সময়|somoy|days|seat|seats|সিট|আসন"],
  teacher: ["teacher|teachers|instructor|শিক্ষক|উস্তাদ|ustad|ustaz|ustadh|who teaches|কে পড়ান|shikkhok|sir|ওস্তাদ|প্রশিক্ষক", "shaikh|শায়খ|হুজুর|hujur"],
  admission: ["admission|admit|enroll|enrol|enrolment|enrollment|apply|application|join|register|registration|ভর্তি|আবেদন|vorti|bhorti|vurti|রেজিস্ট্রেশন|how to start|করতে চাই কোর্স|porte chai|পড়তে চাই|শিখতে চাই|shikhte chai|sikhte chai|want to learn|want to study", "interested|আগ্রহী|শিখব|shikhbo"],
  course: ["course|courses|কোর্স|kors|what do you teach|কি শেখান|কী শেখান|ki shikhan|your programs|subjects|what can i learn|কি কি পড়ান|কী কী পড়ান", "class|classes|ক্লাস|learn|teach|arabic|আরবি|আরবী|arbi|shariah|শরিয়াহ|quran|কুরআন|কোরআন|study|hifz|হিফজ"],
  kids: ["kids|kid|child|children|baby|বাচ্চা|শিশু|ছোটদের|bachcha|baccha|shishu|my son|my daughter|আমার ছেলে|আমার মেয়ে|amar chele|amar meye|সন্তান", ""],
  age: ["age|years old|বয়স|boyos|how old|minimum age|age limit|কত বছর বয়স", "years|বছর"],
  women: ["women|woman|female|sister|sisters|girls|ladies|মহিলা|বোন|মেয়েদের|নারী|mohila|meyeder", ""],
  mode: ["online|offline|অনলাইন|অফলাইন|zoom|জুম|google meet|from home|বাসা থেকে|ঘরে বসে|live class|লাইভ|abroad|বিদেশ|in person|সরাসরি", "home|remote"],
  address: ["address|location|where|ঠিকানা|কোথায়|kothay|kothai|thikana|map|ম্যাপ|directions|লোকেশন|অবস্থিত|office kothay", "office|অফিস|visit|আসব|sylhet|সিলেট"],
  hours: ["office hours|opening hours|open today|when are you open|অফিস কখন|অফিস সময়|অফিস খোলা|কখন খোলা|office time|office kokhon|open now|বন্ধের দিন", "খোলা|open|closed|khola"],
  contact: ["contact|phone|call|whatsapp|হোয়াটসঅ্যাপ|ফোন|যোগাযোগ|jogajog|email|ইমেইল|facebook|ফেসবুক|phone number|ফোন নম্বর|মোবাইল নম্বর|helpline|talk to someone|talk to a person|real person|কথা বলতে চাই|kotha bolte chai|human", "number|নম্বর|নাম্বার|mobile|message|কল"],
  password: ["password|পাসওয়ার্ড|cant login|cannot login|cant log in|cannot sign in|cant sign in|লগইন করতে পারছি না|লগইন হচ্ছে না|forgot|ভুলে গেছি|vule gechi|login hocche na|login korte parchi na", ""],
  portal: ["portal|পোর্টাল|login|লগইন|log in|sign in|student id|স্টুডেন্ট আইডি|my result|আমার রেজাল্ট|রেজাল্ট|result|results|ফলাফল|attendance|হাজিরা|homework|হোমওয়ার্ক|বাড়ির কাজ|lesson video|videos|ভিডিও|admit card|প্রবেশপত্র", "account|একাউন্ট|অ্যাকাউন্ট|quiz|কুইজ|exam|পরীক্ষা"],
  certificate: ["certificate|certificates|সার্টিফিকেট|সনদ|sertifiket|certificat|sonod", ""],
  event: ["event|events|ইভেন্ট|অনুষ্ঠান|program kobe|activities|onusthan|seminar|সেমিনার", ""],
  gallery: ["gallery|গ্যালারি|photo|photos|picture|pictures|ছবি|chobi", ""],
  job: ["job|vacancy|চাকরি|নিয়োগ|chakri|career|cv|teach at", ""],
  about: ["about|what is al bayan|about al bayan|আল বায়ান কি|আল বায়ান কী|আল বায়ান সম্পর্কে|al bayan ki|tell me about|সম্পর্কে|somporke|who founded|প্রতিষ্ঠাতা|আপনাদের পরিচয়", "institute|ইনস্টিটিউট|পরিচয়"],
  bot: ["who are you|are you a robot|are you ai|are you human|আপনি কে|তুমি কে|apni ke|tumi ke|রোবট|robot|chatgpt|what can you do|কি করতে পার|কী করতে পার", "help|সাহায্য|sahajjo"],
  greet: ["salam|assalamu|assalamualaikum|asalamualaikum|সালাম|আসসালাম|hello|hi|hey|হ্যালো|হাই|السلام|good morning", ""],
  howare: ["how are you|কেমন আছেন|কেমন আছ|kemon achen|kemon acho", ""],
  thanks: ["thanks|thank you|thank|ধন্যবাদ|dhonnobad|jazakallah|jazakallahu|জাযাকাল্লাহ|জাজাকাল্লাহ|شكرا|great|good bot", "ok|okay|আচ্ছা|ঠিক আছে|accha|thik ache|bye|goodbye"],
  faith: ["halal|haram|হালাল|হারাম|fatwa|ফতোয়া|ফতওয়া|masala|masail|মাসআলা|মাসয়ালা|জায়েজ|jayez|jaiz|নাজায়েজ|talaq|তালাক|zakat|যাকাত|জাকাত|namaz|namaj|নামাজ|নামায|সালাত|roza|রোজা|রোযা|fasting|wudu|ওযু|ওজু|hajj|হজ্জ|হজ|umrah|ওমরাহ|দোয়া|hadith|হাদিস|হাদীস|তাফসির|ayat|আয়াত|sin|গুনাহ|gunah|nikah|বিবাহ", "prayer|pray|dua|allah|prophet|islam"],
  danger: ["suicide|kill myself|আত্মহত্যা|মরে যেতে চাই|more jete chai|want to die|end my life|attohotta|নিজেকে শেষ", ""],
};

const parse = (list) => list.split("|").filter(Boolean).map(normalize);
const COMPILED = Object.entries(TOPICS).map(([name, [strong, weak]]) => [name, parse(strong), parse(weak)]);
const COMPILED_ISLAMIC = Object.entries(ISLAMIC).map(([name, t]) => [name, parse(t.words)]);

// The words of a phrase must stand together; Bangla words may carry an ending.
const phraseIn = (tokens, phrase) => {
  const words = phrase.split(" ");
  for (let i = 0; i + words.length <= tokens.length; i += 1) {
    if (words.every((w, j) => tokens[i + j] === w || (/[\u0080-\uffff]/.test(w) && w.length >= 3 && tokens[i + j].startsWith(w)))) return true;
  }
  return false;
};

export const scoreTopics = (tokens) => {
  const scores = {};
  for (const [name, strong, weak] of COMPILED) {
    // Two listed words that fit the same word of the question count once.
    const hits = (list) => tokens.filter((t) => list.some((w) => !w.includes(" ") && wordMatches(t, w))).length;
    const phrases = (list) => list.filter((w) => w.includes(" ") && phraseIn(tokens, w));
    const best = hits(strong);
    let score = best ? 2 + best : 0;
    score += Math.max(0, ...phrases(strong).map((w) => 2 + w.split(" ").length));
    score += hits(weak) + phrases(weak).length;
    if (score) scores[name] = score;
  }
  return scores;
};

// Subjects of Islam that saved quotes exist for, best first. `phrase` means that several
// words together named the subject, which is surer than one word.
export const findIslamic = (tokens) =>
  COMPILED_ISLAMIC.map(([name, words]) => {
    const phrase = words.some((w) => w.includes(" ") && phraseIn(tokens, w));
    const at = tokens.findIndex((t) => words.some((w) => !w.includes(" ") && wordMatches(t, w)));
    return { name, phrase, at, score: (phrase ? 2 : 0) + (at >= 0 ? 1 : 0) - (at >= 0 && name === "islam" ? 0.5 : 0) }; // "in Islam" goes with every subject
  }).filter((x) => x.score).sort((a, b) => b.score - a.score || a.at - b.at).slice(0, 2);

// Words that ask for a ruling or for what Islam says.
const RULING = parse("halal|haram|হালাল|হারাম|জায়েজ|জায়েয|নাজায়েজ|নাজায়েয|jayez|jaiz|najayez|fatwa|ফতোয়া|ফতওয়া|masala|মাসআলা|মাসয়ালা|hukum|হুকুম|ruling|বিধান|ফজিলত|ফযীলত|fazilat|fojilot|গুরুত্ব|gurutto|importance of|virtue|in islam|islam say|ইসলামে|islame|ইসলাম কি বলে|ইসলাম কী বলে|hadith about|hadith on|হাদিস|হাদীস|hadith|hadis|ayat|আয়াত|sheikh say|scholars say|according to islam|গুনাহ হবে|sunnah");
export const asksRuling = (tokens) => RULING.some((w) => (w.includes(" ") ? phraseIn(tokens, w) : tokens.some((t) => wordMatches(t, w))));

// Bangla written in English letters.
const BANGLISH = new Set("ki kivabe kibhabe kemne koto kothay kothai kobe kokhon kokon ache achen acho apnader apnar apni ami amar amake taka vorti bhorti vurti boi boiyer korbo korte korben chai jabe lagbe hobe hoy kon kono shikhbo sikhbo shikhte sikhte porbo porte niye theke naki bolen bolun kemon kivave dibo pabo pai nai khoroch dam daam beton koita koyta shikhan jonno jonne thikana jogajog somoy suru shuru bhai vai dhonnobad accha kotodin mohila baccha bachcha chele meye er".split(" "));

export const detectLang = (text, current) => {
  if (/[\u0985-\u09df]/.test(text)) return "bn";
  const tokens = normalize(text).split(" ");
  if (tokens.some((t) => BANGLISH.has(t))) return "bn";
  const english = tokens.filter((t) => /^[a-z]{2,}$/.test(t) && !/^(as+ala+m?|salam|alaikum|walaikum|al|bayan|hi|ok|bkash|whatsapp)/.test(t));
  return english.length ? "en" : current;
};
