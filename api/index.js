// Vercel serverless entry: the whole Express app as one function.
// vercel.json rewrites /api/* and /:code here; static files come from dist/.
// With MONGODB_URI set: persistent MongoDB. Without it: clearly-labelled
// in-memory demo mode (per-instance, links lost on cold start) so the
// deployment still runs end-to-end until Atlas is configured.
const { createApp } = require("../server/app");
const { MongoStore, MemoryStore } = require("../server/store");
const { connectMongo } = require("../server/db");

let app = null;
module.exports = async (req, res) => {
  if (!app) {
    const demo = !process.env.MONGODB_URI;
    if (!demo) await connectMongo(process.env.MONGODB_URI);
    app = createApp({
      store: demo ? new MemoryStore() : new MongoStore(),
      mode: demo ? "demo-in-memory" : "mongo",
      rateLimitMax: Number(process.env.RATE_LIMIT_MAX || 10),
      rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000),
    });
  } else if (process.env.MONGODB_URI) {
    await connectMongo(process.env.MONGODB_URI);
  }
  return app(req, res);
};
