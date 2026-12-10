import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";

import Cart from "../src/models/cart.model.js";
import Product from "../src/models/product.model.js";
import ShoppingSync from "../src/models/shopping-sync.model.js";
import Wishlist from "../src/models/wishlist.model.js";
import {
  mergeGuestShopping,
  validateGuestShopping,
} from "../src/services/shopping.service.js";
import { validateGuestShoppingSchema } from "../src/validators/shopping.validator.js";

const oid = () => new mongoose.Types.ObjectId().toString();
const clone = (value) => structuredClone(value);

const createHarness = (seed = {}) => {
  const db = {
    cart: clone(seed.cart || null),
    wishlist: clone(seed.wishlist || null),
    products: clone(seed.products || []),
    syncs: new Map(),
  };
  const restores = [];
  const stub = (target, method, implementation) => {
    const original = target[method];
    target[method] = implementation;
    restores.push(() => { target[method] = original; });
  };
  const query = (resolve) => ({
    session() { return this; },
    select() { return this; },
    lean() { return this; },
    then(resolvePromise, rejectPromise) {
      return Promise.resolve().then(resolve).then(resolvePromise, rejectPromise);
    },
  });
  const makeSession = () => ({
    async withTransaction(callback) {
      const snapshot = clone({
        cart: db.cart,
        wishlist: db.wishlist,
        syncs: [...db.syncs.entries()],
      });
      try {
        await callback();
      } catch (error) {
        db.cart = snapshot.cart;
        db.wishlist = snapshot.wishlist;
        db.syncs = new Map(snapshot.syncs);
        throw error;
      }
    },
    async endSession() {},
  });
  const makeDoc = (collection, raw) => {
    const doc = clone(raw);
    Object.defineProperty(doc, "save", {
      enumerable: false,
      value: async () => {
        collection.value = clone(doc);
        return doc;
      },
    });
    return doc;
  };

  stub(mongoose, "startSession", async () => makeSession());
  stub(Product, "find", () => query(() => clone(db.products)));
  stub(ShoppingSync, "findOne", (filter) =>
    query(() => db.syncs.get(`${String(filter.user)}:${filter.syncId}`) || null),
  );
  stub(ShoppingSync, "create", async (documents) => {
    for (const document of documents) {
      db.syncs.set(`${String(document.user)}:${document.syncId}`, clone(document));
    }
    return documents;
  });
  stub(Cart, "findOne", () =>
    query(() => (db.cart ? makeDoc({ get value() { return db.cart; }, set value(v) { db.cart = v; } }, db.cart) : null)),
  );
  stub(Cart, "create", async (documents) => {
    const doc = makeDoc({ get value() { return db.cart; }, set value(v) { db.cart = v; } }, documents[0]);
    db.cart = clone(doc);
    return [doc];
  });
  stub(Wishlist, "findOne", () =>
    query(() => (db.wishlist ? makeDoc({ get value() { return db.wishlist; }, set value(v) { db.wishlist = v; } }, db.wishlist) : null)),
  );
  stub(Wishlist, "create", async (documents) => {
    const doc = makeDoc({ get value() { return db.wishlist; }, set value(v) { db.wishlist = v; } }, documents[0]);
    db.wishlist = clone(doc);
    return [doc];
  });

  return {
    db,
    cleanup() { restores.reverse().forEach((restore) => restore()); },
  };
};

test("guest shopping validation strips submitted prices and returns current backend prices and stock", async () => {
  const productId = oid();
  const variantId = oid();
  const harness = createHarness({
    products: [{
      _id: productId,
      name: "ELENZO phone",
      slug: "elenzo-phone",
      brand: "ELENZO",
      basePrice: 240,
      isActive: true,
      variants: [{
        _id: variantId,
        sellingPrice: 240,
        mrp: 300,
        stock: 3,
        isActive: true,
      }],
    }],
  });

  try {
    const input = validateGuestShoppingSchema.parse({
      cart: [{ productId, variantId, quantity: 2, price: 0.01 }],
      wishlist: [],
    });
    assert.equal("price" in input.cart[0], false);

    const result = await validateGuestShopping(input);
    assert.equal(result.cart[0].product.variants[0].sellingPrice, 240);
    assert.equal(result.cart[0].availableStock, 3);
    assert.equal(result.cart[0].isAvailable, true);
    assert.deepEqual(result.cart[0].product.paymentMethods, { cod: true, online: true });
  } finally {
    harness.cleanup();
  }
});

