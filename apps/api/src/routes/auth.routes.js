import { Router } from "express";
import passport from "passport";

import {
  forgotPassword,
  loginUser,
  logoutUser,
  refreshAccessToken,
  registerUser,
  resetPassword,
  updateUserProfile,
  changePassword,
  verifyEmail,
  resendVerificationEmail,
} from "../controllers/auth.controller.js";

import { googleAuthSuccess } from "../controllers/google-auth.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";
import { createAuthRateLimiter } from "../middlewares/auth-rate-limit.middleware.js";

const router = Router();

const authStrictLimiter = createAuthRateLimiter({
  limit: 20,
  windowMs: 15 * 60 * 1000,
});

const authRefreshLimiter = createAuthRateLimiter({
  limit: 60,
  windowMs: 15 * 60 * 1000,
});

// Google Authentication
router.get("/google", (req, res, next) => {
  const nextPath = typeof req.query.next === "string" ? req.query.next : "";
  if (
    req.session &&
    nextPath.startsWith("/") &&
    !nextPath.startsWith("//") &&
    !nextPath.includes("\\")
  ) {
    req.session.authReturnTo = nextPath;
  }

  req.session?.save((error) => {
    if (error) return next(error);
    return passport.authenticate("google", {
      scope: ["profile", "email"],
    })(req, res, next);
  });
});

// Google Authentication Callback
router.get("/google/callback", (req, res, next) => {
  passport.authenticate("google", { session: false }, (error, user, info) => {
    if (error) {
      return next(error);
    }

    if (!user) {
      const clientUrl = process.env.CLIENT_URL?.split(",")[0].trim();

      if (!clientUrl) {
        return next(new Error("CLIENT_URL is missing"));
      }

      const failureUrl = new URL(clientUrl);
      failureUrl.pathname = "/login";
      failureUrl.search = "";
      failureUrl.searchParams.set("google", "failed");

      return res.redirect(failureUrl.toString());
    }

    req.user = user;

    return googleAuthSuccess(req, res, next);
  })(req, res, next);
});

// Register
router.post("/register", authStrictLimiter, registerUser);

// Email Verification
router.post("/verify-email", authStrictLimiter, verifyEmail);
router.post("/resend-verification", authStrictLimiter, resendVerificationEmail);

// Login / Logout
router.post("/login", authStrictLimiter, loginUser);
router.post("/refresh", authRefreshLimiter, refreshAccessToken);
router.post("/logout", logoutUser);

// Password
router.post("/forgot-password", authStrictLimiter, forgotPassword);
router.post("/reset-password", authStrictLimiter, resetPassword);

// Current User
router.get("/me", authenticate, (req, res) => {
  return res.status(200).json({
    success: true,
    message: "User authenticated successfully",
    user: req.user,
  });
});

// Profile
router.patch("/me", authenticate, updateUserProfile);
router.patch("/change-password", authenticate, changePassword);

export default router;
