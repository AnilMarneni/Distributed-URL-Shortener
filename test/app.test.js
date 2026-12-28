const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../server/app");
const { MemoryStore } = require("../server/store");
const { TtlCache } = require("../server/cache");
const { encode, decode, randomCode, CHARSET } = require("../server/base62");

let server, base;
before(async () => {
  const app = createApp({ store: new MemoryStore(), cache: new TtlCache({ enabled: true }), rateLimitMax: 1000 });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function shorten(body) {
  const res = await fetch(`${base}/api/shorten`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}

test("base62 encode/decode round-trips and matches Java charset", () => {
  assert.equal(CHARSET, "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz");
  assert.equal(encode(0), "0");
  assert.equal(encode(61), "z");
  assert.equal(encode(62), "10");
  for (const n of [1, 12345, 987654321]) assert.equal(decode(encode(n)), n);
  assert.throws(() => decode("a!b"));
});

test("randomCode returns 7 base62 chars", () => {
  for (let i = 0; i < 50; i++) assert.match(randomCode(), /^[0-9A-Za-z]{7}$/);
});

test("create with generated code, then redirect 302 to long URL", async () => {
  const { status, data } = await shorten({ url: "https://example.com/some/long/path" });
  assert.equal(status, 201);
  assert.match(data.code, /^[0-9A-Za-z]{7}$/);
  const res = await fetch(`${base}/${data.code}`, { redirect: "manual" });
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("location"), "https://example.com/some/long/path");
});

test("create with custom alias works", async () => {
  const { status, data } = await shorten({ url: "https://example.org/", alias: "my-link_1" });
  assert.equal(status, 201);
  assert.equal(data.code, "my-link_1");
});

test("duplicate alias is rejected with 409", async () => {
  await shorten({ url: "https://example.org/a", alias: "taken-alias" });
  const { status } = await shorten({ url: "https://example.org/b", alias: "taken-alias" });
  assert.equal(status, 409);
});

test("invalid URL and invalid alias are rejected with 400", async () => {
  assert.equal((await shorten({ url: "not a url" })).status, 400);
  assert.equal((await shorten({ url: "ftp://example.com" })).status, 400);
  assert.equal((await shorten({ url: "https://example.com", alias: "ab" })).status, 400);
  assert.equal((await shorten({ url: "https://example.com", alias: "bad alias!" })).status, 400);
  assert.equal((await shorten({ url: "https://example.com", alias: "api" })).status, 400);
});

test("unknown code returns 404 for redirect and stats", async () => {
  assert.equal((await fetch(`${base}/nope404`, { redirect: "manual" })).status, 404);
  assert.equal((await fetch(`${base}/api/stats/nope404`)).status, 404);
});

test("stats click count increments per redirect", async () => {
  const { data } = await shorten({ url: "https://example.net/clicks", alias: "click-test" });
  for (let i = 0; i < 3; i++) await fetch(`${base}/${data.code}`, { redirect: "manual" });
  const stats = await (await fetch(`${base}/api/stats/${data.code}`)).json();
  assert.equal(stats.clicks, 3);
  assert.equal(stats.longUrl, "https://example.net/clicks");
});

test("health endpoint reports ok and cache stats", async () => {
  const data = await (await fetch(`${base}/api/health`)).json();
  assert.equal(data.ok, true);
  assert.equal(data.cache.enabled, true);
});

test("rate limit returns 429 after the configured max", async () => {
  const app = createApp({ store: new MemoryStore(), rateLimitMax: 3, rateLimitWindowMs: 60_000 });
  const srv = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const b = `http://127.0.0.1:${srv.address().port}`;
  const post = () => fetch(`${b}/api/shorten`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: "https://example.com/" }),
  }).then((r) => r.status);
  assert.equal(await post(), 201);
  assert.equal(await post(), 201);
  assert.equal(await post(), 201);
  assert.equal(await post(), 429);
  srv.close();
});

test("cache-off mode still redirects correctly (DB/store fallback)", async () => {
  const app = createApp({ store: new MemoryStore(), cache: new TtlCache({ enabled: false }), rateLimitMax: 1000 });
  const srv = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const b = `http://127.0.0.1:${srv.address().port}`;
  const created = await (await fetch(`${b}/api/shorten`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: "https://example.com/nocache", alias: "nocache1" }),
  })).json();
  const res = await fetch(`${b}/${created.code}`, { redirect: "manual" });
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("location"), "https://example.com/nocache");
  srv.close();
});