test("guest cart validation returns current per-product payment settings", async () => {
  const productId = oid();
  const variantId = oid();
  const harness = createHarness({
    products: [{
      _id: productId,
      name: "Online-only phone",
      slug: "online-only-phone",
      brand: "ELENZO",
      basePrice: 240,
      isActive: true,
      paymentMethods: { cod: false, online: true },
      variants: [{
        _id: variantId,
        sellingPrice: 240,
        mrp: 300,
        stock: 3,
        isActive: true,
      }],
    }],
  });

  try {
    const result = await validateGuestShopping({
      cart: [{ productId, variantId, quantity: 1 }],
      wishlist: [],
    });
    assert.deepEqual(result.cart[0].product.paymentMethods, { cod: false, online: true });
  } finally {
    harness.cleanup();
  }
});

test("guest cart and wishlist merge combines duplicates, respects stock, and is idempotent", async () => {
  const userId = oid();
  const productA = oid();
  const productB = oid();
  const productC = oid();
  const variantA = oid();
  const variantB = oid();
  const variantC = oid();
  const syncId = "36a8d9d0-1780-4a9e-9531-61f40e9daf25";
  const harness = createHarness({
    cart: {
      user: userId,
      items: [
        { product: productA, variantId: variantA, quantity: 2 },
        { product: productC, variantId: variantC, quantity: 1 },
      ],
    },
    wishlist: { user: userId, products: [productA] },
    products: [
      { _id: productA, isActive: true, variants: [{ _id: variantA, stock: 5, isActive: true }] },
      { _id: productB, isActive: true, variants: [{ _id: variantB, stock: 4, isActive: true }] },
      { _id: productC, isActive: true, variants: [{ _id: variantC, stock: 6, isActive: true }] },
    ],
  });

  try {
    const request = {
      syncId,
      cart: [
        { productId: productA, variantId: variantA, quantity: 2 },
        { productId: productB, variantId: variantB, quantity: 8 },
      ],
      wishlist: [productA, productB, productB],
    };
    const first = await mergeGuestShopping(userId, request);
    assert.equal(first.mergedCartLines, 2);
    assert.equal(first.mergedWishlistItems, 1);
    assert.deepEqual(
      harness.db.cart.items.map((item) => item.quantity),
      [4, 1, 4],
    );
    assert.deepEqual(harness.db.wishlist.products, [productA, productB]);

    const replay = await mergeGuestShopping(userId, request);
    assert.equal(replay.alreadySynced, true);
    assert.equal(harness.db.cart.items[0].quantity, 4);
    assert.equal(harness.db.cart.items.length, 3);
    assert.equal(harness.db.wishlist.products.length, 2);
  } finally {
    harness.cleanup();
  }
});

test("guest sync preserves local state by rejecting unavailable cart lines atomically", async () => {
  const userId = oid();
  const productId = oid();
  const variantId = oid();
  const syncId = "b4517b6c-f8cf-4ea6-8a45-f72c41e6e89f";
  const harness = createHarness({
    cart: { user: userId, items: [] },
    wishlist: { user: userId, products: [] },
    products: [{
      _id: productId,
      isActive: true,
      variants: [{ _id: variantId, stock: 0, isActive: true }],
    }],
  });

  try {
    await assert.rejects(
      mergeGuestShopping(userId, {
        syncId,
        cart: [{ productId, variantId, quantity: 1 }],
        wishlist: [],
      }),
      (error) => error.statusCode === 409,
    );
    assert.equal(harness.db.cart.items.length, 0);
    assert.equal(harness.db.syncs.size, 0);
  } finally {
    harness.cleanup();
  }
});
