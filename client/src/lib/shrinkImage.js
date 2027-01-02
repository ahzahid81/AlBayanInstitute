// Photos are kept in the database, which has limited space. Every photo is made
// smaller in the browser just before it is uploaded: a phone photo of 3-5 MB
// becomes a few hundred KB at most and looks the same on the website.
const SIZES = { photo: 1600, thumbnail: 1600, morePhotos: 1600, cover: 1000 };
const STUDENT_SIZE = 600;
const QUALITY = 0.82;

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Cannot read the picture")); };
    img.src = url;
  });

const toBlob = (canvas, type) => new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));

export async function shrinkImage(file, maxSide, type = "image/webp") {
  try {
    const { img, url } = await loadImage(file);
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);

    let blob = type === "image/webp" ? await toBlob(canvas, type) : null;
    if (blob?.type !== "image/webp") {
      // JPEG was asked for, or an older iPhone that cannot make WebP. JPEG has no see-through parts, so put white behind.
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      blob = await toBlob(canvas, "image/jpeg");
    }
    if (!blob || blob.size >= file.size) return file;
    const ext = blob.type === "image/webp" ? ".webp" : ".jpg";
    return new File([blob], file.name.replace(/\.[^.]*$/, "") + ext, { type: blob.type });
  } catch {
    return file; // the server still checks the type and size
  }
}

// Axios request step: shrinks every picture in a form, leaves everything else alone.
export async function shrinkFormImages(config) {
  if (!(config.data instanceof FormData)) return config;
  const entries = [...config.data.entries()];
  if (!entries.some(([, v]) => v instanceof File && v.type.startsWith("image/"))) return config;
  // Course pictures are also the Facebook / WhatsApp link preview, where JPEG is the safe choice.
  const type = /^\/?courses\b/.test(config.url || "") ? "image/jpeg" : "image/webp";
  const isStudent = /student/.test(config.url || "");
  const form = new FormData();
  // One at a time, so a phone does not run out of memory with many photos.
  for (const [key, value] of entries) {
    const isImage = value instanceof File && value.type.startsWith("image/");
    form.append(key, isImage ? await shrinkImage(value, isStudent ? STUDENT_SIZE : SIZES[key] || 1600, type) : value);
  }
  config.data = form;
  return config;
}
