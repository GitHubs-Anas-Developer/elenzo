import express from "express";
import {
  heartbeat,
  trackEvent,
  trackPurchase,
} from "../controllers/analytics.controller.js";
import { analyticsRateLimit } from "../middlewares/analytics-rate-limit.middleware.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/track", analyticsRateLimit, trackEvent);
router.post("/heartbeat", analyticsRateLimit, heartbeat);
router.post("/purchase", analyticsRateLimit, authenticate, trackPurchase);

export default router;
