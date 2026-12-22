/* eslint-disable no-console */
require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Teacher = require("../models/Teacher");

const main = async () => {
  const name = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error("ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD are required");
  }

  let uri = process.env.MONGODB_URI || process.env.MONGO_URI || "";
  if (!uri) throw new Error("MONGODB_URI or MONGO_URI is required");
  if (!/retryWrites=/.test(uri)) {
    uri += (uri.includes("?") ? "&" : "?") + "retryWrites=false";
  }

  await mongoose.connect(uri);

  const hashedPassword = await bcrypt.hash(password, 10);

  const admin = await Teacher.findOneAndUpdate(
    { email },
    {
      $set: {
        name,
        email,
        password: hashedPassword,
        role: "admin",
      },
      $unset: { plainPassword: "" }, // left by older versions
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log(
    JSON.stringify({
      id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    })
  );

  await mongoose.disconnect();
};

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
