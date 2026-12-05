import { createAsyncThunk } from "@reduxjs/toolkit";

import cartService from "@/services/cartService";
import shoppingService from "@/services/shoppingService";
import {
  getGuestCartItemId,
  getProductIdFromCartItem,
  getVariantIdFromCartItem,
  readGuestShopping,
  writeGuestShopping,
} from "@/lib/guestShopping.mjs";
import { trackAnalyticsEvent } from "@/lib/analyticsTracking";

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const guestCart = (items = []) => ({
  _id: "guest-cart",
  isGuest: true,
  items,
});

const toApiCart = (items) =>
  items.map(({ productId, variantId, quantity }) => ({
    productId,
    variantId,
    quantity,
  }));

const validateCart = async (cart) => {
  const validated = await shoppingService.validateGuestShopping({ cart, wishlist: [] });
  return validated.cart || [];
};

const assertAccountShoppingReady = (state) => {
  if (
    state.auth?.isAuthenticated &&
    !["ready", "failed"].includes(state.shopping?.status)
  ) {
    throw new Error("Your saved cart is still being synchronized. Please try again shortly.");
  }
};

const ensureGuestItemsAvailable = (items, cart) => {
  for (const entry of cart) {
    const validated = items.find(
      (item) =>
        getProductIdFromCartItem(item).toLowerCase() === entry.productId &&
        getVariantIdFromCartItem(item).toLowerCase() === entry.variantId,
    );
    if (!validated?.isAvailable) {
      throw new Error("This product option is no longer available.");
    }
    if (entry.quantity > Number(validated.availableStock || 0)) {
      throw new Error(`Only ${validated.availableStock} item(s) are available.`);
    }
  }
};

export const fetchCart = createAsyncThunk(
  "cart/fetchCart",
  async (_, { getState, rejectWithValue }) => {
    try {
      if (
        getState().auth?.isAuthenticated &&
        getState().shopping?.status !== "failed"
      ) {
        const response = await cartService.getCart();
        return response.data;
      }

      const snapshot = readGuestShopping();
      const items = await validateCart(toApiCart(snapshot.cart));
      return guestCart(items);
    } catch (error) {
      return rejectWithValue(errorMessage(error, "Failed to fetch cart"));
    }
  },
);

export const addToCart = createAsyncThunk(
  "cart/addToCart",
  async (itemData, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      assertAccountShoppingReady(state);
      const { productId, variantId, quantity = 1 } = itemData || {};
      if (
        state.auth?.isAuthenticated &&
        state.shopping?.status !== "failed"
      ) {
        const response = await cartService.addToCart({ productId, variantId, quantity });
        void trackAnalyticsEvent("add_to_cart", {
          path: typeof window === "undefined" ? "/" : window.location?.pathname || "/",
          productId: String(productId),
        });
        return response.data;
      }

      const snapshot = readGuestShopping();
      const normalizedProductId = String(productId || "").toLowerCase();
      const normalizedVariantId = String(variantId || "").toLowerCase();
      const line = snapshot.cart.find(
        (item) => item.productId === normalizedProductId &&
          item.variantId === normalizedVariantId,
      );
      const nextQuantity = (line?.quantity || 0) + Number(quantity);
      if (!Number.isInteger(nextQuantity) || nextQuantity < 1 || nextQuantity > 100) {
        throw new Error("Quantity must be between 1 and 100.");
      }

      const nextCart = [
        ...snapshot.cart.filter(
          (item) => item.productId !== normalizedProductId ||
            item.variantId !== normalizedVariantId,
        ),
        { productId: normalizedProductId, variantId: normalizedVariantId, quantity: nextQuantity },
      ];
      const items = await validateCart(toApiCart(nextCart));
      ensureGuestItemsAvailable(items, nextCart);
      writeGuestShopping({ cart: nextCart });
      void trackAnalyticsEvent("add_to_cart", {
        path: typeof window === "undefined" ? "/" : window.location?.pathname || "/",
        productId: normalizedProductId,
      });
      return guestCart(items);
    } catch (error) {
      return rejectWithValue(errorMessage(error, "Failed to add product to cart"));
    }
  },
);

export const updateCartItem = createAsyncThunk(
  "cart/updateCartItem",
  async ({ itemId, quantity }, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      assertAccountShoppingReady(state);
      if (
        state.auth?.isAuthenticated &&
        state.shopping?.status !== "failed"
      ) {
        const response = await cartService.updateCartItem(itemId, quantity);
        return response.data;
      }

      const currentItem = getState().cart?.items?.find(
        (item) => String(item?._id) === String(itemId),
      );
      const productId = getProductIdFromCartItem(currentItem);
      const variantId = getVariantIdFromCartItem(currentItem);
      if (!productId || !variantId) throw new Error("Cart item could not be found.");

      const snapshot = readGuestShopping();
      const nextCart = snapshot.cart.map((item) =>
        item.productId === productId.toLowerCase() && item.variantId === variantId.toLowerCase()
          ? { ...item, quantity: Number(quantity) }
          : item,
      );
      if (Number(quantity) > 100) throw new Error("Quantity cannot exceed 100.");

      const items = await validateCart(toApiCart(nextCart));
      ensureGuestItemsAvailable(items, nextCart);
      writeGuestShopping({ cart: nextCart });
      return guestCart(items);
    } catch (error) {
      return rejectWithValue(errorMessage(error, "Failed to update cart item"));
    }
  },
);

export const removeCartItem = createAsyncThunk(
  "cart/removeCartItem",
  async (itemId, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      assertAccountShoppingReady(state);
      const currentItem = state.cart?.items?.find(
        (item) => String(item?._id) === String(itemId),
      );
      const productId = getProductIdFromCartItem(currentItem);
      if (
        state.auth?.isAuthenticated &&
        state.shopping?.status !== "failed"
      ) {
        const response = await cartService.removeCartItem(itemId);
        if (productId) {
          void trackAnalyticsEvent("remove_from_cart", {
            path: typeof window === "undefined" ? "/" : window.location?.pathname || "/",
            productId,
          });
        }
        return response.data;
      }

      const variantId = getVariantIdFromCartItem(currentItem);
      const snapshot = readGuestShopping();
      if (!productId || !variantId) throw new Error("Cart item could not be found.");
      const nextCart = snapshot.cart.filter(
        (item) => item.productId !== productId.toLowerCase() ||
          item.variantId !== variantId.toLowerCase(),
      );
      writeGuestShopping({ cart: nextCart });
      const items = getState().cart?.items?.filter(
        (item) => String(item?._id) !== String(itemId),
      ) || [];
      void trackAnalyticsEvent("remove_from_cart", {
        path: typeof window === "undefined" ? "/" : window.location?.pathname || "/",
        productId,
      });
      return guestCart(items.map((item) => ({
        ...item,
        _id: getGuestCartItemId(
          getProductIdFromCartItem(item),
          getVariantIdFromCartItem(item),
        ),
      })));
    } catch (error) {
      return rejectWithValue(errorMessage(error, "Failed to remove cart item"));
    }
  },
);

export const clearCart = createAsyncThunk(
  "cart/clearCart",
  async (_, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      assertAccountShoppingReady(state);
      if (
        state.auth?.isAuthenticated &&
        state.shopping?.status !== "failed"
      ) {
        const response = await cartService.clearCart();
        return response.data;
      }

      writeGuestShopping({ cart: [] });
      return guestCart([]);
    } catch (error) {
      return rejectWithValue(errorMessage(error, "Failed to clear cart"));
    }
  },
);
