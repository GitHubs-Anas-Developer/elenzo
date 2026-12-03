import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import Return from "../src/models/return.model.js";
import Order from "../src/models/order.model.js";
import Product from "../src/models/product.model.js";
import InventoryTransaction from "../src/models/inventory-transaction.model.js";
import PaymentRefund from "../src/models/payment-refund.model.js";
import Notification from "../src/models/notification.model.js";
import User from "../src/models/user.model.js";
import {
  inspectReturnProduct,
  markReturnProductReceived,
  getCustomerReturnById,
  processReturnRefund,
  restoreReturnStock,
  reviewReturnRequest,
} from "../src/services/return.service.js";
import { reviewReturnSchema } from "../src/validators/admin-return.validator.js";
import { inspectReturnSchema } from "../src/validators/admin-return-inspection.validator.js";

const makeId = () => new mongoose.Types.ObjectId();
const comparable = (value) => (value?._id || value)?.toString();
const clone = (value) => {
  if (value instanceof mongoose.Types.ObjectId) return new mongoose.Types.ObjectId(value);
  if (value instanceof Date) return new Date(value);
  if (Array.isArray(value)) return value.map(clone);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, clone(entry)]));
  }
  return value;
};

const makeQuery = (resolve) => {
  const query = {
    select: () => query,
    session: () => query,
    lean: () => query,
    populate: () => query,
    sort: () => query,
    then(onFulfilled, onRejected) {
      return Promise.resolve().then(resolve).then(onFulfilled, onRejected);
    },
  };
  return query;
};

const createHarness = () => {
  const returns = new Map();
  const products = new Map();
  const inventory = new Map();
  const orders = new Map();
  const refunds = new Map();
  const notifications = [];
  const restore = [];
  const stub = (object, key, implementation) => {
    const original = object[key];
    object[key] = implementation;
    restore.push(() => { object[key] = original; });
  };

  const wrapReturn = (source) => {
    if (!source) return null;
    const document = clone(source);
    document.save = async () => {
      returns.set(document._id.toString(), clone(document));
      return document;
    };
    return document;
  };

  const wrapOrder = (source) => {
    if (!source) return null;
    const document = clone(source);
    document.save = async () => {
      orders.set(document._id.toString(), clone(document));
      return document;
    };
    return document;
  };

  const wrapProduct = (source) => {
    if (!source) return null;
    const document = clone(source);
    document.variants.id = (id) => document.variants.find((variant) => comparable(variant._id) === comparable(id));
    return document;
  };

  stub(Return, "findOneAndUpdate", async (filter, update) => {
    const source = returns.get(comparable(filter._id));
    if (!source || source.status !== filter.status) return null;
    const next = clone(source);
    Object.assign(next, clone(update.$set || {}));
    if (update.$push?.history) next.history.push(clone(update.$push.history));
    returns.set(next._id.toString(), clone(next));
    return wrapReturn(next);
  });
  stub(Return, "findById", (id) => makeQuery(() => {
    const source = returns.get(comparable(id));
    if (!source) return null;
    const refundDoc = source.paymentRefund
      ? refunds.get(comparable(source.paymentRefund))
      : null;
    const populated = source.paymentRefund
      ? { ...source, paymentRefund: refundDoc?.toObject?.() || refundDoc || source.paymentRefund }
      : source;
    return wrapReturn(populated);
  }));
  stub(Return, "findOne", (filter) => makeQuery(() => {
    const source = returns.get(comparable(filter._id));
    if (!source) return null;
    if (filter.status) {
      const matchesStatus = Array.isArray(filter.status.$in)
        ? filter.status.$in.includes(source.status)
        : source.status === filter.status;
      if (!matchesStatus) return null;
    }
    if (filter.user && comparable(source.user) !== comparable(filter.user)) return null;
    return wrapReturn(source);
  }));

  stub(Order, "findById", (id) => makeQuery(() => wrapOrder(orders.get(comparable(id)))));
  stub(PaymentRefund, "findOne", (filter) => makeQuery(() => {
    const candidates = [...refunds.values()].filter((refund) =>
      refund.referenceType === filter.referenceType &&
      comparable(refund.referenceId) === comparable(filter.referenceId),
    );
    candidates.sort((left, right) => Number(right.attempt) - Number(left.attempt));
    return candidates[0] || null;
  }));
  stub(PaymentRefund, "find", (filter) => makeQuery(() => [...refunds.values()].filter((refund) =>
    comparable(refund.order) === comparable(filter.order) && refund.status === filter.status,
  )));
  stub(PaymentRefund.prototype, "save", async function saveRefund() {
    if (!this._id) this._id = makeId();
    refunds.set(this._id.toString(), this);
    return this;
  });

  stub(Product, "findById", (id) => makeQuery(() => wrapProduct(products.get(comparable(id)))));
  stub(Product, "findOneAndUpdate", async (filter, update) => {
    const product = products.get(comparable(filter._id));
    if (!product) return null;
    const variant = product.variants.find((item) => comparable(item._id) === comparable(filter.variants.$elemMatch._id));
    if (!variant || variant.stock !== filter.variants.$elemMatch.stock) return null;
    variant.stock += update.$inc["variants.$.stock"];
    product.totalStock += update.$inc.totalStock || 0;
    products.set(product._id.toString(), clone(product));
    return wrapProduct(product);
  });

  stub(InventoryTransaction, "findOne", (filter) => makeQuery(() => inventory.get(filter.idempotencyKey) || null));
  stub(InventoryTransaction, "create", async ([data]) => {
    const transaction = { _id: makeId(), ...clone(data) };
    if (transaction.idempotencyKey) inventory.set(transaction.idempotencyKey, transaction);
    return [transaction];
  });
  stub(Notification, "create", async (data) => {
    notifications.push(clone(data));
    return { _id: makeId(), ...data };
  });
  stub(User, "findById", () => makeQuery(() => ({ _id: makeId(), name: "Return Customer", email: null })));
  stub(User, "find", () => makeQuery(() => []));
  stub(mongoose, "startSession", async () => ({
    withTransaction: async (callback) => callback(),
    endSession: async () => {},
  }));

  return {
    returns,
    products,
    inventory,
    orders,
    refunds,
    notifications,
    wrapReturn,
    restore: () => restore.reverse().forEach((undo) => undo()),
  };
};

