export const SITE_NAME = "Al Bayan Institute";
export const SITE_URL = "https://www.albayaninstitute.com";

// Shown when a link is shared on Facebook, WhatsApp... (they need a full address).
export const SHARE_IMAGE = `${SITE_URL}/share.jpg`;

const API_BASE = import.meta.env.VITE_API_URL || "";

export const API_ORIGIN = API_BASE
  ? API_BASE.replace(/\/+$/, "").replace(/\/api$/, "")
  : "";

export function absoluteUrl(path) {
  if (!path) return "";
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
}