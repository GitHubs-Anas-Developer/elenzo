import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";

import Order from "../src/models/order.model.js";
import { createOrder } from "../src/services/order.service.js";
import { createOrderSchema } from "../src/validators/order.validator.js";

test("order validation requires a checkout idempotency key", () => {
  const input = {
    addressId: "507f1f77bcf86cd799439011",
    paymentMethod: "COD",
    checkoutRequestId: "36a8d9d0-1780-4a9e-9531-61f40e9daf25",
  };
  assert.equal(createOrderSchema.parse(input).checkoutRequestId, input.checkoutRequestId);
  assert.throws(() => createOrderSchema.parse({ ...input, checkoutRequestId: undefined }));
});

test("order service rejects a missing checkout key before querying existing orders", async () => {
  const originalStartSession = mongoose.startSession;
  const originalFindOne = Order.findOne;
  let queriedOrders = false;

  mongoose.startSession = async () => {
    throw new Error("A database session should not be opened");
  };
  Order.findOne = async () => {
    queriedOrders = true;
    return null;
  };

  try {
    await assert.rejects(
      createOrder(new mongoose.Types.ObjectId(), {}),
      (error) => error.statusCode === 400 && /request ID/.test(error.message),
    );
    assert.equal(queriedOrders, false);
  } finally {
    mongoose.startSession = originalStartSession;
    Order.findOne = originalFindOne;
  }
});

test("replaying the same checkout request returns its existing order without creating another", async () => {
  const originalStartSession = mongoose.startSession;
  const originalFindOne = Order.findOne;
  const userId = new mongoose.Types.ObjectId();
  const existingOrder = { _id: new mongoose.Types.ObjectId(), orderNumber: "EL-CHECKOUT-ONCE" };
  let transactionStarted = false;
  const requestId = "36a8d9d0-1780-4a9e-9531-61f40e9daf25";

  mongoose.startSession = async () => ({
    startTransaction() { transactionStarted = true; },
    inTransaction() { return false; },
    async endSession() {},
  });
  Order.findOne = async (filter) => {
    assert.equal(String(filter.user), String(userId));
    assert.equal(filter.checkoutRequestId, requestId);
    return existingOrder;
  };

  try {
    const result = await createOrder(userId, { checkoutRequestId: requestId });
    assert.equal(result, existingOrder);
    assert.equal(transactionStarted, false);
  } finally {
    mongoose.startSession = originalStartSession;
    Order.findOne = originalFindOne;
  }
});
