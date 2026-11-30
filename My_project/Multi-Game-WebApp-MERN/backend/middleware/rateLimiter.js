/**
 * Lightweight sliding-window in-memory rate limiter for Express routes.
 */
const createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 30, message = 'Too many requests, please try again later.' } = {}) => {
  const hits = new Map();

  // Periodic cleanup prevents unbounded memory growth over time
  const cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [key, timestamps] of hits.entries()) {
      const fresh = timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) hits.delete(key);
      else hits.set(key, fresh);
    }
  }, Math.max(windowMs, 60000));
  if (cleanupTimer.unref) cleanupTimer.unref();

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const cutoff = now - windowMs;
    const recent = (hits.get(key) || []).filter((t) => t > cutoff);

    if (recent.length >= max) {
      return res.status(429).json({ message });
    }

    recent.push(now);
    hits.set(key, recent);
    return next();
  };
};

module.exports = { createRateLimiter };
