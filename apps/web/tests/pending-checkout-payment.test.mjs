import assert from "node:assert/strict";
import test from "node:test";

import {
  readPendingCheckoutOrderId,
  writePendingCheckoutOrderId,
} from "../src/lib/pendingCheckoutPayment.mjs";

test("pending checkout order is restored only for its owning user and can be cleared", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const userId = "6b11550c73b94d4a96e92180";
  const otherUserId = "6b11550c73b94d4a96e92181";
  const orderId = "6b11550c73b94d4a96e92182";

  writePendingCheckoutOrderId(storage, userId, orderId);
  assert.equal(readPendingCheckoutOrderId(storage, userId), orderId);
  assert.equal(readPendingCheckoutOrderId(storage, otherUserId), null);

  writePendingCheckoutOrderId(storage, userId, null);
  assert.equal(readPendingCheckoutOrderId(storage, userId), null);

  writePendingCheckoutOrderId(null, userId, orderId);
  assert.equal(readPendingCheckoutOrderId(null, userId), orderId);
  writePendingCheckoutOrderId(null, userId, null);
  assert.equal(readPendingCheckoutOrderId(null, userId), null);
});

test("pending checkout storage rejects malformed user and order IDs", () => {
  const storage = {
    getItem: () => "not-an-order-id",
    setItem() {
      throw new Error("invalid ID should not be written");
    },
    removeItem() {},
  };

  assert.equal(readPendingCheckoutOrderId(storage, "not-a-user-id"), null);
  assert.equal(
    readPendingCheckoutOrderId(storage, "6b11550c73b94d4a96e92180"),
    null,
  );
  writePendingCheckoutOrderId(storage, "not-a-user-id", "not-an-order-id");
});
