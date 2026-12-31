import { useEffect } from "react";
import { useSettings } from "../services/resources";

// The admin's "Website mode" switch (System Settings) picks which wording the
// public pages show: in person now and online soon, or a fully online institute.
const KEY = "siteOnline";

const remembered = () => {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
};

export function useSiteOnline() {
  const { data } = useSettings();
  // Until the settings arrive, use the last known state so the wording does not flicker.
  const online = data ? data.websiteOnline === true : remembered();
  useEffect(() => {
    if (!data) return;
    try { localStorage.setItem(KEY, online ? "1" : "0"); } catch { /* storage blocked */ }
  }, [data, online]);
  return online;
}

export const SITE_COPY = {
  offline: {
    label: "Fully online soon",
    seoTitle: "Al Bayan Institute, Sylhet — Learn Arabic and Islamic Shariah",
    seoDescription: "Al Bayan Institute, Subidbazar, Sylhet: Arabic language and Islamic Shariah courses for children and adults. Classes are in person now, with online admission and a student portal. Fully online soon.",
    heroEnd: "and Islamic Shariah",
    heroText: "Small-batch classes, in person in Subidbazar, Sylhet today. Soon the whole institute will be fully online, so you can study from wherever you are.",
    about: "Al Bayan Institute teaches the Arabic language and Islamic Shariah through structured courses. Each course runs in batches with a fixed schedule, so children and adults can learn step by step with a teacher who follows their progress. Classes are in person now, and the institute will soon be fully online.",
    howEyebrow: "How it works",
    howTitle: "In person today, fully online soon",
    howText: "You can already apply online and follow your progress online. Soon the classes will be online too.",
    lastStep: "Come to your classes, do the homework and see your results online.",
    portalEyebrow: "Student portal",
    contactText: "We would love to hear from you — for admission, information, or a visit.",
    addressLabel: "Address",
    footerTag: "Learn Arabic Language and Islamic Shariah",
    footerText: "Learn the Arabic language and Islamic Shariah in structured courses, for children and adults.",
    footerBadge: "Fully online soon",
    footerQuote: "Learn Arabic and Islamic Shariah",
    coursesTitle: "Courses",
    coursesDescription: "Arabic language and Islamic Shariah courses at Al Bayan Institute, Sylhet: open batches, schedules, fees and online admission.",
    coursesBadge: "Learn With Us",
    coursesText: "See open batches, class times and fees, then apply online. We will call you to confirm your seat. Classes are in person now and will soon be fully online.",
  },
  online: {
    label: "Online Institute",
    seoTitle: "Al Bayan Institute — Online Institute for Arabic and Islamic Shariah",
    seoDescription: "Al Bayan Institute is an online institute for the Arabic language and Islamic Shariah: courses for children and adults, online admission, lesson videos and a student portal. Based in Sylhet, Bangladesh.",
    heroEnd: "and Islamic Shariah online",
    heroText: "Study in small batches from wherever you are. Apply online, follow your lessons in your own student portal, and keep every result in one place.",
    about: "Al Bayan Institute is an online-based institute that teaches the Arabic language and Islamic Shariah through structured courses. Each course runs in batches with a fixed schedule, so children and adults can learn step by step from home with a teacher who follows their progress.",
    howEyebrow: "Online learning",
    howTitle: "From application to results, all online",
    howText: "Four steps take you from choosing a course to following your progress.",
    lastStep: "Follow your lessons, do the homework and see your results online.",
    portalEyebrow: "Your online campus",
    contactText: "We would love to hear from you — for admission or any question, wherever you live.",
    addressLabel: "Office",
    footerTag: "Online Institute",
    footerText: "Learn the Arabic language and Islamic Shariah online in structured courses, for children and adults.",
    footerBadge: "Learn from anywhere",
    footerQuote: "Learn Arabic and Islamic Shariah online",
    coursesTitle: "Online Courses",
    coursesDescription: "Arabic language and Islamic Shariah courses at Al Bayan Institute, an online institute: open batches, schedules, fees and online admission.",
    coursesBadge: "Online Institute",
    coursesText: "See open batches, class times and fees, then apply online from anywhere. We will call you to confirm your seat.",
  },
};

export function useSiteCopy() {
  return SITE_COPY[useSiteOnline() ? "online" : "offline"];
}
