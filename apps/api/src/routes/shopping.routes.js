import express from "express";

import {
  mergeGuestShopping,
  validateGuestShopping,
} from "../controllers/shopping.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  syncGuestShoppingSchema,
  validateGuestShoppingSchema,
} from "../validators/shopping.validator.js";

const router = express.Router();

router.post(
  "/validate-guest",
  validate(validateGuestShoppingSchema, "body"),
  validateGuestShopping,
);

router.post(
  "/sync-guest",
  authenticate,
  validate(syncGuestShoppingSchema, "body"),
  mergeGuestShopping,
);

export default router;
