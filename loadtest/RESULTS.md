# Load test results

Run: 2026-12-28 (06:39 UTC), `npm run loadtest` (`scripts/loadtest.js`).

## Method

- Tool: autocannon (npm), 50 connections, 10 s per run, one run per scenario.
- Machine: this VM — Linux x64, 4 vCPU (AMD EPYC 9D25), Node v24.22.1.
  App, load generator and MongoDB all on the same VM over loopback, so
  absolute numbers are a local ceiling, not production capacity. The VM
  was shared with other work during the run.
- Store: real `mongod` 6.0.14 via mongodb-memory-server (ephemeral),
  Mongoose `MongoStore` — the same code path as production with
  `MONGODB_URI` set. Not the in-memory fallback.
- Redirect runs hit one seeded code; cache-on run was warmed with one
  redirect first. The click-count increment (`$inc`) is awaited on both
  cache paths, so the cache only saves the read query — the comparison
  is honest but conservative.
- Create run posts a unique alias per request (no unique-index collisions).
- Rate limit raised to 1,000,000/window for the load test only
  (production default: 10 creates/min/IP).
- Autocannon does not follow the 302, so redirect "non-2xx" counts are
  all expected 302s; errors were 0 in every run.

## Numbers

| Scenario | req/s (avg) | p50 latency | p99 latency | avg latency | Requests | Errors |
|---|---|---|---|---|---|---|
| `GET /:code` redirect, cache **on** | 2,084 | 14 ms | 91 ms | 23.5 ms | 20,837 | 0 |
| `GET /:code` redirect, cache **off** | 1,476 | 22 ms | 92 ms | 33.4 ms | 14,759 | 0 |
| `POST /api/shorten` create | 2,397 | 17 ms | 65 ms | 20.4 ms | 23,963 | 0 |

Cache effect on redirects: **+41% throughput** (2,084 vs 1,476 req/s),
p50 latency 14 ms vs 22 ms. p99 was unchanged (~91–92 ms), likely bound
by the awaited click-increment write and shared-VM contention.

Raw autocannon JSON: `redirect-cache-on.json`, `redirect-cache-off.json`,
`create.json`, plus `summary.json` in this folder.
