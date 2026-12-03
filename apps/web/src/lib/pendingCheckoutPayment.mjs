const STORAGE_KEY_PREFIX = "elenzo.pendingOnlineOrderId";
const MONGO_ID_PATTERN = /^[a-f\d]{24}$/i;
const pendingOrderMemory = new Map();
const pendingOrderListeners = new Map();

const getStorageKey = (userId) =>
  MONGO_ID_PATTERN.test(String(userId || ""))
    ? `${STORAGE_KEY_PREFIX}:${userId}`
    : null;

export const getSessionStorage = () => {
  try {
    return globalThis.window?.sessionStorage || null;
  } catch {
    return null;
  }
};

export const readPendingCheckoutOrderId = (storage, userId) => {
  const key = getStorageKey(userId);
  if (!key) return null;
  if (!storage) return pendingOrderMemory.get(key) || null;

  try {
    const orderId = storage.getItem(key);
    if (MONGO_ID_PATTERN.test(String(orderId || ""))) {
      pendingOrderMemory.set(key, orderId);
      return orderId;
    }
    return pendingOrderMemory.get(key) || null;
  } catch {
    return pendingOrderMemory.get(key) || null;
  }
};

export const writePendingCheckoutOrderId = (storage, userId, orderId) => {
  const key = getStorageKey(userId);
  if (!key) return;

  if (MONGO_ID_PATTERN.test(String(orderId || ""))) {
    pendingOrderMemory.set(key, orderId);
    try {
      storage?.setItem(key, orderId);
    } catch {
      // Keep the in-memory value for the rest of this page session.
    }
  } else {
    pendingOrderMemory.delete(key);
    try {
      storage?.removeItem(key);
    } catch {
      // Storage can be disabled; the in-memory value is still cleared.
    }
  }

  for (const listener of pendingOrderListeners.get(key) || []) {
    listener();
  }
};

export const subscribeToPendingCheckoutOrderId = (userId, listener) => {
  const key = getStorageKey(userId);
  if (!key) return () => {};

  const listeners = pendingOrderListeners.get(key) || new Set();
  listeners.add(listener);
  pendingOrderListeners.set(key, listeners);

  const onStorage = (event) => {
    if (event.key === key) listener();
  };
  try {
    globalThis.window?.addEventListener("storage", onStorage);
  } catch {
    // The local subscription remains available if window storage is blocked.
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) pendingOrderListeners.delete(key);
    try {
      globalThis.window?.removeEventListener("storage", onStorage);
    } catch {
      // Ignore unavailable browser storage APIs during cleanup.
    }
  };
};
