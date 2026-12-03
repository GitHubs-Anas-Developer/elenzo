const STORAGE_KEY = "elenzo.guest-shopping.v1";
const OBJECT_ID = /^[0-9a-f]{24}$/i;

const emptyShopping = () => ({ cart: [], wishlist: [], syncId: "" });

const getStorage = (storage) => {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  return window.localStorage;
};

const createSyncId = () => {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const hex = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, "0");
  return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-a${hex().slice(1)}-${hex()}${hex()}${hex()}`;
};

const normalizeCart = (items) => {
  const normalized = new Map();
  if (!Array.isArray(items)) return [];

  for (const item of items) {
    const productId = String(item?.productId || "").toLowerCase();
    const variantId = String(item?.variantId || "").toLowerCase();
    const quantity = Number(item?.quantity);
    if (
      !OBJECT_ID.test(productId) ||
      !OBJECT_ID.test(variantId) ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      continue;
    }

    const key = `${productId}:${variantId}`;
    const previous = normalized.get(key);
    normalized.set(key, {
      productId,
      variantId,
      quantity: Math.min(100, (previous?.quantity || 0) + quantity),
    });
  }

  return [...normalized.values()].slice(0, 100);
};

const normalizeWishlist = (items) =>
  Array.isArray(items)
    ? [...new Set(items.map(String).map((id) => id.toLowerCase()).filter((id) => OBJECT_ID.test(id)))].slice(0, 200)
    : [];

export const readGuestShopping = (storageArg) => {
  try {
    const storage = getStorage(storageArg);
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return emptyShopping();

    const parsed = JSON.parse(raw);
    return {
      cart: normalizeCart(parsed?.cart),
      wishlist: normalizeWishlist(parsed?.wishlist),
      syncId: typeof parsed?.syncId === "string" ? parsed.syncId : "",
    };
  } catch {
    return emptyShopping();
  }
};

export const writeGuestShopping = (updates = {}, storageArg) => {
  const storage = getStorage(storageArg);
  if (!storage) throw new Error("Guest shopping is unavailable in this browser.");

  const current = readGuestShopping(storage);
  const next = {
    cart: normalizeCart(updates.cart ?? current.cart),
    wishlist: normalizeWishlist(updates.wishlist ?? current.wishlist),
  };

  const contentsChanged =
    JSON.stringify(next.cart) !== JSON.stringify(current.cart) ||
    JSON.stringify(next.wishlist) !== JSON.stringify(current.wishlist);
  next.syncId = !current.syncId || contentsChanged
    ? createSyncId()
    : current.syncId;

  if (next.cart.length === 0 && next.wishlist.length === 0) {
    storage.removeItem(STORAGE_KEY);
    return emptyShopping();
  }

  storage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
};

export const clearGuestShoppingAfterSync = (syncId, storageArg) => {
  const storage = getStorage(storageArg);
  if (!storage) return false;
  const current = readGuestShopping(storage);
  if (!syncId || current.syncId !== syncId) return false;
  storage.removeItem(STORAGE_KEY);
  return true;
};

export const getGuestCartItemId = (productId, variantId) =>
  `guest:${String(productId)}:${String(variantId)}`;

export const getProductIdFromCartItem = (item) => {
  const product = item?.product || item?.productId;
  return String(product?._id || product?.id || product || "");
};

export const getVariantIdFromCartItem = (item) =>
  String(item?.variantId?._id || item?.variantId || "");

export const guestShoppingStorageKey = STORAGE_KEY;
