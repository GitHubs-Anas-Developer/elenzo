import assert from "node:assert/strict";
import test from "node:test";
import { configureStore } from "@reduxjs/toolkit";

import axiosInstance from "../src/lib/axios.js";
import cartReducer from "../src/store/slices/cartSlice.js";
import wishlistReducer from "../src/store/slices/wishlistSlice.js";
import authReducer from "../src/store/slices/authSlice.js";
import shoppingReducer from "../src/store/slices/shoppingSlice.js";
import {
  addToCart,
  fetchCart,
  removeCartItem,
  updateCartItem,
} from "../src/store/thunks/cartThunks.js";
import {
  addToWishlist,
  fetchWishlist,
  removeFromWishlist,
} from "../src/store/thunks/wishlistThunks.js";
import { initializeShopping } from "../src/store/thunks/shoppingThunks.js";
import {
  clearGuestShoppingAfterSync,
  guestShoppingStorageKey,
  getGuestCartItemId,
  readGuestShopping,
  writeGuestShopping,
} from "../src/lib/guestShopping.mjs";

const productId = "64b64c0f5c2b4c0d5e123456";
const variantId = "64b64c0f5c2b4c0d5e123457";
const otherProductId = "64b64c0f5c2b4c0d5e123458";

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

const makeStore = (authenticated = false) => configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
    wishlist: wishlistReducer,
    shopping: shoppingReducer,
  },
  preloadedState: {
    auth: { ...authReducer(undefined, { type: "init" }), isAuthenticated: authenticated, isInitialized: true },
  },
});

const product = (id, vId = variantId) => ({
  _id: id,
  name: "ELENZO Test Device",
  slug: "elenzo-test-device",
  brand: "ELENZO",
  basePrice: 250,
  isActive: true,
  thumbnail: null,
  variants: [{
    _id: vId,
    sellingPrice: 250,
    mrp: 300,
    stock: 5,
    isActive: true,
    isDefault: true,
    attributes: {},
  }],
});

const installAxiosMock = (storage, { failSync = false, calls = [] } = {}) => {
  const originalPost = axiosInstance.post;
  const originalGet = axiosInstance.get;

  axiosInstance.post = async (url, body) => {
    calls.push({ method: "POST", url, body });
    if (url === "/shopping/validate-guest") {
      return {
        data: {
          success: true,
          data: {
            cart: (body.cart || []).map((entry) => ({
              _id: getGuestCartItemId(entry.productId, entry.variantId),
              product: product(entry.productId, entry.variantId),
              variantId: entry.variantId,
              quantity: entry.quantity,
              isAvailable: true,
              availableStock: 5,
            })),
            wishlist: [...new Set(body.wishlist || [])].map((id) => product(id)),
          },
        },
      };
    }
    if (url === "/shopping/sync-guest") {
      if (failSync) {
        const error = new Error("sync temporarily failed");
        error.response = { data: { message: "sync temporarily failed" } };
        throw error;
      }
      return { data: { success: true, data: { alreadySynced: false } } };
    }
    throw new Error(`Unexpected POST ${url}`);
  };

  axiosInstance.get = async (url) => {
    calls.push({ method: "GET", url });
    if (url === "/cart") return { data: { success: true, data: { _id: "account-cart", items: [] } } };
    if (url === "/wishlist") return { data: { success: true, data: { _id: "account-wishlist", products: [] } } };
    throw new Error(`Unexpected GET ${url}`);
  };

  const previousWindow = globalThis.window;
  globalThis.window = { localStorage: storage, sessionStorage: storage };
  return () => {
    axiosInstance.post = originalPost;
    axiosInstance.get = originalGet;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  };
};

