import express from "express";

import {
  createPayment,
  retryCustomerPayment,
  verifyCustomerPayment,
  razorpayWebhook,
  processRefund,
  syncOrderRefund,
  syncReturnRefund,
  fetchAdminOrderPaymentDetails,
  fetchAdminPayments,
  fetchAdminRefunds,
} from "../controllers/payment.controller.js";

import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import { createUserRateLimiter } from "../middlewares/payment-rate-limit.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

import {
  initiatePaymentSchema,
  refundPaymentSchema,
  syncOrderRefundSchema,
  syncReturnRefundSchema,
  verifyPaymentSchema,
} from "../validators/payment.validator.js";
import { orderIdSchema } from "../validators/order.validator.js";

const router = express.Router();
const limitPaymentInitiations = createUserRateLimiter({ limit: 10 });
const limitPaymentVerifications = createUserRateLimiter({ limit: 20 });

// Razorpay Webhook (Public)
router.post("/webhook", razorpayWebhook);

// Customer Payment Routes
router.use(authenticate);

// Admin Payment & Refund Inspection / Action Routes
router.get(
  "/admin/transactions",
  authorize("admin"),
  fetchAdminPayments,
);

router.get(
  "/admin/refunds",
  authorize("admin"),
  fetchAdminRefunds,
);

router.get(
  "/admin/order/:orderId",
  authorize("admin"),
  validate(orderIdSchema, "params"),
  fetchAdminOrderPaymentDetails,
);

router.post(
  "/admin/refund",
  authorize("admin"),
  validate(refundPaymentSchema, "body"),
  processRefund,
);

router.post(
  "/admin/refund/sync",
  authorize("admin"),
  validate(syncOrderRefundSchema, "body"),
  syncOrderRefund,
);

router.post(
  "/admin/return-refund/sync",
  authorize("admin"),
  validate(syncReturnRefundSchema, "body"),
  syncReturnRefund,
);

router.post(
  "/initiate",
  limitPaymentInitiations,
  validate(initiatePaymentSchema, "body"),
  createPayment,
);

router.post(
  "/retry",
  limitPaymentInitiations,
  validate(initiatePaymentSchema, "body"),
  retryCustomerPayment,
);

router.post(
  "/verify",
  limitPaymentVerifications,
  validate(verifyPaymentSchema, "body"),
  verifyCustomerPayment,
);

export default router;
