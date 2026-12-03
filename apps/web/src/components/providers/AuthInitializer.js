"use client";

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import { fetchCurrentUser } from "@/store/thunks/authThunks";
import { initializeShopping } from "@/store/thunks/shoppingThunks";

export default function AuthInitializer({ children }) {
  const dispatch = useDispatch();

  const { isAuthenticated, isInitialized } = useSelector((state) => state.auth);

  // Initialize authentication
  useEffect(() => {
    dispatch(fetchCurrentUser());
  }, [dispatch]);

  // Load guest shopping locally or merge it before loading the account data.
  useEffect(() => {
    if (!isInitialized) return;

    dispatch(initializeShopping());
  }, [dispatch, isAuthenticated, isInitialized]);

  return children;
}
