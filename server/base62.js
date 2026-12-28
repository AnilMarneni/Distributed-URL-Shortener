const crypto = require("crypto");
const CHARSET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

// Same alphabet/order as the original Java Base62Encoder.
function encode(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error("encode expects a non-negative integer");
  if (value === 0) return "0";
  let out = "";
  let n = value;
  while (n > 0) { out = CHARSET[n % 62] + out; n = Math.floor(n / 62); }
  return out;
}

function decode(code) {
  let n = 0;
  for (const ch of code) {
    const i = CHARSET.indexOf(ch);
    if (i === -1) throw new Error(`invalid base62 character: ${ch}`);
    n = n * 62 + i;
  }
  return n;
}

// Random 7-char code (~62^7 = 3.5e12 possibilities); collisions are
// detected on insert and retried by the caller.
function randomCode(length = 7) {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += CHARSET[bytes[i] % 62];
  return out;
}

module.exports = { CHARSET, encode, decode, randomCode };
