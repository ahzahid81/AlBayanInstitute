/* global process */
// Vercel function behind /admission/<course id> (see the rewrite in vercel.json).
// Facebook and WhatsApp do not run the website's JavaScript, so this puts the course's
// name and picture into the page before sending it. Visitors get the same page.
const API = (process.env.VITE_API_URL || "https://server-taupe-delta-62.vercel.app/api").replace(/\/+$/, "");
const PREVIEW_BOTS = /facebookexternalhit|facebot|meta-external|whatsapp|twitterbot|telegrambot|linkedinbot|slackbot|discordbot|viber|googlebot|bingbot/i;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const getCourse = async (id, wait) => {
  try {
    const res = await fetch(`${API}/courses/${id}`, { signal: AbortSignal.timeout(wait) });
    const course = res.ok ? await res.json() : null;
    return course?.name && course.isPublic !== false && course.status !== "Archived" ? course : null;
  } catch {
    return null;
  }
};

export const withCourse = (html, course, site) => {
  const title = `${course.nameBn ? `${course.nameBn} | ` : ""}${course.name}: ভর্তি ফরম / Admission form`;
  const about = String(course.description || "").replace(/\s+/g, " ").trim();
  const description = `${about ? `${about.length > 160 ? `${about.slice(0, 157)}...` : about} ` : ""}অনলাইনে ভর্তির আবেদন করুন। Apply online at Al Bayan Institute, Subidbazar, Sylhet.`;
  const thumb = course.thumbnail || "";
  const image = /^https?:/.test(thumb) ? thumb : thumb.startsWith("/uploads") ? API.replace(/\/api$/, "") + thumb : `${site}/share.jpg`;
  const url = `${site}/admission/${course._id}`;
  const tags = [
    `<title>${esc(title)}</title>`,
    `<link rel="canonical" href="${esc(url)}" />`,
    ...Object.entries({ description, "twitter:card": "summary_large_image", "twitter:title": title, "twitter:description": description, "twitter:image": image })
      .map(([k, v]) => `<meta name="${k}" content="${esc(v)}" />`),
    ...Object.entries({ "og:type": "website", "og:site_name": "Al Bayan Institute", "og:url": url, "og:title": title, "og:description": description, "og:image": image, "og:image:alt": course.name })
      .map(([k, v]) => `<meta property="${k}" content="${esc(v)}" />`),
  ].join("\n    ");
  return html
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta\s+(?:name|property)="(?:description|og:[^"]*|twitter:[^"]*)"[^>]*>\s*/g, "")
    .replace("</head>", () => `  ${tags}\n  </head>`);
};

export default async function handler(req, res) {
  const id = String(req.query.id || "");
  const site = `https://${req.headers["x-forwarded-host"] || req.headers.host}`;
  const validId = /^[a-f\d]{24}$/i.test(id);
  // A preview needs the course, so it may wait for a sleeping server; people should not.
  const wait = PREVIEW_BOTS.test(req.headers["user-agent"] || "") ? 8000 : 1000;
  try {
    const [page, course] = await Promise.all([
      fetch(`${site}/index.html`, { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.text() : "")),
      validId ? getCourse(id, wait) : null,
    ]);
    if (!page.includes('id="root"')) throw new Error("The website page could not be read");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", course ? "public, max-age=0, s-maxage=300, stale-while-revalidate=3600" : "no-store");
    res.status(200).send(course ? withCourse(page, course, site) : page);
  } catch (error) {
    console.error("admission page:", error.message);
    // Still let the person apply: the Enroll window on the courses page.
    res.setHeader("Cache-Control", "no-store");
    res.redirect(302, validId ? `/courses?apply=${id}` : "/courses");
  }
}
