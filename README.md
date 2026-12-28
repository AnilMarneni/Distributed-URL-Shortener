# Shortlink — Distributed URL Shortener (MERN)

A URL shortener rebuilt on the MERN stack (MongoDB, Express, React, Node).
This branch (`mern-conversion`) holds the MERN version at the repo root;
the `main` branch holds the original Java/Spring Boot + PostgreSQL + Redis
version. Features carried over: Base62 short codes (same alphabet as the
Java `Base62Encoder`), cache-first redirects with database fallback, and
per-IP rate limiting on creation (10/min by default, as in the original).

**Live demo:** https://url-shortener-mern-five.vercel.app
(currently in labelled in-memory demo mode until `MONGODB_URI` is set —
see Deploy below).

## Architecture

```
React (Vite) ──► Express API ──► Mongoose ──► MongoDB
                    │  ▲
                    ▼  │ cache-first read (in-process TTL cache, CACHE=off to disable)
                 GET /:code ──► 302 redirect (+ awaited click increment)
```

- `server/app.js` — Express app factory (routes, validation, rate limiter).
- `server/store.js` — repository interface: `MongoStore` (production) and
  `MemoryStore` (explicit non-persistent fallback for local dev/tests/demo).
- `server/models/Url.js` — Mongoose model (`code` unique-indexed, `longUrl`,
  `clicks`, `createdAt`).
- `server/base62.js` — Base62 encode/decode + random 7-char code generation
  (collision-checked on insert, retried up to 5 times).
- `server/cache.js` — in-process TTL cache for code → URL. Single-instance;
  on serverless each instance has its own. No Redis dependency.
- `client/` — React + Vite UI: create a link (optional custom alias),
  copy it, and look up click stats.
- `api/index.js` — Vercel serverless entry wrapping the same Express app.
- `test/` — `node:test` suite (11 tests). `scripts/loadtest.js` — autocannon
  load test; results in `loadtest/RESULTS.md`.

## Run locally

```bash
npm install
npm run build        # builds the React frontend into dist/
npm start            # Express serves API + dist/ on PORT (default 3000)
```

Without `MONGODB_URI`, the server starts an ephemeral MongoDB via
mongodb-memory-server (dev dependency); if that binary is unavailable it
falls back to a non-persistent in-memory store and logs a warning.
For frontend development with hot reload: `npm start` in one terminal,
`npx vite` in another (proxies `/api` to port 3000).

```bash
npm test             # 11 tests: base62, create/redirect, alias conflicts,
                     # validation, 404s, stats increments, rate limiting,
                     # cache-off fallback
npm run loadtest     # autocannon: redirect cache on/off + create
```

## Environment variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `MONGODB_URI` | Production | — | MongoDB connection string (e.g. Atlas). Without it: ephemeral/demo mode. |
| `PORT` | No | `3000` | Listen port (self-hosted only; Vercel sets its own). |
| `CACHE` | No | `on` | `off` disables the redirect cache (used by the load test). |
| `RATE_LIMIT_MAX` | No | `10` | Creates allowed per IP per window. |
| `RATE_LIMIT_WINDOW_MS` | No | `60000` | Rate-limit window in ms. |

See `.env.example`. Never commit a real `.env`.

## API

| Method & path | Body / params | Response |
|---|---|---|
| `POST /api/shorten` | `{ "url": "https://…", "alias": "optional" }` | `201 { code, shortUrl, longUrl }`; `400` invalid URL/alias, `409` alias taken, `429` rate-limited |
| `GET /:code` | — | `302` redirect to the long URL (increments clicks); `404` unknown code |
| `GET /api/stats/:code` | — | `{ code, longUrl, clicks, createdAt }`; `404` unknown code |
| `GET /api/health` | — | `{ ok, mode, cache: { enabled, size, hits, misses } }` |

Aliases: 3–32 chars of `A–Z a–z 0–9 - _`, reserved words (`api`, `health`, …)
rejected. Generated codes are 7 Base62 chars.

## Load test

autocannon, 50 connections, 10 s per run, app + generator + real `mongod`
(mongodb-memory-server) on one 4-vCPU VM over loopback, 2026-12-28.
Full method and raw JSON in [`loadtest/RESULTS.md`](loadtest/RESULTS.md).

| Scenario | req/s | p50 | p99 | Errors |
|---|---|---|---|---|
| Redirect, cache on | 2,084 | 14 ms | 91 ms | 0 |
| Redirect, cache off | 1,476 | 22 ms | 92 ms | 0 |
| Create short URL | 2,397 | 17 ms | 65 ms | 0 |

The in-process cache raised redirect throughput ~41% in this setup; the
click increment is awaited on both paths, so this understates a
read-only cache. Local loopback numbers, not production capacity.

## Deploy (Vercel)

`vercel.json` is included: build command `npm run build`, output `dist/`,
rewrites send `/api/*` and `/:code` to the serverless function in
`api/index.js`; the React build is served statically.

1. Import this repo/branch into Vercel (framework preset: Vite or Other).
2. Set env vars in the Vercel project: **`MONGODB_URI`** (required for
   persistence — e.g. a free MongoDB Atlas cluster; allow access from
   `0.0.0.0/0` or Vercel's egress), optionally `CACHE`, `RATE_LIMIT_MAX`,
   `RATE_LIMIT_WINDOW_MS`.
3. Deploy. Without `MONGODB_URI` the deployment still runs in a clearly
   labelled in-memory demo mode (banner in the UI, `mode: "demo-in-memory"`
   from `/api/health`); links reset on cold start and are per-instance.

Self-hosting instead: `npm run build && MONGODB_URI=… PORT=3000 npm start`.
