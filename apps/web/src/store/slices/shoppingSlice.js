import { createSlice } from "@reduxjs/toolkit";
import { initializeShopping, retryShoppingSync } from "../thunks/shoppingThunks";

const initialState = {
  status: "idle",
  error: null,
};

const shoppingSlice = createSlice({
  name: "shopping",
  initialState,
  reducers: {
    resetShoppingStatus: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(initializeShopping.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(initializeShopping.fulfilled, (state) => {
        state.status = "ready";
        state.error = null;
      })
      .addCase(initializeShopping.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Shopping data could not be synchronized.";
      })
      .addCase(retryShoppingSync.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(retryShoppingSync.fulfilled, (state) => {
        state.status = "ready";
        state.error = null;
      })
      .addCase(retryShoppingSync.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Shopping data could not be synchronized.";
      });
  },
});

export const { resetShoppingStatus } = shoppingSlice.actions;
export default shoppingSlice.reducer;
