import assert from "node:assert/strict";
import test from "node:test";

import { createUserRateLimiter } from "../src/middlewares/payment-rate-limit.middleware.js";

const callMiddleware = (middleware, userId) => {
  const result = { status: 200, headers: {}, body: null, nextCalled: false };
  const response = {
    set(name, value) {
      result.headers[name] = value;
      return this;
    },
    status(status) {
      result.status = status;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
  };

  middleware(
    { user: userId ? { _id: { toString: () => userId } } : null },
    response,
    () => {
      result.nextCalled = true;
    },
  );
  return result;
};

test("payment request limits are per account and reset after the window", () => {
  let now = 10_000;
  const limiter = createUserRateLimiter({ limit: 2, windowMs: 60_000, now: () => now });

  assert.equal(callMiddleware(limiter, "user-a").nextCalled, true);
  assert.equal(callMiddleware(limiter, "user-a").nextCalled, true);
  const limited = callMiddleware(limiter, "user-a");
  assert.equal(limited.status, 429);
  assert.equal(limited.headers["Retry-After"], "60");
  assert.equal(callMiddleware(limiter, "user-b").nextCalled, true);

  now += 60_001;
  assert.equal(callMiddleware(limiter, "user-a").nextCalled, true);
});

test("payment request limiter rejects unauthenticated use", () => {
  const limiter = createUserRateLimiter({ limit: 1 });
  const result = callMiddleware(limiter, null);
  assert.equal(result.status, 401);
  assert.equal(result.nextCalled, false);
});