test("guest cart and wishlist mutations persist IDs and quantities, validate current pricing, and avoid duplicates", async () => {
  const storage = new MemoryStorage();
  const restore = installAxiosMock(storage);
  const store = makeStore(false);

  try {
    await store.dispatch(addToCart({ productId, variantId, quantity: 1, price: 0.01 })).unwrap();
    const guestId = store.getState().cart.items[0]._id;
    await store.dispatch(updateCartItem({ itemId: guestId, quantity: 2 })).unwrap();

    assert.equal(store.getState().cart.items[0].product.variants[0].sellingPrice, 250);
    assert.equal(store.getState().cart.items[0].quantity, 2);
    const persisted = readGuestShopping();
    assert.deepEqual(persisted.cart, [{ productId, variantId, quantity: 2 }]);
    assert.equal("price" in JSON.parse(storage.getItem(guestShoppingStorageKey)).cart[0], false);

    await store.dispatch(addToWishlist(productId)).unwrap();
    await store.dispatch(addToWishlist(productId)).unwrap();
    assert.equal(store.getState().wishlist.products.length, 1);
    await store.dispatch(removeFromWishlist(productId)).unwrap();
    assert.equal(readGuestShopping().wishlist.length, 0);

    await store.dispatch(removeCartItem(guestId)).unwrap();
    assert.equal(readGuestShopping().cart.length, 0);
    assert.equal(storage.getItem(guestShoppingStorageKey), null);
  } finally {
    restore();
  }
});

test("guest cart survives a refresh and is revalidated against backend product data", async () => {
  const storage = new MemoryStorage();
  const restore = installAxiosMock(storage);
  try {
    writeGuestShopping({ cart: [{ productId, variantId, quantity: 3 }] });
    const firstLoad = await makeStore(false).dispatch(fetchCart()).unwrap();
    const afterRefresh = await makeStore(false).dispatch(fetchCart()).unwrap();

    assert.equal(firstLoad.items[0].product.variants[0].sellingPrice, 250);
    assert.equal(afterRefresh.items[0].quantity, 3);
    assert.equal(readGuestShopping().cart[0].quantity, 3);
  } finally {
    restore();
  }
});

test("guest shopping changes rotate the sync key while unchanged writes preserve it", () => {
  const storage = new MemoryStorage();
  const first = writeGuestShopping({ cart: [{ productId, variantId, quantity: 1 }] }, storage);
  const unchanged = writeGuestShopping({ wishlist: [] }, storage);
  const changed = writeGuestShopping({ cart: [{ productId, variantId, quantity: 2 }] }, storage);

  assert.equal(unchanged.syncId, first.syncId);
  assert.notEqual(changed.syncId, first.syncId);
});

test("login merges guest data before loading the account cart and clears it only after success", async () => {
  const storage = new MemoryStorage();
  const calls = [];
  const restore = installAxiosMock(storage, { calls });
  writeGuestShopping({
    cart: [{ productId, variantId, quantity: 1 }],
    wishlist: [otherProductId],
  });
  const syncId = readGuestShopping().syncId;

  try {
    await makeStore(true).dispatch(initializeShopping()).unwrap();
    assert.deepEqual(
      calls.map((call) => call.url),
      ["/shopping/validate-guest", "/shopping/sync-guest", "/cart", "/wishlist"],
    );
    assert.equal(storage.getItem(guestShoppingStorageKey), null);
    assert.equal(clearGuestShoppingAfterSync(syncId), false);
  } finally {
    restore();
  }
});

test("failed account synchronization retains guest data and exposes it for recovery", async () => {
  const storage = new MemoryStorage();
  const restore = installAxiosMock(storage, { failSync: true });
  writeGuestShopping({ cart: [{ productId, variantId, quantity: 1 }] });
  const store = makeStore(true);

  try {
    await assert.rejects(store.dispatch(initializeShopping()).unwrap(), /sync temporarily failed/);
    assert.equal(readGuestShopping().cart.length, 1);
    assert.equal(store.getState().shopping.status, "failed");
    assert.equal(store.getState().cart.items.length, 1);
  } finally {
    restore();
  }
});

test("authenticated cart mutations wait for guest synchronization to finish", async () => {
  const storage = new MemoryStorage();
  const calls = [];
  const restore = installAxiosMock(storage, { calls });
  const store = makeStore(true);
  store.dispatch({ type: "shopping/initialize/pending" });

  try {
    await assert.rejects(
      store.dispatch(addToCart({ productId, variantId, quantity: 1 })).unwrap(),
      /still being synchronized/,
    );
    assert.deepEqual(calls, []);
  } finally {
    restore();
  }
});
