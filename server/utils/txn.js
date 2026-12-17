const mongoose = require("mongoose");

// Run fn(session) inside a transaction when the database supports it
// (Atlas / replica set). A standalone local MongoDB has no transactions,
// so fn runs with session = null there.
const supportsTxn = () => {
  const type = mongoose.connection?.client?.topology?.description?.type || "";
  return /ReplicaSet|Sharded|LoadBalanced/i.test(type);
};

const runInTxn = async (fn) => {
  if (!supportsTxn()) return fn(null);
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    session.endSession();
  }
};

module.exports = { runInTxn, supportsTxn };
