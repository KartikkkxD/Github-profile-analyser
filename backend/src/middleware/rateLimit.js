// Tiny per-IP token bucket. Plenty for dev/demo.
const buckets = new Map();

export function rateLimit({ windowMs = 60_000, max = 30 } = {}) {
  return function (req, res, next) {
    const ip = req.ip || "local";
    const now = Date.now();
    let b = buckets.get(ip);
    if (!b || now - b.start > windowMs) {
      b = { start: now, count: 0 };
      buckets.set(ip, b);
    }
    b.count += 1;
    if (b.count > max) {
      return res.status(429).json({ error: "rate_limited", retryAfterMs: windowMs - (now - b.start) });
    }
    next();
  };
}
