const STORAGE_PREFIX = "elenzo.checkout-request.v1";

const createRequestId = () => {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const segment = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, "0");
  return `${segment()}${segment()}-${segment()}-4${segment().slice(1)}-a${segment().slice(1)}-${segment()}${segment()}${segment()}`;
};

const getKey = (userId) => `${STORAGE_PREFIX}:${String(userId || "customer")}`;

export const getCheckoutRequestId = (userId, storage) => {
  let currentStorage = storage;
  if (!currentStorage && typeof window !== "undefined") {
    try {
      currentStorage = window.sessionStorage;
    } catch {
      currentStorage = null;
    }
  }

  const key = getKey(userId);
  try {
    const existing = currentStorage?.getItem(key);
    if (existing) return existing;
  } catch {
    // Use a fresh in-memory id if browser storage is unavailable.
  }

  const requestId = createRequestId();
  try {
    currentStorage?.setItem(key, requestId);
  } catch {
    // Checkout still proceeds; backend validation remains authoritative.
  }
  return requestId;
};

export const clearCheckoutRequestId = (userId, requestId, storage) => {
  let currentStorage = storage;
  if (!currentStorage && typeof window !== "undefined") {
    try {
      currentStorage = window.sessionStorage;
    } catch {
      currentStorage = null;
    }
  }

  const key = getKey(userId);
  try {
    if (currentStorage?.getItem(key) === requestId) {
      currentStorage.removeItem(key);
      return true;
    }
  } catch {
    return false;
  }
  return false;
};

export const checkoutRequestStorageKey = getKey;
