const express = require("express");
const { randomCode } = require("./base62");
const { TtlCache } = require("./cache");
const { DuplicateCodeError } = require("./store");

const RESERVED = new Set(["api", "health", "favicon.ico", "robots.txt", "assets", "index.html"]);
const ALIAS_RE = /^[A-Za-z0-9_-]{3,32}$/;

function isValidHttpUrl(s) {
  if (typeof s !== "string" || s.length > 2048) return false;
  try { const u = new URL(s); return u.protocol === "http:" || u.protocol === "https:"; }
  catch { return false; }
}

// Fixed-window per-IP limiter (in-process). Defaults mirror the Java
// version: 10 creates per 60s per IP. Configurable for load tests.
function rateLimiter({ max, windowMs }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || "unknown";
    let e = hits.get(key);
    if (!e || now > e.reset) { e = { count: 0, reset: now + windowMs }; hits.set(key, e); }
    e.count++;
    if (e.count > max) {
      res.set("Retry-After", String(Math.ceil((e.reset - now) / 1000)));
      return res.status(429).json({ error: "Rate limit exceeded. Try again in a minute." });
    }
    next();
  };
}

function createApp({ store, cache, rateLimitMax = 10, rateLimitWindowMs = 60_000, mode = "mongo" } = {}) {
  if (!store) throw new Error("createApp requires a store");
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", true);
  app.use(express.json({ limit: "16kb" }));
  const urlCache = cache || new TtlCache({ enabled: process.env.CACHE !== "off" });
  app.locals.cache = urlCache;

  app.get("/api/health", (req, res) => res.json({ ok: true, mode, cache: urlCache.stats() }));

  app.post("/api/shorten", rateLimiter({ max: rateLimitMax, windowMs: rateLimitWindowMs }), async (req, res) => {
    const { url, alias } = req.body || {};
    if (!isValidHttpUrl(url)) return res.status(400).json({ error: "url must be a valid http(s) URL" });
    if (alias !== undefined && alias !== "") {
      if (!ALIAS_RE.test(alias) || RESERVED.has(alias.toLowerCase()))
        return res.status(400).json({ error: "alias must be 3-32 chars of A-Z, a-z, 0-9, - or _ and not reserved" });
      try {
        const doc = await store.create({ code: alias, longUrl: url });
        urlCache.set(doc.code, doc.longUrl);
        return res.status(201).json({ code: doc.code, shortUrl: `${req.protocol}://${req.get("host")}/${doc.code}`, longUrl: doc.longUrl });
      } catch (e) {
        if (e instanceof DuplicateCodeError) return res.status(409).json({ error: "alias already taken" });
        throw e;
      }
    }
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = randomCode(7);
      try {
        const doc = await store.create({ code, longUrl: url });
        urlCache.set(doc.code, doc.longUrl);
        return res.status(201).json({ code: doc.code, shortUrl: `${req.protocol}://${req.get("host")}/${doc.code}`, longUrl: doc.longUrl });
      } catch (e) {
        if (!(e instanceof DuplicateCodeError)) throw e;
      }
    }
    return res.status(500).json({ error: "could not generate a unique code, retry" });
  });

  app.get("/api/stats/:code", async (req, res) => {
    const doc = await store.findByCode(req.params.code);
    if (!doc) return res.status(404).json({ error: "not found" });
    res.json({ code: doc.code, longUrl: doc.longUrl, clicks: doc.clicks, createdAt: doc.createdAt });
  });

  // Redirect. Cache-first read (when enabled), DB fallback; the click
  // increment is awaited on both paths so cache comparisons stay honest.
  app.get("/:code([A-Za-z0-9_-]+)", async (req, res) => {
    const { code } = req.params;
    let longUrl = urlCache.get(code);
    if (!longUrl) {
      const doc = await store.findByCode(code);
      if (!doc) return res.status(404).json({ error: "not found" });
      longUrl = doc.longUrl;
      urlCache.set(code, longUrl);
    }
    await store.incrementClicks(code);
    res.redirect(302, longUrl);
  });

  app.use((err, req, res, next) => {
    if (err && err.type === "entity.parse.failed") return res.status(400).json({ error: "invalid JSON" });
    console.error(err);
    res.status(500).json({ error: "internal error" });
  });
  return app;
}

module.exports = { createApp, isValidHttpUrl };
