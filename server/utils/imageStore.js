const path = require("path");
const StoredImage = require("../models/StoredImage");

const makeFilename = (file) =>
  Date.now() +
  "-" +
  Math.round(Math.random() * 1e9) +
  path.extname(file.originalname || "").toLowerCase();

// Multer storage that saves each uploaded picture in MongoDB instead of on disk.
// It gives back the same "filename" as before, so the saved links stay
// /uploads/<folder>/<filename> and nothing else in the app has to change.
class DatabaseImageStorage {
  constructor(folder) {
    this.folder = folder;
  }

  _handleFile(req, file, cb) {
    const chunks = [];
    let size = 0;
    file.stream.on("data", (chunk) => {
      chunks.push(chunk);
      size += chunk.length;
    });
    file.stream.on("error", cb);
    file.stream.on("end", async () => {
      try {
        const filename = makeFilename(file);
        const key = `${this.folder}/${filename}`;
        await StoredImage.create({
          key,
          contentType: file.mimetype,
          size,
          data: Buffer.concat(chunks, size),
        });
        cb(null, { filename, size, storedKey: key });
      } catch (error) {
        cb(error);
      }
    });
  }

  _removeFile(req, file, cb) {
    removeStoredImage(file).then(() => cb(null), cb);
  }
}

const removeStoredImage = async (file) => {
  if (file?.storedKey) await StoredImage.deleteOne({ key: file.storedKey });
};

// Frees the space of pictures that were replaced or deleted. Call it after the
// record is saved. Takes the saved links ("/uploads/..."); others are ignored.
const removeStoredUrls = async (...urls) => {
  const keys = urls
    .flat()
    .filter((u) => typeof u === "string" && u.startsWith("/uploads/"))
    .map((u) => u.slice("/uploads/".length));
  if (!keys.length) return;
  try {
    await StoredImage.deleteMany({ key: { $in: keys } });
  } catch (error) {
    // The record itself is already saved; a leftover picture only takes space.
    console.error("Could not remove old pictures:", error.message);
  }
};

// GET /uploads/<folder>/<filename>: send the picture from the database.
// Falls through to the old disk folder when it isn't there (pictures saved before this change).
const serveStoredImage = async (req, res, next) => {
  try {
    const key = `${req.params.folder}/${req.params.filename}`;
    const image = await StoredImage.findOne({ key }).lean();
    if (!image) return next();
    const raw = image.data;
    // .lean() gives a BSON Binary; take exactly its bytes.
    const data = Buffer.isBuffer(raw)
      ? raw
      : Buffer.from(raw.buffer.subarray(0, raw.position ?? raw.buffer.length));
    res.set("Content-Type", image.contentType);
    res.set("Content-Length", String(data.length));
    // File names are unique and never reused, so browsers may keep them.
    res.set("Cache-Control", "public, max-age=31536000, immutable");
    return res.send(data);
  } catch (error) {
    return next(error);
  }
};

module.exports = { DatabaseImageStorage, removeStoredImage, removeStoredUrls, serveStoredImage };
