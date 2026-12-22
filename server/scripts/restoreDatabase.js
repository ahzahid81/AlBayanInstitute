/* eslint-disable no-console */
// Puts a backup made by backupDatabase.js into an EMPTY database.
//
//   RESTORE_URI="mongodb+srv://.../new-database" node scripts/restoreDatabase.js <backup folder>
//
// It refuses a database that already has data, so it can never overwrite the
// live one. After a loss: restore into a new database, check it, then change
// MONGODB_URI on the server to the new address.
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const readline = require("readline");
const { MongoClient, BSON } = require("mongodb");

const { EJSON } = BSON;

(async () => {
  const folder = process.argv[2];
  const uri = process.env.RESTORE_URI;
  if (!folder || !uri) throw new Error("Give the backup folder, and the new empty database's address in RESTORE_URI.");
  const manifest = JSON.parse(fs.readFileSync(path.join(folder, "manifest.json"), "utf8"));
  if (!manifest.verified) throw new Error("This backup was not finished.");

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 20000 });
  await client.connect();
  try {
    const db = client.db();
    if ((await db.listCollections().toArray()).length) throw new Error(`The database "${db.databaseName}" is not empty. Nothing was changed.`);
    for (const c of manifest.collections) {
      const target = await db.createCollection(c.name);
      const lines = readline.createInterface({ input: fs.createReadStream(path.join(folder, c.file)).pipe(zlib.createGunzip()), crlfDelay: Infinity });
      let batch = [];
      let size = 0;
      let count = 0;
      const flush = async () => {
        if (batch.length) await target.insertMany(batch);
        count += batch.length;
        batch = [];
        size = 0;
      };
      for await (const line of lines) {
        if (!line) continue;
        batch.push(EJSON.parse(line, { relaxed: false }));
        size += line.length;
        if (batch.length >= 500 || size > 20e6) await flush();
      }
      await flush();
      if (count !== c.count) throw new Error(`${c.name}: ${count} of ${c.count} restored`);
      // eslint-disable-next-line no-unused-vars
      for (const { v, ns, key, ...options } of c.indexes) await target.createIndex(key, options);
      console.log(`${c.name}: ${count} restored`);
    }
    console.log("\nRestore complete.");
  } finally {
    await client.close();
  }
})().catch((e) => {
  console.error(`Restore failed: ${e.message}`);
  process.exit(1);
});
