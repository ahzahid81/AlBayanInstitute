const app = require("../server.js");
const connectDB = require("../config/db.js");

let ready;

const ensureReady = () => {
  if (!ready) {
    ready = connectDB().catch((error) => {
      ready = undefined;
      throw error;
    });
  }
  return ready;
};

module.exports = async (req, res) => {
  await ensureReady();
  return app(req, res);
};
