const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

// The database address for the backup and clean-up scripts. The live address
// has its own file (server/.env.live, never uploaded to GitHub), so running the
// website on this computer does not use the live database by accident.
const databaseUri = () => {
  for (const name of [".env.live", ".env"]) {
    const file = path.join(__dirname, "..", name);
    if (!fs.existsSync(file)) continue;
    const env = dotenv.parse(fs.readFileSync(file));
    const uri = env.MONGODB_URI || env.MONGO_URI;
    if (uri) return uri;
  }
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  throw new Error("No database address. Put MONGODB_URI=... in server/.env.live");
};

module.exports = { databaseUri };
