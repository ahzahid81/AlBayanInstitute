import { SITE_URL } from "../seo/config";

// A4 landscape at 96 dpi.
export const CERT_W = 1123;
export const CERT_H = 794;

// The address in the QR code. Always the live website, so a certificate printed
// from any computer opens for everyone.
export const certificateUrl = (token) => `${SITE_URL}/certificate/${token}`;

// One certificate on each A4 landscape page.
export const CERT_PRINT_CSS = `
@page { size: A4 landscape; margin: 0; }
@media print {
  html, body { margin: 0; padding: 0; }
  .cert-sheet { width: 297mm; height: 209.8mm; overflow: hidden; break-after: page; break-inside: avoid; }
  .cert-sheet:last-child { break-after: auto; }
}`;
