/* eslint-disable no-console */
// Saves a full copy of the database (every collection, photos included) and
// then reads the copy back to check it.
//
//   node scripts/backupDatabase.js [folder]
//
// It only reads from the database. The address comes from server/.env.live, or
// else server/.env. The copy goes next to the project folder, in
// "Al-Bayan-Backups", because the code is public and the copy holds students'
// private details: never put it inside the project folder.
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const readline = require("readline");
const crypto = require("crypto");
const { once } = require("events");
const { finished } = require("stream/promises");
const { MongoClient, BSON } = require("mongodb");
const { databaseUri } = require("./liveDatabase");

const { EJSON } = BSON;
const REPO = path.resolve(__dirname, "..", "..");

const sha256 = async (file) => {
  const hash = crypto.createHash("sha256");
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
};

// One document per line, exact types kept (dates, ids, pictures).
const saveCollection = async (collection, file) => {
  const gzip = zlib.createGzip();
  const out = fs.createWriteStream(file, { flags: "wx" });
  gzip.on("error", (e) => out.destroy(e));
  gzip.pipe(out);
  let count = 0;
  for await (const doc of collection.find({}, { promoteValues: false, promoteLongs: false })) {
    if (!gzip.write(`${EJSON.stringify(doc, { relaxed: false })}\n`)) await once(gzip, "drain");
    count += 1;
  }
  gzip.end();
  await finished(out);
  return count;
};

const countSaved = async (file) => {
  const lines = readline.createInterface({ input: fs.createReadStream(file).pipe(zlib.createGunzip()), crlfDelay: Infinity });
  let count = 0;
  for await (const line of lines) {
    if (!line) continue;
    if (EJSON.parse(line, { relaxed: false })._id === undefined) throw new Error(`${path.basename(file)}: a saved record cannot be read`);
    count += 1;
  }
  return count;
};

(async () => {
  const parent = path.resolve(process.argv[2] || path.join(REPO, "..", "Al-Bayan-Backups"));
  const inside = path.relative(REPO, parent);
  if (!inside || (!inside.startsWith("..") && !path.isAbsolute(inside))) throw new Error("Choose a folder outside the project: the code is public.");

  const client = new MongoClient(databaseUri(), { serverSelectionTimeoutMS: 20000 });
  await client.connect();
  try {
    const db = client.db();
    const names = (await db.listCollections({ type: "collection" }).toArray()).map((c) => c.name).filter((n) => !n.startsWith("system.")).sort();
    if (!names.length) throw new Error(`The database "${db.databaseName}" is empty. Is the address right (with the database name)?`);

    const folder = path.join(parent, new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-"));
    fs.mkdirSync(folder, { recursive: true });
    const manifest = { database: db.databaseName, startedAt: new Date().toISOString(), verified: false, collections: [] };
    for (const name of names) {
      const file = `${encodeURIComponent(name)}.jsonl.gz`;
      const full = path.join(folder, file);
      const count = await saveCollection(db.collection(name), full);
      if ((await countSaved(full)) !== count) throw new Error(`${name}: the saved copy is not complete`);
      const indexes = (await db.collection(name).indexes()).filter((i) => i.name !== "_id_");
      manifest.collections.push({ name, file, count, sha256: await sha256(full), indexes });
      console.log(`${name}: ${count} saved and read back`);
    }
    manifest.verified = true;
    manifest.finishedAt = new Date().toISOString();
    fs.writeFileSync(path.join(folder, "manifest.json"), JSON.stringify(manifest, null, 2));
    console.log(`\nBackup complete: ${folder}`);
  } finally {
    await client.close();
  }
})().catch((e) => {
  console.error(`Backup failed: ${e.message}`);
  process.exit(1);
});
