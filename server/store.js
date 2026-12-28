// Repository interface used by the API: create / findByCode / incrementClicks.
// MongoStore is the production path (Mongoose). MemoryStore is an explicit
// fallback for local dev/tests when no MongoDB is reachable; it is NOT
// persistent and is never used when MONGODB_URI is set.
const Url = require("./models/Url");

class DuplicateCodeError extends Error {
  constructor(code) { super(`code already exists: ${code}`); this.code = "DUPLICATE_CODE"; }
}

class MongoStore {
  async create({ code, longUrl }) {
    try {
      const doc = await Url.create({ code, longUrl });
      return { code: doc.code, longUrl: doc.longUrl, clicks: doc.clicks, createdAt: doc.createdAt };
    } catch (e) {
      if (e && e.code === 11000) throw new DuplicateCodeError(code);
      throw e;
    }
  }
  async findByCode(code) {
    const doc = await Url.findOne({ code }).lean();
    return doc ? { code: doc.code, longUrl: doc.longUrl, clicks: doc.clicks, createdAt: doc.createdAt } : null;
  }
  async incrementClicks(code) {
    await Url.updateOne({ code }, { $inc: { clicks: 1 } });
  }
}

class MemoryStore {
  constructor() { this.map = new Map(); }
  async create({ code, longUrl }) {
    if (this.map.has(code)) throw new DuplicateCodeError(code);
    const doc = { code, longUrl, clicks: 0, createdAt: new Date() };
    this.map.set(code, doc);
    return { ...doc };
  }
  async findByCode(code) {
    const doc = this.map.get(code);
    return doc ? { ...doc } : null;
  }
  async incrementClicks(code) {
    const doc = this.map.get(code);
    if (doc) doc.clicks++;
  }
}

module.exports = { MongoStore, MemoryStore, DuplicateCodeError };