test("return review, receipt and inspection follow valid transitions and retain customer-visible events", async () => {
  const harness = createHarness();
  const returnId = makeId();
  const customerId = makeId();
  const adminId = makeId();
  const seed = {
    _id: returnId,
    returnNumber: "RET-TEST-001",
    user: customerId,
    status: "Requested",
    history: [],
    items: [],
    refundAmount: 40,
    refundMethod: "Manual",
  };
  harness.returns.set(returnId.toString(), clone(seed));

  try {
    assert.equal(reviewReturnSchema.safeParse({ status: "Rejected" }).success, false);
    assert.equal(inspectReturnSchema.safeParse({ status: "InspectionFailed" }).success, false);
    await assert.rejects(
      reviewReturnRequest(returnId, adminId, { status: "Rejected" }),
      /rejection reason is required/i,
    );

    const approved = await reviewReturnRequest(returnId, adminId, {
      status: "Approved",
      returnInstructions: "Pack securely and use the supplied return address.",
    });
    assert.equal(approved.status, "Approved");
    assert.match(approved.returnInstructions, /Pack securely/);

    const received = await markReturnProductReceived(returnId, adminId, {
      parcelNote: "Parcel seal intact",
    });
    assert.equal(received.status, "ProductReceived");
    assert.equal(received.receivedParcelNote, "Parcel seal intact");

    await assert.rejects(
      inspectReturnProduct(returnId, adminId, {
        status: "InspectionFailed",
        adminNote: "",
      }),
      /inspection failure reason is required/i,
    );
    const inspected = await inspectReturnProduct(returnId, adminId, {
      status: "InspectionPassed",
      restockEligible: true,
    });
    assert.equal(inspected.status, "InspectionPassed");
    assert.equal(inspected.restockEligible, true);
    assert.deepEqual(
      inspected.history.map((event) => event.status),
      ["Approved", "ProductReceived", "InspectionPassed"],
    );
    assert.equal(harness.notifications.length, 3);
  } finally {
    harness.restore();
  }
});

