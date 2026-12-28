// Load test harness: boots the real Express app against a real (ephemeral)
// MongoDB via mongodb-memory-server when available, else the MemoryStore
// fallback (reported in the output). Runs autocannon against:
//   1. GET /:code redirect, CACHE=on
//   2. GET /:code redirect, CACHE=off
//   3. POST /api/shorten create (rate limit raised for the test only)
// Raw JSON per run + summary are written to loadtest/.
const fs = require("fs");
const path = require("path");
const os = require("os");
const autocannon = require("autocannon");
const { createApp } = require("../server/app");
const { MongoStore, MemoryStore } = require("../server/store");
const { TtlCache } = require("../server/cache");
const { connectMongo } = require("../server/db");

const CONNECTIONS = 50;
const DURATION_S = 10;
const outDir = path.join(__dirname, "..", "loadtest");

async function boot(cacheEnabled) {
  let store, storeKind;
  if (global.__mongoUri) {
    await connectMongo(global.__mongoUri);
    store = new MongoStore(); storeKind = "mongodb-memory-server (real mongod, ephemeral)";
  } else {
    store = new MemoryStore(); storeKind = "MemoryStore fallback (no mongod available)";
  }
  const app = createApp({
    store,
    cache: new TtlCache({ enabled: cacheEnabled }),
    rateLimitMax: 1_000_000, // raised for load test only; production default is 10/min/IP
  });
  const server = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  return { server, storeKind, base: `http://127.0.0.1:${server.address().port}` };
}

function run(opts) {
  return new Promise((resolve, reject) => {
    autocannon({ connections: CONNECTIONS, duration: DURATION_S, ...opts }, (err, res) =>
      err ? reject(err) : resolve(res));
  });
}

function summarise(name, res) {
  return {
    name,
    requestsPerSecAvg: Math.round(res.requests.average),
    latencyMs: { p50: res.latency.p50, p99: res.latency.p99, avg: res.latency.average },
    totalRequests: res.requests.total,
    errors: res.errors,
    non2xx: res.non2xx,
    statusCodes: res.statusCodeStats,
  };
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  let mongod = null;
  try {
    const { MongoMemoryServer } = require("mongodb-memory-server");
    mongod = await MongoMemoryServer.create();
    global.__mongoUri = mongod.getUri();
    console.log("mongod: mongodb-memory-server started");
  } catch (e) {
    console.warn(`mongod unavailable, using MemoryStore fallback: ${e.message}`);
  }

  const results = [];
  let storeKind = "";

  for (const cacheEnabled of [true, false]) {
    const { server, base, storeKind: sk } = await boot(cacheEnabled);
    storeKind = sk;
    // Seed one link, warm the cache with one redirect when enabled.
    const code = cacheEnabled ? "loadtest-cache-on" : "loadtest-cache-off";
    await fetch(`${base}/api/shorten`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://example.com/landing", alias: code }),
    });
    await fetch(`${base}/${code}`, { redirect: "manual" });
    const name = `redirect-cache-${cacheEnabled ? "on" : "off"}`;
    console.log(`running ${name} ...`);
    const res = await run({ url: `${base}/${code}`, method: "GET" });
    fs.writeFileSync(path.join(outDir, `${name}.json`), JSON.stringify(res, null, 2));
    results.push(summarise(name, res));
    server.close();
  }

  {
    const { server, base } = await boot(true);
    console.log("running create ...");
    let i = 0;
    const res = await run({
      url: `${base}/api/shorten`, method: "POST",
      headers: { "content-type": "application/json" },
      // Unique alias per request so creates do not collide on the unique index.
      requests: [{ method: "POST", path: "/api/shorten",
        setupRequest: (req) => ({ ...req, body: JSON.stringify({ url: "https://example.com/x", alias: `lt-${process.pid}-${i++}` }) }) }],
    });
    fs.writeFileSync(path.join(outDir, "create.json"), JSON.stringify(res, null, 2));
    results.push(summarise("create", res));
    server.close();
  }

  const meta = {
    tool: "autocannon (npm)",
    connections: CONNECTIONS,
    durationSecondsPerRun: DURATION_S,
    machine: `${os.type()} ${os.release()} ${os.arch()}, ${os.cpus().length} vCPU (${os.cpus()[0].model}), Node ${process.version}, app+load generator on same VM, loopback`,
    store: storeKind,
    date: new Date().toISOString(),
    notes: "Click increment is awaited on both cache paths. Rate limit raised for load test only. Redirect target is a 302; autocannon does not follow it.",
  };
  fs.writeFileSync(path.join(outDir, "summary.json"), JSON.stringify({ meta, results }, null, 2));
  console.log(JSON.stringify({ meta, results }, null, 2));
  if (mongod) await mongod.stop();
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
