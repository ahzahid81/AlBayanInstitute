import { useLayoutEffect, useRef, useState } from "react";
import BatchCertificate from "./BatchCertificate";
import { CERT_W, CERT_H } from "../lib/certificate";

// The certificate scaled to the space it has. sheetRef points at the full-size
// drawing, for printing and for saving as a picture.
export default function CertificatePreview({ c, sheetRef }) {
  const box = useRef(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    const fit = () => setScale(Math.min(1, (el.clientWidth || CERT_W) / CERT_W));
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className="w-full">
      <div className="mx-auto overflow-hidden rounded-sm shadow-2xl" style={{ width: CERT_W * scale, height: CERT_H * scale }}>
        <div style={{ width: CERT_W, transform: `scale(${scale})`, transformOrigin: "top left" }}>
          <div ref={sheetRef}><div className="cert-sheet"><BatchCertificate c={c} /></div></div>
        </div>
      </div>
    </div>
  );
}