test("stock restoration requires resale eligibility and is recorded exactly once", async () => {
  const harness = createHarness();
  const returnId = makeId();
  const customerId = makeId();
  const adminId = makeId();
  const productId = makeId();
  const variantId = makeId();
  const product = {
    _id: productId,
    isActive: true,
    totalStock: 1,
    variants: [{ _id: variantId, sku: "EL-TEST", stock: 1, isActive: true }],
  };
  const seed = {
    _id: returnId,
    returnNumber: "RET-TEST-002",
    user: customerId,
    status: "InspectionPassed",
    history: [],
    restockEligible: false,
    stockRestoredAt: null,
    items: [{ product: productId, variantId, returnQuantity: 2 }],
  };
  harness.products.set(productId.toString(), clone(product));
  harness.returns.set(returnId.toString(), clone(seed));

  try {
    await assert.rejects(restoreReturnStock(returnId, adminId), /not marked eligible for resale/i);
    assert.equal(harness.inventory.size, 0);

    const eligible = harness.returns.get(returnId.toString());
    eligible.restockEligible = true;
    harness.returns.set(returnId.toString(), eligible);
    const restored = await restoreReturnStock(returnId, adminId);
    assert.ok(restored.stockRestoredAt);
    assert.equal(harness.products.get(productId.toString()).variants[0].stock, 3);
    assert.equal(harness.products.get(productId.toString()).totalStock, 3);
    assert.equal(harness.inventory.size, 1);
    assert.equal([...harness.inventory.values()][0].referenceType, "Return");

    await assert.rejects(restoreReturnStock(returnId, adminId), /already been restored/i);
    assert.equal(harness.products.get(productId.toString()).variants[0].stock, 3);
    assert.equal(harness.inventory.size, 1);
  } finally {
    harness.restore();
  }
});

test("manual COD refund is confirmed once, uses the backend amount and updates order payment state", async () => {
  const harness = createHarness();
  const returnId = makeId();
  const orderId = makeId();
  const customerId = makeId();
  const adminId = makeId();
  harness.returns.set(returnId.toString(), clone({
    _id: returnId,
    returnNumber: "RET-TEST-003",
    order: orderId,
    user: customerId,
    status: "InspectionPassed",
    refundMethod: "Manual",
    refundAmount: 40.25,
    stockRestoredAt: null,
    restockEligible: false,
    history: [],
    items: [],
  }));
  harness.orders.set(orderId.toString(), {
    _id: orderId,
    user: customerId,
    paymentMethod: "COD",
    paymentStatus: "Paid",
    totalAmount: 100,
  });

  try {
    await assert.rejects(
      processReturnRefund(returnId, adminId, { manualRefundConfirmed: false }),
      /confirm that the manual refund has actually been transferred/i,
    );
    assert.equal(harness.refunds.size, 0);

    const result = await processReturnRefund(returnId, adminId, {
      manualRefundConfirmed: true,
      amount: 9999,
    });
    assert.equal(result.status, "Refunded");
    assert.equal(result.refundAmount, 40.25);
    assert.equal(result.paymentRefund.amount, 40.25);
    assert.equal(harness.orders.get(orderId.toString()).paymentStatus, "PartiallyRefunded");
    assert.equal(harness.inventory.size, 0);
    assert.equal(harness.notifications.at(-1).type, "RETURN_REFUNDED");

    await assert.rejects(
      processReturnRefund(returnId, adminId, { manualRefundConfirmed: true }),
      /current status is Refunded/i,
    );
    assert.equal(harness.refunds.size, 1);
  } finally {
    harness.restore();
  }
});

test("customer return lookup is scoped to the authenticated owner", async () => {
  const harness = createHarness();
  const returnId = makeId();
  const ownerId = makeId();
  harness.returns.set(returnId.toString(), clone({
    _id: returnId,
    user: ownerId,
    order: makeId(),
    returnNumber: "RET-TEST-004",
    status: "Requested",
    refundAmount: 12,
    createdAt: new Date(),
    items: [],
  }));

  try {
    await assert.rejects(
      getCustomerReturnById(makeId(), returnId),
      /Return request not found/i,
    );
    const result = await getCustomerReturnById(ownerId, returnId);
    assert.equal(result.returnNumber, "RET-TEST-004");
  } finally {
    harness.restore();
  }
});
