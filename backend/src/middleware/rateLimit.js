const { HttpError } = require('../utils/errors');

// Pembatas laju request sederhana di memori per IP/rute untuk mencegah brute-force dan spam.
function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 30, pesan = 'Terlalu banyak permintaan, coba lagi beberapa saat' } = {}) {
  const hits = new Map();

  return (req, res, next) => {
    if (process.env.NODE_ENV === 'test' && req.headers['x-test-rate-limit'] !== '1') {
      return next();
    }
    const now = Date.now();
    // Bersihkan entri kedaluwarsa secara berkala agar memori tidak membengkak.
    if (hits.size > 1000) {
      for (const [k, v] of hits.entries()) {
        if (v.resetAt <= now) hits.delete(k);
      }
    }
    const key = `${req.ip || 'unknown'}:${req.baseUrl}${req.path}`;
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - entry.count)));
    if (entry.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      return next(new HttpError(429, pesan, 'TERLALU_BANYAK_PERMINTAAN'));
    }
    next();
  };
}

module.exports = { createRateLimiter };
