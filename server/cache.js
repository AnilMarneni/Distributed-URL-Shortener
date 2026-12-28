// Tiny in-process TTL cache for code -> longUrl, so redirect load tests
// can compare cache on vs off honestly (CACHE=off disables it).
// Single-instance only; on serverless each instance has its own cache.
class TtlCache {
  constructor({ enabled = true, ttlMs = 5 * 60 * 1000, max = 10000 } = {}) {
    this.enabled = enabled; this.ttlMs = ttlMs; this.max = max;
    this.map = new Map(); this.hits = 0; this.misses = 0;
  }
  get(key) {
    if (!this.enabled) return undefined;
    const e = this.map.get(key);
    if (!e) { this.misses++; return undefined; }
    if (Date.now() > e.exp) { this.map.delete(key); this.misses++; return undefined; }
    this.hits++; return e.value;
  }
  set(key, value) {
    if (!this.enabled) return;
    if (this.map.size >= this.max) this.map.delete(this.map.keys().next().value);
    this.map.set(key, { value, exp: Date.now() + this.ttlMs });
  }
  stats() { return { enabled: this.enabled, size: this.map.size, hits: this.hits, misses: this.misses }; }
}
module.exports = { TtlCache };
