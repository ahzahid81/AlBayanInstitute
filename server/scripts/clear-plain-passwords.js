// One-off clean-up: older versions stored staff and student passwords in plain text
// (field "plainPassword"). The app no longer reads or writes it. Run this once against
// your database to delete what is left:
//
//   node scripts/clear-plain-passwords.js
//
// It uses MONGODB_URI from server/.env and only removes that one field.
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const mongoose = require("mongoose");

(async () => {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set.");
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  for (const name of ["teachers", "students"]) {
    const r = await db.collection(name).updateMany({ plainPassword: { $exists: true } }, { $unset: { plainPassword: "" } });
    console.log(`${name}: cleared ${r.modifiedCount}`);
  }
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
