// Turns a visitor's question into an answer, using only what the website already
// shows: courses, batches, fees, books and the institute profile. On Islam it never
// speaks for itself: it shows saved quotes of the Quran, hadith and scholars with
// their sources (sources.js). When it does not know, it says so and passes the
// question to the office on WhatsApp.
import { asksRuling, detectLang, findIslamic, normalize, scoreTopics, wordMatches } from "./understand";
import { QUOTES, TOPICS as ISLAMIC } from "./sources";
import { bnNum, cleanPhone, hasInside, isMobile, toEnDigits } from "../../pages/public/orderShared";
import { bdDateLong } from "../../utils/bdTime";

const WHATSAPP = "8801733235384";
export const whatsappLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

/* ---------- words for prices, days and lengths ---------- */

const DAYS_BN = { Sat: "শনি", Sun: "রবি", Mon: "সোম", Tue: "মঙ্গল", Wed: "বুধ", Thu: "বৃহস্পতি", Fri: "শুক্র" };
const UNITS_BN = [[/months?/gi, "মাস"], [/years?/gi, "বছর"], [/weeks?/gi, "সপ্তাহ"], [/days?/gi, "দিন"], [/hours?/gi, "ঘণ্টা"], [/class(es)?/gi, "ক্লাস"]];

const tools = (lang) => {
  const isBn = lang === "bn";
  const num = (n) => (isBn ? bnNum(n) : String(n));
  const money = (n) => `৳${num(Number(n || 0).toLocaleString("en-US"))}`;
  const clock = (v) => {
    const [h, m] = String(v || "").split(":").map(Number);
    if (!v || Number.isNaN(h)) return "";
    const time = `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, "0")}`;
    if (!isBn) return `${time} ${h >= 12 ? "PM" : "AM"}`;
    const part = h < 4 ? "রাত" : h < 6 ? "ভোর" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকাল" : h < 20 ? "সন্ধ্যা" : "রাত";
    return `${part} ${bnNum(time)}`;
  };
  return {
    t: (en, bn) => (isBn ? bn : en),
    num, money, clock,
    date: (v) => (isBn ? new Date(v).toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" }) : bdDateLong(v)),
    length: (s) => (isBn ? bnNum(UNITS_BN.reduce((x, [re, w]) => x.replace(re, w), s)) : s),
    courseName: (c) => (isBn && c.nameBn ? c.nameBn : c.name),
    fee: (c) => {
      if (!(c.feeAmount > 0)) return isBn ? "ফি জানতে কল করুন" : "call us for the fee";
      const per = { monthly: isBn ? " / মাস" : " per month", yearly: isBn ? " / বছর" : " per year", one_time: isBn ? " (এককালীন)" : " one time" }[c.courseType] || "";
      return money(c.feeAmount) + per;
    },
    when: (b) => {
      const days = (b.days || []).map((d) => (isBn ? DAYS_BN[d] : d)).join(", ");
      const time = [clock(b.startTime), clock(b.endTime)].filter(Boolean).join(isBn ? " থেকে " : " to ");
      return [days, time].filter(Boolean).join(isBn ? ", " : ", ");
    },
  };
};

/* ---------- which course or book ---------- */

// Words that many course names share, so they do not point to one course.
const COMMON = new Set("course courses class classes batch the a an of for and in to with your my program programme level al bayan institute কোর্স ক্লাস ব্যাচ এর ও এবং জন্য".split(" "));

const nameWords = (c) => [...new Set(normalize(`${c.name} ${c.nameBn || ""} ${c.code || ""}`).split(" ").filter((w) => w.length > 1 && !COMMON.has(w)))];

// The courses whose names fit the words best. Rare words count more.
export const findCourses = (tokens, courses) => {
  const words = courses.map(nameWords);
  const spread = (w) => words.filter((list) => list.includes(w)).length;
  const scored = courses.map((course, i) => ({
    course,
    score: words[i].reduce((sum, w) => sum + (tokens.some((t) => t === w || (t.length >= 4 && wordMatches(t, w))) ? 1 / spread(w) : 0), 0),
  }));
  const best = Math.max(0, ...scored.map((s) => s.score));
  return best ? scored.filter((s) => s.score > best - 0.001).map((s) => s.course) : [];
};

const findBook = (text, tokens, books) => {
  const kids = text.match(/(?:kids?|কিডস)\s*(\d)(?!\d)/);
  if (kids) return books.find((b) => new RegExp(`(kids|কিডস)\\s*${kids[1]}$`).test(normalize(`${b.titleEn || b.title}`))) || null;
  if (tokens.some((t) => /^(tajweedul|তাজভীদুল|তাজবীদুল)/.test(t))) return books.find((b) => /tajweed/i.test(b.titleEn) || /তাজভীদ/.test(b.title)) || null;
  return null;
};

/* ---------- questions about Islam ---------- */

/**
 * The saved quotes on these subjects; the assistant adds no words of religion to them.
 * @param {string[]} names subjects of sources.js
 * @param {boolean} exact false when Gemini judged that the quotes do not answer the question itself
 */
export function islamicAnswer(names, lang, question, exact = true) {
  const t = (en, bn) => (lang === "bn" ? bn : en);
  const topics = names.filter((n) => Object.hasOwn(ISLAMIC, n)).slice(0, 2);
  const ids = [...new Set(topics.flatMap((n) => ISLAMIC[n].quotes.slice(0, topics.length > 1 ? 2 : 4)))];
  const teachers = { label: t("Ask our teachers", "আমাদের শিক্ষকদের জিজ্ঞাসা করুন"), href: whatsappLink(question.trim()) };
  const read = { label: t("Read scholars' answers (IslamQA)", "আলেমদের উত্তর পড়ুন (IslamQA)"), href: `https://islamqa.info/${lang}` };
  const more = [t("Courses and fees", "কোর্স ও ফি"), t("About Al Bayan", "আল বায়ান সম্পর্কে")];
  if (!ids.length) {
    return { text: t("I do not answer questions about Islam by myself, and I have no verified source saved for this one. So I will not guess. Please ask our teachers or read what the scholars say.", "দ্বীনি বিষয়ে আমি নিজে থেকে কোনো উত্তর দিই না, আর এই প্রশ্নের জন্য আমার কাছে যাচাই করা কোনো উৎস নেই। তাই আন্দাজে কিছু বলছি না। আমাদের শিক্ষকদের জিজ্ঞাসা করুন, অথবা আলেমদের উত্তর পড়ুন।"), links: [teachers, read], more };
  }
  const title = topics.map((n) => ISLAMIC[n][lang === "bn" ? "bn" : "en"]).join(t(" and ", " এবং "));
  return {
    text: exact
      ? t(`I do not answer from myself on matters of Islam. This is from the verified sources. Subject: ${title}`, `দ্বীনি বিষয়ে আমি নিজে থেকে কিছু বলি না। যাচাই করা উৎস থেকে তুলে ধরছি। বিষয়: ${title}`)
      : t(`I have no verified source that answers exactly this, so I will not guess. On the same subject, the sources say this. Subject: ${title}`, `ঠিক এই প্রশ্নের উত্তর আমার যাচাই করা উৎসে নেই, তাই আন্দাজে বলছি না। একই বিষয়ে উৎসে যা আছে তা তুলে ধরছি। বিষয়: ${title}`),
    quotes: ids.map((id) => {
      const q = QUOTES[id];
      return { id, ar: q.ar, text: t(q.en, q.bn), ref: t(q.refEn, q.refBn), url: q.url.replace("{lang}", lang) };
    }),
    note: t("This is not a fatwa. For your own situation, please ask a scholar or our teachers.", "এটি ফতোয়া নয়। নিজের অবস্থার মাসআলা আলেম বা আমাদের শিক্ষকদের কাছে জেনে নিন।"),
    links: [teachers], more,
  };
}

/* ---------- the answer ---------- */

const ORDER_NO = /\bab-?\d{6}-?[a-z\d]{4}\b/i;
const SMALL_TALK = ["greet", "howare", "thanks", "bot", "about"];
const COURSE_TOPICS = ["fee", "duration", "schedule", "teacher", "admission", "course", "mode"];
// When two topics score the same, the earlier one is the better guess.
const PRIORITY = ["danger", "track", "password", "refund", "sample", "delivery", "certificate", "job", "discount", "hours", "age", "women", "pay", "fee", "duration", "schedule", "teacher", "admission", "mode", "address", "portal", "event", "gallery", "contact", "book", "kids", "course", "faith", "bot", "howare", "about", "thanks", "greet"];

/**
 * @param {string} question
 * @param {{settings?:object, courses?:object[], catalog?:object, events?:object[]}} data what the website shows now; a missing part means it could not be loaded
 * @param {{lang:"bn"|"en", courseId?:string, topic?:string}} context the earlier conversation
 * @returns {{text?:string, links:object[], more:string[], track?:string, context:object}} `track` asks the caller to look up an order
 */
export function answer(question, data, context) {
  const lang = detectLang(question, context.lang);
  const k = tools(lang);
  const { t } = k;
  const courses = data.courses || [];
  const books = data.catalog?.books || [];
  const s = data.settings || {};
  const online = s.websiteOnline === true;
  const phone = s.phone || "+880 1733-235384";

  const text = normalize(question);
  const tokens = text.split(" ").filter(Boolean);
  const scores = scoreTopics(tokens);
  const has = (x) => (scores[x] || 0) > 0;
  const strong = (x) => (scores[x] || 0) >= 3;

  const call = { label: t("Call us", "কল করুন"), href: `tel:${phone.replace(/[^\d+]/g, "")}` };
  const whatsapp = { label: t("Ask on WhatsApp", "WhatsApp-এ জিজ্ঞাসা করুন"), href: whatsappLink(question.trim()) };
  const allCourses = { label: t("See all courses", "সব কোর্স দেখুন"), to: "/courses" };
  const order = { label: t("Order books", "বই অর্ডার করুন"), to: "/order" };
  const trackPage = { label: t("Track order", "অর্ডার ট্র্যাক"), to: "/track-order" };
  const login = { label: t("Student Login", "স্টুডেন্ট লগইন"), to: "/student-login" };
  const enroll = (c) => ({ label: t("Enroll", "ভর্তির আবেদন"), to: `/courses?apply=${c._id}` });

  const ask = {
    courses: t("Courses and fees", "কোর্স ও ফি"),
    admission: t("How do I enroll?", "ভর্তি হব কীভাবে?"),
    schedule: t("When are the classes?", "ক্লাস কখন?"),
    books: t("Books and prices", "বই ও দাম"),
    delivery: t("Delivery charge", "ডেলিভারি চার্জ"),
    track: t("Track my order", "আমার অর্ডার কোথায়?"),
    address: t("Where are you?", "ঠিকানা কোথায়?"),
    contact: t("Talk to the office", "অফিসে কথা বলতে চাই"),
  };
  const reply = (body, links = [], more = [], next = {}) => ({ text: body, links, more, context: { lang, courseId: context.courseId, topic: next.topic, ...next } });
  const office = (body, more = [ask.courses, ask.admission], next) => reply(body, [whatsapp, call], more, next);
  const notLoaded = () => office(t("I could not load this information just now. Please try again in a moment, or ask the office.", "এই মুহূর্তে তথ্যটি আনতে পারিনি। একটু পর আবার চেষ্টা করুন, অথবা অফিসে জিজ্ঞাসা করুন।"));

  /* ---- an order number, or a mobile number on its own ---- */
  const asked = toEnDigits(question);
  const orderNo = asked.match(ORDER_NO)?.[0];
  const mobile = (asked.match(/\+?\d[\d\s-]{8,16}\d/g) || []).map(cleanPhone).find(isMobile);
  const onlyNumber = mobile && !/\p{L}/u.test(asked);
  if (orderNo || (mobile && (strong("track") || (onlyNumber && context.topic === "track")))) {
    return { track: orderNo || mobile, links: [], more: [], context: { lang, courseId: context.courseId, topic: "track" } };
  }
  if (onlyNumber) {
    return reply(t("Is this the number you ordered books with? Write \"track\" and the number, and I will look for the order. I can't save numbers or call you back, so for anything else please message the office.", "এই নম্বরে কি বই অর্ডার করেছেন? \"ট্র্যাক\" লিখে সাথে নম্বরটি দিন, আমি অর্ডারটি খুঁজে দেব। আমি নম্বর সংরক্ষণ বা কল করতে পারি না, তাই অন্য কিছুর জন্য অফিসে মেসেজ দিন।"), [whatsapp, call]);
  }

  /* ---- choose the topic ---- */
  const wantsAll = tokens.some((x) => ["all", "every", "which", "list", "other"].includes(x) || /^(সব|সকল|অন্য|shob|sob)/.test(x)) || /(কি কি|কী কী|ki ki) /.test(`${text} `);
  const book = findBook(text, tokens, books);
  let matched = findCourses(tokens, courses);
  // A word such as "Arabic" that fits every course does not choose one.
  const chosen = matched.length && matched.length < Math.max(2, courses.length) ? matched : [];
  const subjects = findIslamic(tokens);
  const ruling = asksRuling(tokens);
  const aboutCourse = chosen.length > 0 || strong("course") || strong("admission") || tokens.some((x) => wordMatches(x, "class") || wordMatches(x, "ক্লাস") || ["teach", "shikhan", "শেখান", "পড়ান"].some((w) => wordMatches(x, normalize(w))));

  let topic = PRIORITY.filter(has).sort((a, b) => scores[b] - scores[a] || PRIORITY.indexOf(a) - PRIORITY.indexOf(b))[0];
  // Small talk next to a real question: answer the question.
  const real = PRIORITY.filter((x) => has(x) && !SMALL_TALK.includes(x)).sort((a, b) => scores[b] - scores[a] || PRIORITY.indexOf(a) - PRIORITY.indexOf(b))[0];
  if (SMALL_TALK.includes(topic) && real && (strong(real) || topic === "greet")) topic = real;
  // A religious ruling, unless the person asks whether it is taught here.
  if (strong("faith") && !aboutCourse && !strong("book")) topic = "faith";
  // A general word next to a precise one: the precise one is the question.
  const precise = ["refund", "delivery", "sample", "track", "pay", "fee", "discount", "duration", "schedule", "teacher", "admission", "age", "women", "certificate", "mode"].filter(strong);
  if (["course", "kids", "book"].includes(topic) && precise.length) [topic] = precise.sort((a, b) => scores[b] - scores[a]);
  // A subject of Islam: always when a ruling is asked, otherwise when nothing about Al Bayan is asked.
  const asksAlBayan = PRIORITY.some((x) => !SMALL_TALK.includes(x) && x !== "faith" && x !== "women" && strong(x)) || aboutCourse;
  if ((ruling || subjects.some((x) => x.phrase)) && !["admission", "fee", "course", "book", "track", "certificate"].some(strong)) topic = "faith";
  else if (subjects.length && !asksAlBayan) topic = "faith";
  if (strong("danger")) topic = "danger";

  const bookTalk = Boolean(book) || (strong("book") && !strong("course")) || (context.topic === "book" && !aboutCourse);
  if (topic !== "faith" && bookTalk && (!topic || ["fee", "discount", "course", "kids", "address", "admission", "schedule", "about", "greet"].includes(topic))) topic = "book";
  if (!topic && chosen.length) topic = "course";
  if (topic === "greet" && chosen.length) topic = "course";
  if (!topic || (!SMALL_TALK.includes(topic) && topic !== "faith" && scores[topic] < 2 && !chosen.length && tokens.length > 4 && !bookTalk)) topic = "unknown";

  // "And the fee?" after a question about one course is about the same course.
  const previous = courses.find((c) => c._id === context.courseId);
  let list = chosen;
  if (!list.length && previous && COURSE_TOPICS.includes(topic) && topic !== "course" && !wantsAll && !strong("course")) list = [previous];
  const one = list.length === 1 ? list[0] : null;
  const shown = list.length ? list : courses;
  const keep = (x) => ({ topic: x, courseId: one?._id });

  const courseLine = (c, extra) => `• ${k.courseName(c)}: ${extra}`;
  const batchText = (c) => (c.batches || []).slice(0, 4).map((b) => [
    `• ${b.name}`,
    b.startDate ? t(`${new Date(b.startDate) > new Date() ? "starts" : "started"} ${k.date(b.startDate)}`, `${new Date(b.startDate) > new Date() ? "শুরু" : "শুরু হয়েছে"} ${k.date(b.startDate)}`) : "",
    k.when(b),
  ].filter(Boolean).join(", ")).join("\n");
  const noBatch = t("No batch is open right now. Send an enrollment request and we will tell you when the next batch opens.", "এখন কোনো ব্যাচ খোলা নেই। ভর্তির আবেদন পাঠিয়ে রাখুন, পরের ব্যাচ খুললে আমরা জানাব।");

  const describe = (c) => {
    const lines = [k.courseName(c)];
    if (c.description) lines.push(c.description.length > 260 ? `${c.description.slice(0, 257).trim()}...` : c.description);
    lines.push(`${t("Fee", "ফি")}: ${k.fee(c)}`);
    if (c.duration) lines.push(`${t("Duration", "মেয়াদ")}: ${k.length(c.duration)}`);
    if (c.instructor) lines.push(`${t("Instructor", "শিক্ষক")}: ${c.instructor}`);
    lines.push(c.batches?.length ? `${t("Open batches", "খোলা ব্যাচ")}:\n${batchText(c)}` : noBatch);
    return lines.join("\n");
  };
  const needCourses = (fn) => {
    if (!data.courses) return notLoaded();
    if (!courses.length) return office(t("No course is listed on the website right now. Please ask the office.", "এখন ওয়েবসাইটে কোনো কোর্স দেওয়া নেই। অনুগ্রহ করে অফিসে জিজ্ঞাসা করুন।"));
    return fn();
  };
  const bookName = (b) => t(b.titleEn || b.title, b.title);

  const answers = {
    danger: () => reply(t("I am so sorry you are carrying this pain. Please do not stay alone with it: call someone you trust now, or call 999 if you are in danger. Your life is precious. I am only a website assistant, so please talk to a person right away.", "আপনার এই কষ্টের কথা শুনে খুব খারাপ লাগছে। অনুগ্রহ করে একা থাকবেন না: এখনই বিশ্বস্ত কাউকে কল করুন, আর বিপদে থাকলে ৯৯৯ নম্বরে কল করুন। আপনার জীবন অমূল্য। আমি কেবল ওয়েবসাইটের সহকারী, তাই এখনই একজন মানুষের সাথে কথা বলুন।"), [{ label: t("Call 999", "৯৯৯-এ কল করুন"), href: "tel:999" }, call]),

    course: () => needCourses(() => {
      if (one) return reply(describe(one), [enroll(one), allCourses], [ask.admission, ask.contact], keep("course"));
      const named = shown.slice(0, 8);
      return reply(
        `${list.length ? t("These courses match:", "এই কোর্সগুলো আছে:") : t("Our courses:", "আমাদের কোর্সগুলো:")}\n${named.map((c) => courseLine(c, k.fee(c))).join("\n")}\n\n${t("Write a course name to see its batches and teacher.", "ব্যাচ ও শিক্ষকের তথ্য দেখতে কোর্সের নাম লিখুন।")}`,
        [allCourses], [...named.slice(0, 3).map(k.courseName), ask.admission], keep("course"));
    }),
    kids: () => needCourses(() => {
      const kids = courses.filter((c) => c.category === "Kids" || /\bkids?\b|child|শিশু|ছোটদের|কিডস/i.test(`${c.name} ${c.nameBn}`));
      const body = kids.length
        ? `${t("For children we have:", "ছোটদের জন্য আছে:")}\n${kids.map((c) => courseLine(c, k.fee(c))).join("\n")}`
        : t("Please ask the office which course fits your child.", "আপনার সন্তানের জন্য কোন কোর্স ঠিক হবে, অফিসে জেনে নিন।");
      return reply(`${body}\n\n${t("We also have our own Qayedatul Bayan Kids books for learning at home.", "ঘরে শেখার জন্য আমাদের নিজস্ব কায়েদাতুল বায়ান কিডস বইও আছে।")}`, [...(kids.length === 1 ? [enroll(kids[0])] : []), allCourses, order], [ask.books, ask.contact], { topic: "course", courseId: kids.length === 1 ? kids[0]._id : undefined });
    }),
    fee: () => needCourses(() => reply(
      `${t("Course fees:", "কোর্স ফি:")}\n${shown.slice(0, 10).map((c) => courseLine(c, k.fee(c))).join("\n")}`,
      one ? [enroll(one)] : [allCourses], [ask.admission, ask.schedule, ask.books], keep("course"))),
    duration: () => needCourses(() => {
      const known = shown.filter((c) => c.duration);
      if (!known.length) return office(t("The length of this course is not on the website. Please ask the office.", "এই কোর্সের মেয়াদ ওয়েবসাইটে দেওয়া নেই। অফিসে জেনে নিন।"), undefined, keep("course"));
      return reply(`${t("Course length:", "কোর্সের মেয়াদ:")}\n${known.slice(0, 10).map((c) => courseLine(c, k.length(c.duration))).join("\n")}`, one ? [enroll(one)] : [allCourses], [ask.schedule, ask.admission], keep("course"));
    }),
    schedule: () => needCourses(() => {
      const open = shown.filter((c) => c.batches?.length);
      if (!open.length) return reply(one ? `${k.courseName(one)}: ${noBatch}` : noBatch, [one ? enroll(one) : allCourses, whatsapp], [ask.courses], keep("course"));
      return reply(`${t("Batches open for admission:", "যেসব ব্যাচে ভর্তি চলছে:")}\n${open.slice(0, 5).map((c) => `${k.courseName(c)}\n${batchText(c)}`).join("\n\n")}`, [one ? enroll(one) : allCourses], [ask.admission, ask.courses], keep("course"));
    }),
    teacher: () => needCourses(() => {
      const known = shown.filter((c) => c.instructor);
      if (!known.length) return office(t("The teacher is not named on the website yet. Please ask the office.", "ওয়েবসাইটে এখনো শিক্ষকের নাম দেওয়া হয়নি। অফিসে জেনে নিন।"), undefined, keep("course"));
      return reply(`${t("Instructors:", "কোর্সের শিক্ষক:")}\n${known.slice(0, 10).map((c) => courseLine(c, c.instructor)).join("\n")}`, [allCourses], [ask.schedule, ask.admission], keep("course"));
    }),
    admission: () => reply(
      `${one ? t(`To join ${k.courseName(one)}:`, `${k.courseName(one)} কোর্সে ভর্তি হতে:`) : t("Joining is easy:", "ভর্তি হওয়া সহজ:")}\n${t("1. Open the course and press Enroll.\n2. Write your name and mobile number and send the request.\n3. The office checks it and calls you to confirm your seat.", "১. কোর্সটি খুলে Enroll চাপুন।\n২. আপনার নাম ও মোবাইল নম্বর দিয়ে আবেদন পাঠান।\n৩. অফিস আবেদন দেখে আপনাকে কল করে সিট নিশ্চিত করবে।")}`,
      [one ? enroll(one) : allCourses, whatsapp], [ask.courses, ask.schedule], keep("course")),
    mode: () => {
      const body = online
        ? t("Our courses are online, so you can study from wherever you are.", "আমাদের কোর্সগুলো অনলাইনে হয়, তাই যেকোনো জায়গা থেকে পড়তে পারবেন।")
        : t("Classes are in person now, in Subidbazar, Sylhet. Soon the whole institute will be fully online, in sha Allah. You can already apply online, and students follow their progress online.", "এখন ক্লাস সরাসরি হয়, সিলেটের সুবিদবাজারে। ইন শা আল্লাহ শিগগিরই পুরো ইনস্টিটিউট অনলাইনে আসবে। ভর্তির আবেদন এখনই অনলাইনে করা যায়, আর শিক্ষার্থীরা তাদের অগ্রগতি অনলাইনে দেখতে পারে।");
      const onlineNow = online ? [] : shown.filter((c) => c.batches?.some((b) => b.mode === "Online" || b.mode === "Hybrid"));
      return reply(onlineNow.length ? `${body}\n\n${t("These already have an online batch:", "এগুলোর অনলাইন ব্যাচ আছে:")} ${onlineNow.map(k.courseName).join(", ")}` : body, [allCourses, whatsapp], [ask.courses, ask.address], keep("course"));
    },
    book: () => {
      if (!data.catalog) return notLoaded();
      const line = (b) => `• ${bookName(b)}: ${k.money(b.d20)} ${t(`(regular ${k.money(b.full)})`, `(মূল দাম ${k.money(b.full)})`)}`;
      const picked = book ? [book] : books;
      const body = [
        book ? "" : t("Our books, with 20% off:", "আমাদের বই, ২০% ছাড়ে:"),
        ...picked.map(line),
        "",
        book
          ? t(`When you take 10 copies or more in total, it is ${k.money(book.d30)} each.`, `মোট ১০ কপি বা বেশি নিলে প্রতিটি ${k.money(book.d30)}।`)
          : t("Take 10 copies or more in total and every book is 30% off.", "মোট ১০ কপি বা বেশি নিলে সব বইয়ে ৩০% ছাড়।"),
        t("Delivery is extra.", "ডেলিভারি চার্জ আলাদা।"),
        t("To order: choose the books, write your address and pay by bKash or bank.", "অর্ডার করতে: বই বেছে নিন, ঠিকানা লিখুন, আর বিকাশ বা ব্যাংকে টাকা পাঠান।"),
      ].join("\n").trim();
      return reply(body, [order], [ask.delivery, t("Can I look inside the books?", "বইয়ের ভেতরটা দেখা যাবে?"), ask.track], { topic: "book" });
    },
    delivery: () => {
      if (!data.catalog) return notLoaded();
      const place = { "সিলেট শহরের ভেতরে কুরিয়ার": "Courier inside Sylhet city", "সিলেট শহরের বাইরে কুরিয়ার": "Courier outside Sylhet city", "অফিস থেকে সংগ্রহ": "Pick up from the office" };
      return reply(
        `${t("Book delivery:", "বইয়ের ডেলিভারি চার্জ:")}\n${(data.catalog.delivery || []).map((d) => `• ${t(place[d.value] || d.value, d.value)}: ${d.fee ? k.money(d.fee) : t("free", "ফ্রি")}`).join("\n")}\n\n${t("After we send them, books usually arrive in 1-2 days inside Sylhet city and 2-5 working days outside. Pre-ordered books are sent as soon as printing is finished.", "পাঠানোর পর সিলেট শহরে সাধারণত ১-২ দিনে এবং শহরের বাইরে ২-৫ কার্যদিবসে বই পৌঁছায়। প্রি-অর্ডারের বই ছাপা শেষ হলেই পাঠানো হয়।")}`,
        [order, trackPage], [ask.books, ask.track], { topic: "book" });
    },
    sample: () => {
      const inside = books.filter((b) => hasInside(b.code));
      return reply(inside.length
        ? t(`Yes. On the order page, press "Look inside" under a book to read its first 10 and last 5 pages for free. Ready for: ${inside.map((b) => b.shortEn || b.titleEn).join(", ")}.`, `জি। অর্ডার পেজে বইয়ের নিচে "ভেতরে দেখুন" চাপলে প্রথম ১০ ও শেষ ৫ পৃষ্ঠা ফ্রি পড়তে পারবেন। যেসব বইয়ের আছে: ${inside.map((b) => b.shortBn || b.title).join(", ")}।`)
        : t("You can see the books on the order page.", "অর্ডার পেজে বইগুলো দেখতে পারবেন।"), [order], [ask.books, ask.delivery], { topic: "book" });
    },
    refund: () => (aboutCourse
      ? office(t("The refund rule for course fees is not on the website. Please ask the office.", "কোর্স ফি ফেরতের নিয়ম ওয়েবসাইটে দেওয়া নেই। অফিসে জেনে নিন।"))
      : reply(t("For book orders:\n• You can cancel any time before the books are sent. The full amount is refunded within 7 days to the account you paid from.\n• If a book is misprinted or damaged on the way, tell us within 3 days of receiving it and we will replace it free.\n\nPlease message the office with your order number.", "বইয়ের অর্ডারের জন্য:\n• বই পাঠানোর আগে যেকোনো সময় বাতিল করা যায়। ৭ দিনের মধ্যে পুরো টাকা যে মাধ্যমে পাঠিয়েছেন সেখানে ফেরত দেওয়া হয়।\n• ছাপায় ত্রুটি থাকলে বা পথে বই নষ্ট হলে, হাতে পাওয়ার ৩ দিনের মধ্যে জানালে বিনা খরচে বদলে দেওয়া হয়।\n\nঅর্ডার নম্বরসহ অফিসে মেসেজ দিন।"), [whatsapp, call], [ask.track], { topic: "book" })),
    track: () => reply(t("Write the mobile number you ordered with, or your order number, and I will find your books.", "যে মোবাইল নম্বর দিয়ে অর্ডার করেছেন, অথবা অর্ডার নম্বরটি লিখুন। আমি খুঁজে দিচ্ছি।"), [trackPage], [], { topic: "track" }),
    pay: () => (bookTalk
      ? reply(t("Books are paid for while ordering, by bKash or bank. The order page shows the number and the exact amount. After sending the money, write the transaction ID (TrxID) there.", "বইয়ের টাকা অর্ডারের সময় বিকাশ বা ব্যাংকে দিতে হয়। কোন নম্বরে কত টাকা পাঠাবেন তা অর্ডার পেজেই দেখাবে। টাকা পাঠিয়ে সেখানে ট্রানজেকশন আইডি (TrxID) লিখুন।"), [order], [ask.delivery], { topic: "book" })
      : reply(t("Students pay course fees by bKash in the student portal: sign in and open Fees. A receipt appears there when the office approves the payment.\n\nFor books, the order page shows how to pay. Please send money only to a number shown on this website or given by the office.", "শিক্ষার্থীরা স্টুডেন্ট পোর্টাল থেকে বিকাশে কোর্স ফি দিতে পারে: লগইন করে Fees খুলুন। অফিস পেমেন্ট অনুমোদন করলে সেখানেই রসিদ পাবেন।\n\nবইয়ের টাকা কীভাবে দেবেন তা অর্ডার পেজে দেখাবে। শুধু এই ওয়েবসাইটে দেখানো বা অফিস থেকে দেওয়া নম্বরেই টাকা পাঠাবেন।"), [login, order, whatsapp], [ask.courses], { topic: "pay" })),
    discount: () => office(t("Books are 20% off now, and 30% off when you take 10 copies or more in total. A discount on course fees is not on the website, so please ask the office.", "বইয়ে এখন ২০% ছাড়, মোট ১০ কপি বা বেশি নিলে ৩০%। কোর্স ফিতে ছাড়ের কথা ওয়েবসাইটে দেওয়া নেই, তাই অফিসে জেনে নিন।"), [ask.books, ask.courses]),
    age: () => office(t("There is no age limit written on the website. We teach children and adults. Tell the office the age and they will suggest a course.", "ওয়েবসাইটে বয়সের কোনো সীমা দেওয়া নেই। আমরা শিশু ও বড় সবাইকে পড়াই। বয়স জানালে অফিস উপযুক্ত কোর্স বলে দেবে।")),
    women: () => office(t("Women and girls can send an enrollment request like everyone else. Separate class arrangements are not described on the website, so please ask the office.", "মহিলা ও মেয়েরাও একইভাবে ভর্তির আবেদন করতে পারেন। আলাদা ক্লাসের ব্যবস্থা ওয়েবসাইটে দেওয়া নেই, তাই অফিসে জেনে নিন।")),
    address: () => reply(`${t("Our address:", "আমাদের ঠিকানা:")}\n${t(s.address || "Subidbazar, Sylhet", s.addressBn || "সুবিদবাজার, সিলেট")}\n${t("Phone", "ফোন")}: ${phone}`, [{ label: t("Open the map", "ম্যাপ দেখুন"), href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address || "Al Bayan Institute, Subidbazar, Sylhet")}` }, call], [ask.courses, ask.contact]),
    hours: () => office(t("Office hours are not on the website. Please call or message before you come.", "অফিসের সময় ওয়েবসাইটে দেওয়া নেই। আসার আগে কল বা মেসেজ করে নিন।"), [ask.address]),
    contact: () => reply(`${t("You can reach the office here:", "অফিসে যোগাযোগ করুন:")}\n${t("Phone and WhatsApp", "ফোন ও WhatsApp")}: ${phone}${s.email ? `\n${t("Email", "ইমেইল")}: ${s.email}` : ""}`, [{ ...whatsapp, label: "WhatsApp", href: whatsappLink(t("Assalamu alaikum. I have a question for Al Bayan Institute.", "আসসালামু আলাইকুম। আল বায়ান ইনস্টিটিউট সম্পর্কে একটি প্রশ্ন আছে।")) }, call, ...(/^https:\/\//.test(s.facebook || "") ? [{ label: "Facebook", href: s.facebook }] : [])], [ask.address, ask.courses]),
    password: () => office(t("Sign in with your Student ID (it starts with AB), not your mobile number. If you forgot your password, the office can set a new one for you. Please do not write your password here.", "মোবাইল নম্বর নয়, স্টুডেন্ট আইডি (AB দিয়ে শুরু) দিয়ে লগইন করুন। পাসওয়ার্ড ভুলে গেলে অফিস নতুন পাসওয়ার্ড দিতে পারবে। এখানে পাসওয়ার্ড লিখবেন না।"), []),
    portal: () => reply(t("Students see their videos, homework, attendance, results and fees in the student portal. Sign in with your Student ID and password. I can't see anyone's private records here. If you have no account, please ask the office.", "শিক্ষার্থীরা স্টুডেন্ট পোর্টালে ভিডিও, হোমওয়ার্ক, হাজিরা, রেজাল্ট ও ফি দেখতে পারে। স্টুডেন্ট আইডি ও পাসওয়ার্ড দিয়ে লগইন করুন। আমি কারও ব্যক্তিগত তথ্য দেখতে পাই না। অ্যাকাউন্ট না থাকলে অফিসে বলুন।"), [login, whatsapp], [t("I forgot my password", "পাসওয়ার্ড ভুলে গেছি")]),
    certificate: () => reply(t("The institute gives course certificates with a QR code. Anyone can scan it to open the certificate on this website. To ask about your own certificate, please message the office.", "ইনস্টিটিউট QR কোডসহ কোর্সের সার্টিফিকেট দেয়। কোডটি স্ক্যান করলে এই ওয়েবসাইটেই সার্টিফিকেট খোলে। নিজের সার্টিফিকেটের জন্য অফিসে মেসেজ দিন।"), [whatsapp], [ask.courses]),
    event: () => {
      const titles = (data.events || []).map((e) => `• ${e.title}`);
      return reply(titles.length ? `${t("Our latest events:", "আমাদের সাম্প্রতিক অনুষ্ঠান:")}\n${titles.join("\n")}` : t("You can see our events here.", "আমাদের অনুষ্ঠানগুলো এখানে দেখুন।"), [{ label: t("See events", "অনুষ্ঠান দেখুন"), to: "/events" }], [ask.courses]);
    },
    gallery: () => reply(t("Our photos are in the gallery.", "আমাদের ছবিগুলো গ্যালারিতে আছে।"), [{ label: t("Open the gallery", "গ্যালারি দেখুন"), to: "/gallery" }], [ask.courses]),
    job: () => office(t("Jobs are not listed on the website. Please message the office about teaching or working with us.", "ওয়েবসাইটে চাকরির তথ্য দেওয়া নেই। শিক্ষকতা বা কাজের বিষয়ে অফিসে মেসেজ দিন।"), [ask.contact]),
    faith: () => ({ ...islamicAnswer(subjects.map((x) => x.name), lang, question), context: { lang, courseId: context.courseId, topic: "faith" } }),
    about: () => reply(`${t("Alhamdulillah, Al Bayan Institute teaches the Arabic language and Islamic Shariah to children and adults, in structured courses and small batches. It also publishes the Qayedatul Bayan book series.", "আলহামদুলিল্লাহ, আল বায়ান ইনস্টিটিউট শিশু ও বড়দের আরবি ভাষা ও ইসলামী শরিয়াহ শেখায়, ছোট ব্যাচে ধাপে ধাপে। কায়েদাতুল বায়ান বইয়ের সিরিজও এখান থেকে প্রকাশিত হয়।")}`, [allCourses], [ask.courses, ask.address, ask.books]),
    bot: () => reply(t("I am Al Bayan's own website assistant, a computer program and not a person. I can tell you about courses, fees, batches, admission, books and orders. On Islam I say nothing from myself: I only show the Quran, authentic hadith and the words of scholars, with their sources.", "আমি আল বায়ানের নিজস্ব ওয়েবসাইট সহকারী, একটি কম্পিউটার প্রোগ্রাম, মানুষ নই। কোর্স, ফি, ব্যাচ, ভর্তি, বই ও অর্ডার সম্পর্কে জানাতে পারি। দ্বীনি বিষয়ে নিজে থেকে কিছু বলি না: শুধু কুরআন, সহিহ হাদিস ও আলেমদের কথা উৎসসহ দেখাই।"), [], [ask.courses, ask.admission, ask.books, ask.track]),
    howare: () => reply(t("Alhamdulillah. How can I help you?", "আলহামদুলিল্লাহ। আপনাকে কীভাবে সাহায্য করতে পারি?"), [], [ask.courses, ask.admission, ask.books]),
    thanks: () => reply(t("Barakallahu feek. Write any time you have a question.", "বারাকাল্লাহু ফীক। যেকোনো প্রশ্ন থাকলে লিখবেন।"), [], [ask.courses, ask.contact]),
    greet: () => reply(t("Wa alaikumus salam wa rahmatullah. How can I help you?", "ওয়া আলাইকুমুস সালাম ওয়া রাহমাতুল্লাহ। আপনাকে কীভাবে সাহায্য করতে পারি?"), [], [ask.courses, ask.admission, ask.books, ask.track]),
    unknown: () => office(t("I do not answer this by myself, because I can only speak about Al Bayan and show verified sources on Islam. Press the button to send your question to the office on WhatsApp.", "এটির উত্তর আমি নিজে থেকে দিচ্ছি না। আমি শুধু আল বায়ান সম্পর্কে বলতে পারি, আর দ্বীনি বিষয়ে যাচাই করা উৎস দেখাতে পারি। নিচের বাটনে চাপলে আপনার প্রশ্নটি WhatsApp-এ অফিসে পাঠাতে পারবেন।"), [ask.courses, ask.admission, ask.books]),
  };
  // `topic`, and whether the question was short and clear enough to need no help from Gemini.
  const sure = topic === "danger" || (topic !== "unknown" && !(topic === "faith" && !subjects.length) && tokens.length <= 4);
  return { ...answers[topic](), topic, sure };
}

/** The reply for what Gemini made of a question, already checked by the server. `own` is the built-in answer. */
export function fromGemini(result, own, question) {
  const { lang } = own.context;
  const t = (en, bn) => (lang === "bn" ? bn : en);
  if (result.kind === "islam") return { ...islamicAnswer(result.topics || [], lang, question, result.exact === true), context: { ...own.context, topic: "faith" } };
  if (result.kind !== "institute" || !result.reply) return null;
  const page = {
    courses: { label: t("See all courses", "সব কোর্স দেখুন"), to: "/courses" },
    order: { label: t("Order books", "বই অর্ডার করুন"), to: "/order" },
    track: { label: t("Track order", "অর্ডার ট্র্যাক"), to: "/track-order" },
  }[result.page];
  const ask = { label: t("Ask on WhatsApp", "WhatsApp-এ জিজ্ঞাসা করুন"), href: whatsappLink(question.trim()) };
  return { text: result.reply, links: page ? [page, ask] : [ask], more: own.more, context: own.context };
}

const STATUS = {
  New: ["We have received your order and are checking the payment.", "আপনার অর্ডার পেয়েছি, পেমেন্ট মিলিয়ে দেখা হচ্ছে।"],
  Confirmed: ["Your order is confirmed.", "আপনার অর্ডার নিশ্চিত হয়েছে।"],
  Packed: ["Your books are packed.", "আপনার বই প্যাক করা হয়েছে।"],
  Shipped: ["Your books are on the way.", "আপনার বই পাঠানো হয়েছে।"],
  Delivered: ["Your books have been delivered.", "আপনার বই পৌঁছে দেওয়া হয়েছে।"],
  Cancelled: ["This order was cancelled.", "অর্ডারটি বাতিল হয়েছে।"],
  Returned: ["This order was returned.", "অর্ডারটি ফেরত এসেছে।"],
};

// The answer after looking up an order: `orders` is null when the lookup failed.
export function describeOrders(orders, lang) {
  const { t, num, date } = tools(lang);
  const page = { label: t("Track order", "অর্ডার ট্র্যাক"), to: "/track-order" };
  const office = { label: "WhatsApp", href: whatsappLink(t("Assalamu alaikum. I need help with my book order.", "আসসালামু আলাইকুম। আমার বইয়ের অর্ডার নিয়ে সাহায্য দরকার।")) };
  if (!orders) return { text: t("I could not check the order just now. Please try again in a few minutes, or ask the office.", "এই মুহূর্তে অর্ডারটি দেখতে পারিনি। কয়েক মিনিট পর আবার চেষ্টা করুন, অথবা অফিসে জিজ্ঞাসা করুন।"), links: [page, office], more: [] };
  if (!orders.length) return { text: t("I found no order with that number. Please check it and write it again.", "এই নম্বরে কোনো অর্ডার পাইনি। নম্বরটি মিলিয়ে আবার লিখুন।"), links: [office], more: [] };
  const lines = orders.slice(0, 3).map((o) => {
    const ready = o.pickup && ["Packed", "Shipped"].includes(o.status);
    const [en, bn] = ready ? ["Your books are ready. You can collect them from the office.", "আপনার বই প্রস্তুত। অফিস থেকে নিতে পারেন।"] : STATUS[o.status] || [o.status, o.status];
    return [
      `${t("Order", "অর্ডার")} ${o.orderNo} (${date(o.createdAt)})`,
      (o.items || []).map((i) => `${i.title} × ${num(i.qty)}`).join(", "),
      t(en, bn),
      !o.pickup && o.status === "Shipped" && o.courier ? `${t("Courier", "কুরিয়ার")}: ${o.courier}${o.trackingNo ? ` (${o.trackingNo})` : ""}` : "",
    ].filter(Boolean).join("\n");
  });
  return { text: lines.join("\n\n"), links: [page, office], more: [] };
}
