const path = require("path");
const fs = require("fs");
const express = require("express");
const { createApp } = require("./app");
const { MongoStore, MemoryStore } = require("./store");
const { connectMongo } = require("./db");

async function pickStore() {
  if (process.env.MONGODB_URI) {
    await connectMongo(process.env.MONGODB_URI);
    console.log("store: MongoDB (MONGODB_URI)");
    return new MongoStore();
  }
  // Local dev without a MongoDB: try an ephemeral in-memory mongod,
  // fall back to the non-persistent MemoryStore and say so loudly.
  try {
    const { MongoMemoryServer } = require("mongodb-memory-server");
    const mongod = await MongoMemoryServer.create();
    await connectMongo(mongod.getUri());
    console.log("store: mongodb-memory-server (ephemeral, local dev only)");
    return new MongoStore();
  } catch (e) {
    console.warn(`store: in-memory fallback, NOT persistent (${e.message})`);
    return new MemoryStore();
  }
}

async function main() {
  const store = await pickStore();
  const app = createApp({
    store,
    rateLimitMax: Number(process.env.RATE_LIMIT_MAX || 10),
    rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000),
  });
  const dist = path.join(__dirname, "..", "dist");
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get("/", (req, res) => res.sendFile(path.join(dist, "index.html")));
  }
  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => console.log(`listening on http://localhost:${port} (CACHE=${process.env.CACHE || "on"})`));
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
module.exports = { pickStore };
