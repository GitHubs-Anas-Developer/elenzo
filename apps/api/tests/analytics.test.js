import assert from "node:assert/strict";
import test from "node:test";

import { createAnalyticsRateLimiter } from "../src/middlewares/analytics-rate-limit.middleware.js";
import {
  analyticsEventSchema,
  analyticsPurchaseSchema,
  analyticsRealtimeQuerySchema,
  classifyUserAgent,
  normalizeAnalyticsPath,
  normalizeAnalyticsSource,
} from "../src/validators/analytics.validator.js";

const validEvent = {
  visitorId: "visitor-identifier-1234",
  sessionId: "session-identifier-1234",
  eventId: "event-identifier-12345678",
  type: "page_view",
  path: "/products",
};

const callMiddleware = (middleware, ip) => {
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
  middleware({ ip }, response, () => {
    result.nextCalled = true;
  });
  return result;
};

test("analytics events accept anonymous paths but reject query strings and client purchases", () => {
  assert.equal(analyticsEventSchema.safeParse(validEvent).success, true);
  assert.equal(
    analyticsEventSchema.safeParse({
      ...validEvent,
      path: "/products?search=private-term",
    }).success,
    false,
  );
  assert.equal(
    analyticsEventSchema.safeParse({ ...validEvent, type: "purchase" }).success,
    false,
  );
});

test("analytics source attribution classifies referrals and honors campaign tags", () => {
  assert.equal(
    normalizeAnalyticsSource({ referrerDomain: "www.google.com" }).source,
    "google",
  );
  assert.equal(
    normalizeAnalyticsSource({ referrerDomain: "instagram.com" }).source,
    "instagram",
  );
  assert.equal(
    normalizeAnalyticsSource({
      referrerDomain: "google.com",
      utmSource: "spring-sale",
      utmMedium: "email",
    }).source,
    "spring-sale",
  );
  assert.equal(normalizeAnalyticsSource().source, "direct");
});

test("analytics records only coarse user-agent categories", () => {
  assert.deepEqual(
    classifyUserAgent(
      "Mozilla/5.0 (Linux; Android 14; Pixel) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36",
    ),
    { device: "mobile", browser: "Chrome", operatingSystem: "Android" },
  );
  assert.deepEqual(classifyUserAgent("unknown"), {
    device: "desktop",
    browser: "Other",
    operatingSystem: "Other",
  });
});

test("analytics paths hide private order identifiers", () => {
  assert.equal(
    normalizeAnalyticsPath("/order-success/65f0aa112233445566778899"),
    "/order-success/[orderId]",
  );
  assert.equal(
    normalizeAnalyticsPath("/account/orders/65f0aa112233445566778899/tracking"),
    "/account/orders/[orderId]/tracking",
  );
});

test("purchase and realtime pagination payloads are validated and bounded", () => {
  assert.equal(
    analyticsPurchaseSchema.safeParse({
      visitorId: "visitor-identifier-1234",
      sessionId: "session-identifier-1234",
      orderId: "65f0aa112233445566778899",
    }).success,
    true,
  );
  assert.equal(analyticsRealtimeQuerySchema.parse({}).limit, 50);
  assert.equal(
    analyticsRealtimeQuerySchema.safeParse({ page: 1, limit: 101 }).success,
    false,
  );
});

test("analytics rate limits each client IP and returns retry guidance", () => {
  let now = 10_000;
  const limiter = createAnalyticsRateLimiter({
    limit: 2,
    windowMs: 60_000,
    now: () => now,
  });

  assert.equal(callMiddleware(limiter, "analytics-test-ip-a").nextCalled, true);
  assert.equal(callMiddleware(limiter, "analytics-test-ip-a").nextCalled, true);
  const limited = callMiddleware(limiter, "analytics-test-ip-a");
  assert.equal(limited.status, 429);
  assert.equal(limited.headers["Retry-After"], "60");
  assert.equal(callMiddleware(limiter, "analytics-test-ip-b").nextCalled, true);

  now += 60_001;
  assert.equal(callMiddleware(limiter, "analytics-test-ip-a").nextCalled, true);
});
