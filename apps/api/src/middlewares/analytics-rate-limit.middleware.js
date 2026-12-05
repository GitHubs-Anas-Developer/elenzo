const buckets = new Map();

export const createAnalyticsRateLimiter = ({
  limit = 60,
  windowMs = 60_000,
  now = Date.now,
} = {}) => (req, res, next) => {
  const timestamp = now();
  const key = req.ip || req.socket?.remoteAddress || "unknown";
  let bucket = buckets.get(key);

  if (!bucket || timestamp >= bucket.resetAt) {
    bucket = { count: 0, resetAt: timestamp + windowMs };
    buckets.set(key, bucket);
  }

  bucket.count += 1;
  res.set("RateLimit-Limit", String(limit));
  res.set("RateLimit-Remaining", String(Math.max(0, limit - bucket.count)));

  if (bucket.count > limit) {
    res.set("Retry-After", String(Math.ceil((bucket.resetAt - timestamp) / 1000)));
    return res.status(429).json({
      success: false,
      message: "Analytics request limit exceeded",
    });
  }

  if (buckets.size > 10_000) {
    for (const [bucketKey, value] of buckets) {
      if (timestamp >= value.resetAt) buckets.delete(bucketKey);
    }
    while (buckets.size > 10_000) {
      buckets.delete(buckets.keys().next().value);
    }
  }

  next();
};

export const analyticsRateLimit = createAnalyticsRateLimiter();
