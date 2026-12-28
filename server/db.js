const mongoose = require("mongoose");

// Connect once and reuse (important on serverless warm starts).
let pending = null;
async function connectMongo(uri) {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!pending) pending = mongoose.connect(uri, { maxPoolSize: 10 });
  await pending;
  return mongoose.connection;
}
module.exports = { connectMongo };
