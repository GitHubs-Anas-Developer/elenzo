import { createAsyncThunk } from "@reduxjs/toolkit";

import shoppingService from "@/services/shoppingService";
import wishlistService from "@/services/wishlistService";
import { readGuestShopping, writeGuestShopping } from "@/lib/guestShopping.mjs";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const guestWishlist = (products = []) => ({
  _id: "guest-wishlist",
  isGuest: true,
  products,
});

const getProductId = (product) =>
  String(product?._id || product?.id || product || "").toLowerCase();

const validateWishlist = async (wishlist) => {
  const validated = await shoppingService.validateGuestShopping({ cart: [], wishlist });
  return validated.wishlist || [];
};

const assertAccountShoppingReady = (state) => {
  if (
    state.auth?.isAuthenticated &&
    !["ready", "failed"].includes(state.shopping?.status)
  ) {
    throw new Error("Your saved wishlist is still being synchronized. Please try again shortly.");
  }
};

export const fetchWishlist = createAsyncThunk(
  "wishlist/fetchWishlist",
  async (_, { getState, rejectWithValue }) => {
    try {
      if (
        getState().auth?.isAuthenticated &&
        getState().shopping?.status !== "failed"
      ) {
        const response = await wishlistService.getWishlist();
        return response.data;
      }

      const snapshot = readGuestShopping();
      return guestWishlist(await validateWishlist(snapshot.wishlist));
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to fetch wishlist"));
    }
  },
);

export const addToWishlist = createAsyncThunk(
  "wishlist/addToWishlist",
  async (productId, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      assertAccountShoppingReady(state);
      if (
        state.auth?.isAuthenticated &&
        state.shopping?.status !== "failed"
      ) {
        const response = await wishlistService.addToWishlist(productId);
        return response.data;
      }

      const normalizedId = getProductId(productId);
      const snapshot = readGuestShopping();
      const wishlist = [...new Set([...snapshot.wishlist, normalizedId])];
      const products = await validateWishlist(wishlist);
      const savedProduct = products.find((product) => getProductId(product) === normalizedId);
      if (!savedProduct || savedProduct.isActive === false) {
        throw new Error("Product is unavailable and could not be saved.");
      }

      writeGuestShopping({ wishlist });
      return guestWishlist(products);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to add product to wishlist"));
    }
  },
);

export const removeFromWishlist = createAsyncThunk(
  "wishlist/removeFromWishlist",
  async (productId, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      assertAccountShoppingReady(state);
      if (
        state.auth?.isAuthenticated &&
        state.shopping?.status !== "failed"
      ) {
        const response = await wishlistService.removeFromWishlist(productId);
        return response.data;
      }

      const normalizedId = getProductId(productId);
      const snapshot = readGuestShopping();
      const wishlist = snapshot.wishlist.filter((id) => id !== normalizedId);
      writeGuestShopping({ wishlist });
      const products = getState().wishlist?.products?.filter(
        (product) => getProductId(product) !== normalizedId,
      ) || [];
      return guestWishlist(products);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to remove product from wishlist"));
    }
  },
);

export const clearWishlist = createAsyncThunk(
  "wishlist/clearWishlist",
  async (_, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      assertAccountShoppingReady(state);
      if (
        state.auth?.isAuthenticated &&
        state.shopping?.status !== "failed"
      ) {
        const response = await wishlistService.clearWishlist();
        return response.data;
      }

      writeGuestShopping({ wishlist: [] });
      return guestWishlist([]);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to clear wishlist"));
    }
  },
);
