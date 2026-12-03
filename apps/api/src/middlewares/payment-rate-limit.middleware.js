export const createUserRateLimiter = ({
  limit,
  windowMs = 60_000,
  now = () => Date.now(),
  maxTrackedUsers = 10_000,
} = {}) => {
  if (!Number.isInteger(limit) || limit < 1 || !Number.isInteger(windowMs) || windowMs < 1) {
    throw new Error("A positive request limit and window are required");
  }

  const buckets = new Map();

  return (req, res, next) => {
    const userId = req.user?._id?.toString?.();
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required",
      });
    }

    const currentTime = now();
    let bucket = buckets.get(userId);
    if (!bucket || bucket.resetAt <= currentTime) {
      bucket = { count: 0, resetAt: currentTime + windowMs };
      buckets.set(userId, bucket);
    }

    if (bucket.count >= limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((bucket.resetAt - currentTime) / 1000),
      );
      res.set("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        success: false,
        message: "Too many payment requests. Please try again shortly.",
      });
    }

    bucket.count += 1;

    if (buckets.size > maxTrackedUsers) {
      for (const [id, activeBucket] of buckets) {
        if (activeBucket.resetAt <= currentTime) buckets.delete(id);
      }
      while (buckets.size > maxTrackedUsers) {
        buckets.delete(buckets.keys().next().value);
      }
    }

    return next();
  };
};
