import { lazy } from "react";

const KEY = "page-reloaded-at";
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

// A page that is downloaded when it is first opened. A failed download is tried
// once more. If it still fails, the site was probably updated while this tab was
// open (the old file is gone), so load the page again to get the new version: at
// most once a minute, so it can never loop. Otherwise PageError shows a message.
export default function lazyPage(load) {
  return lazy(() => load().catch(() => wait(1500).then(load)).catch((error) => {
    const last = Number(sessionStorage.getItem(KEY)) || 0;
    if (!navigator.onLine || Date.now() - last < 60000) throw error;
    sessionStorage.setItem(KEY, String(Date.now()));
    window.location.reload();
    return new Promise(() => {}); // keep the loading sign until the page reloads
  }));
}
