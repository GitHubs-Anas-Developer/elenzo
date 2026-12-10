import express from "express";

import {
  getAdminProducts,
  getAdminProductById,
  generateProductAI,
} from "../controllers/admin-product.controller.js";

import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import { createUserRateLimiter } from "../middlewares/payment-rate-limit.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { productIdSchema } from "../validators/product.validator.js";
import { aiGenerateProductRequestSchema } from "../validators/ai-product.validator.js";

const router = express.Router();

const aiGenerateLimiter = createUserRateLimiter({
  limit: 25,
  windowMs: 15 * 60 * 1000,
});

// All admin product routes require admin authentication
router.use(authenticate, authorize("admin"));

// Smart AI product content generation / section regeneration
router.post(
  "/ai-generate",
  aiGenerateLimiter,
  validate(aiGenerateProductRequestSchema, "body"),
  generateProductAI,
);

// Get all products (including inactive products)
router.get("/", getAdminProducts);

// Get single product (including inactive products)
router.get(
  "/:productId",
  validate(productIdSchema, "params"),
  getAdminProductById,
);

export default router;
