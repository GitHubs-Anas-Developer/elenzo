export const createAuthRateLimiter = ({
  limit,
  windowMs = 15 * 60 * 1000,
  now = () => Date.now(),
  maxTrackedClients = 10_000,
  message = "Too many authentication requests. Please try again shortly.",
} = {}) => {
  if (!Number.isInteger(limit) || limit < 1 || !Number.isInteger(windowMs) || windowMs < 1) {
    throw new Error("A positive request limit and window are required");
  }

  const buckets = new Map();

  return (req, res, next) => {
    const clientIp = req.ip || req.socket?.remoteAddress || "unknown";
    const key = `${clientIp}:${req.path}`;
    const currentTime = now();

    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= currentTime) {
      bucket = { count: 0, resetAt: currentTime + windowMs };
      buckets.set(key, bucket);
    }

    if (bucket.count >= limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((bucket.resetAt - currentTime) / 1000),
      );
      res.set("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        success: false,
        message,
      });
    }

    bucket.count += 1;

    if (buckets.size > maxTrackedClients) {
      for (const [id, activeBucket] of buckets) {
        if (activeBucket.resetAt <= currentTime) buckets.delete(id);
      }
      while (buckets.size > maxTrackedClients) {
        buckets.delete(buckets.keys().next().value);
      }
    }

    return next();
  };
};
