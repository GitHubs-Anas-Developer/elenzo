import { createAsyncThunk } from "@reduxjs/toolkit";

import cartService from "@/services/cartService";
import shoppingService from "@/services/shoppingService";
import wishlistService from "@/services/wishlistService";
import {
  clearGuestShoppingAfterSync,
  readGuestShopping,
} from "@/lib/guestShopping.mjs";
import { fetchCart } from "./cartThunks";
import { fetchWishlist } from "./wishlistThunks";

const getErrorMessage = (error) =>
  error?.response?.data?.message || error?.message || "Shopping data could not be synchronized.";

const toGuestCart = (items = []) => ({
  _id: "guest-cart",
  isGuest: true,
  items,
});

const toGuestWishlist = (products = []) => ({
  _id: "guest-wishlist",
  isGuest: true,
  products,
});

export const initializeShopping = createAsyncThunk(
  "shopping/initialize",
  async (_, { dispatch, getState, rejectWithValue }) => {
    const isAuthenticated = Boolean(getState().auth?.isAuthenticated);

    try {
      const snapshot = readGuestShopping();

      if (isAuthenticated && (snapshot.cart.length || snapshot.wishlist.length)) {
        const canonical = await shoppingService.validateGuestShopping(snapshot);
        dispatch({
          type: "cart/guestHydrated",
          payload: toGuestCart(canonical.cart || []),
        });
        dispatch({
          type: "wishlist/guestHydrated",
          payload: toGuestWishlist(canonical.wishlist || []),
        });

        const response = await shoppingService.syncGuestShopping(snapshot);
        if (!response?.success) {
          throw new Error(response?.message || "Guest shopping sync failed.");
        }
        clearGuestShoppingAfterSync(snapshot.syncId);
      }

      if (isAuthenticated) {
        await Promise.all([
          dispatch(fetchCart()).unwrap(),
          dispatch(fetchWishlist()).unwrap(),
        ]);
      } else {
        const snapshotNow = readGuestShopping();
        const canonical = await shoppingService.validateGuestShopping(snapshotNow);
        dispatch({
          type: "cart/guestHydrated",
          payload: toGuestCart(canonical.cart || []),
        });
        dispatch({
          type: "wishlist/guestHydrated",
          payload: toGuestWishlist(canonical.wishlist || []),
        });
      }

      return { isAuthenticated };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const retryShoppingSync = createAsyncThunk(
  "shopping/retrySync",
  async (_, { dispatch, rejectWithValue }) => {
    try {
      const snapshot = readGuestShopping();
      if (snapshot.cart.length || snapshot.wishlist.length) {
        const canonical = await shoppingService.validateGuestShopping(snapshot);
        dispatch({ type: "cart/guestHydrated", payload: toGuestCart(canonical.cart || []) });
        dispatch({ type: "wishlist/guestHydrated", payload: toGuestWishlist(canonical.wishlist || []) });
        const response = await shoppingService.syncGuestShopping(snapshot);
        if (!response?.success) {
          throw new Error(response?.message || "Guest shopping sync failed.");
        }
        clearGuestShoppingAfterSync(snapshot.syncId);
      }

      await Promise.all([
        dispatch(fetchCart()).unwrap(),
        dispatch(fetchWishlist()).unwrap(),
      ]);
      return true;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);
