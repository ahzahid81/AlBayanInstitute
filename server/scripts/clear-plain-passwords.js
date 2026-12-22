/* eslint-disable no-console */
// One-off clean-up: older versions stored staff and student passwords in plain text
// (field "plainPassword"). The app no longer reads or writes it. Make a backup first
// (scripts/backupDatabase.js), then:
//
//   node scripts/clear-plain-passwords.js --check   counts them, changes nothing
//   node scripts/clear-plain-passwords.js           deletes that one field
//
// Sign-in uses the separate "password" field (scrambled), which is not touched. An
// account without a proper one could not sign in before either; it is reported and
// left as it is. The address comes from server/.env.live, or else server/.env.
const { MongoClient } = require("mongodb");
const { databaseUri } = require("./liveDatabase");

const checkOnly = process.argv.includes("--check");
const SCRAMBLED = /^\$2[aby]\$\d\d\$.{53}$/;

(async () => {
  const client = new MongoClient(databaseUri(), { serverSelectionTimeoutMS: 20000 });
  await client.connect();
  try {
    const db = client.db();
    for (const name of ["teachers", "students"]) {
      const c = db.collection(name);
      const total = await c.countDocuments();
      const readable = await c.countDocuments({ plainPassword: { $exists: true } });
      const safe = { plainPassword: { $exists: true }, password: SCRAMBLED };
      const canClear = await c.countDocuments(safe);
      console.log(`${name}: ${total} accounts, ${readable} with a readable password, ${readable - canClear} of those without a proper sign-in password`);
      if (checkOnly) continue;
      const r = await c.updateMany(safe, { $unset: { plainPassword: "" } });
      console.log(`${name}: cleared ${r.modifiedCount}, left ${await c.countDocuments({ plainPassword: { $exists: true } })}`);
    }
  } finally {
    await client.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
