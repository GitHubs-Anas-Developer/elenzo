import assert from "node:assert/strict";
import test from "node:test";

import { getShiprocketConfig } from "../src/config/shiprocket.config.js";
import { ShiprocketClient } from "../src/services/shiprocket.client.js";
import Order from "../src/models/order.model.js";
import { createShiprocketShipment } from "../src/services/shiprocket.service.js";

const withShiprocketEnvironment = async (environment, callback) => {
  const names = [
    "SHIPROCKET_MODE",
    "SHIPROCKET_BASE_URL",
    "SHIPROCKET_EMAIL",
    "SHIPROCKET_PASSWORD",
    "SHIPROCKET_PICKUP_POSTCODE",
    "SHIPROCKET_PICKUP_LOCATION",
  ];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  try {
    for (const name of names) {
      if (environment[name] === undefined) delete process.env[name];
      else process.env[name] = environment[name];
    }
    await callback();
  } finally {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
};

test("Shiprocket stays disabled unless an explicit mode is configured", async () => {
  await withShiprocketEnvironment({}, () => {
    assert.throws(() => getShiprocketConfig(), /integration is disabled/);
  });
});

test("Shiprocket sandbox mode cannot target its production host", async () => {
  await withShiprocketEnvironment({
    SHIPROCKET_MODE: "sandbox",
    SHIPROCKET_BASE_URL: "https://apiv2.shiprocket.in/v1/external",
    SHIPROCKET_EMAIL: "test@example.invalid",
    SHIPROCKET_PASSWORD: "test-only",
    SHIPROCKET_PICKUP_POSTCODE: "123456",
    SHIPROCKET_PICKUP_LOCATION: "Test Warehouse",
  }, () => {
    assert.throws(() => getShiprocketConfig(), /cannot use Shiprocket's production API host/);
  });
});

test("Shiprocket login token is used for authenticated API calls and reused", async () => {
  await withShiprocketEnvironment({
    SHIPROCKET_MODE: "sandbox",
    SHIPROCKET_BASE_URL: "https://shiprocket.sandbox.example/v1/external",
    SHIPROCKET_EMAIL: "test@example.invalid",
    SHIPROCKET_PASSWORD: "test-only",
    SHIPROCKET_PICKUP_POSTCODE: "123456",
    SHIPROCKET_PICKUP_LOCATION: "Test Warehouse",
  }, async () => {
    const calls = [];
    const client = new ShiprocketClient({
      fetchImpl: async (url, options) => {
        calls.push({ url, options });
        if (url.endsWith("/auth/login")) {
          return new Response(JSON.stringify({ token: "mock-sandbox-token", expires_in: 3600 }));
        }
        return new Response(JSON.stringify({ data: { available_courier_companies: [] } }));
      },
    });

    await client.get("/courier/serviceability/?pickup_postcode=111111");
    await client.get("/courier/serviceability/?pickup_postcode=111111");

    assert.equal(calls.filter(({ url }) => url.endsWith("/auth/login")).length, 1);
    assert.equal(calls[0].options.method, "POST");
    assert.deepEqual(JSON.parse(calls[0].options.body), {
      email: "test@example.invalid",
      password: "test-only",
    });
    assert.equal(calls[1].options.headers.Authorization, "Bearer mock-sandbox-token");
    assert.equal(calls[2].options.headers.Authorization, "Bearer mock-sandbox-token");
  });
});

test("Shiprocket request timeout is reported without exposing credentials", async () => {
  await withShiprocketEnvironment({
    SHIPROCKET_MODE: "sandbox",
    SHIPROCKET_BASE_URL: "https://shiprocket.sandbox.example/v1/external",
    SHIPROCKET_EMAIL: "test@example.invalid",
    SHIPROCKET_PASSWORD: "secret-test-only",
    SHIPROCKET_PICKUP_POSTCODE: "123456",
    SHIPROCKET_PICKUP_LOCATION: "Test Warehouse",
  }, async () => {
    const client = new ShiprocketClient({
      timeoutMs: 5,
      fetchImpl: async (_url, options) => {
        if (options.signal.aborted) throw Object.assign(new Error("aborted"), { name: "AbortError" });
        await new Promise((resolve, reject) => {
          options.signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
        });
      },
    });

    await assert.rejects(client.get("/courier/serviceability/"), (error) => {
      assert.equal(error.statusCode, 504);
      assert.doesNotMatch(error.message, /secret-test-only/);
      return true;
    });
  });
});

test("Shiprocket booking refuses an order already claimed by another request", async () => {
  await withShiprocketEnvironment({
    SHIPROCKET_MODE: "sandbox",
    SHIPROCKET_BASE_URL: "https://shiprocket.sandbox.example/v1/external",
    SHIPROCKET_EMAIL: "test@example.invalid",
    SHIPROCKET_PASSWORD: "test-only",
    SHIPROCKET_PICKUP_POSTCODE: "123456",
    SHIPROCKET_PICKUP_LOCATION: "Test Warehouse",
  }, async () => {
    const originalFindById = Order.findById;
    const originalFindOneAndUpdate = Order.findOneAndUpdate;
    let createCalls = 0;
    const order = {
      orderStatus: "Ready to Ship",
      paymentMethod: "COD",
      paymentStatus: "Pending",
      totalAmount: 1499,
      shippingAddress: { pincode: "654321" },
    };
    const client = {
      get: async () => ({
        data: {
          available_courier_companies: [
            { courier_company_id: 7, courier_name: "Mock Courier", rate: 50 },
          ],
        },
      }),
      post: async () => {
        createCalls += 1;
        return {};
      },
    };

    Order.findById = async () => order;
    Order.findOneAndUpdate = async (filter) => {
      assert.deepEqual(filter["shipment.bookingState"].$nin, ["BOOKING", "BOOKED", "UNKNOWN"]);
      return null;
    };

    try {
      await assert.rejects(
        createShiprocketShipment(
          "order-already-claimed",
          { weight: 1, length: 10, breadth: 10, height: 10 },
          "admin-id",
          client,
        ),
        (error) => error.statusCode === 409,
      );
      assert.equal(createCalls, 0);
    } finally {
      Order.findById = originalFindById;
      Order.findOneAndUpdate = originalFindOneAndUpdate;
    }
  });
});
