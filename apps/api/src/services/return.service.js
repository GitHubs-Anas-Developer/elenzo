import crypto from "crypto";
import mongoose from "mongoose";

import Order from "../models/order.model.js";
import Return from "../models/return.model.js";
import Product from "../models/product.model.js";
import User from "../models/user.model.js";
import { createError } from "../utils/createError.js";
import { updateVariantStock } from "./inventory.service.js";
import Payment from "../models/payment.model.js";
import PaymentRefund from "../models/payment-refund.model.js";
import razorpay from "../config/razorpay.js";
import { createNotification } from "./notification.service.js";
import { uploadImage, deleteImage } from "./cloudinary.service.js";
import {
  createRazorpayRefund,
  fetchRazorpayRefund,
  toPaise,
} from "../utils/razorpayGateway.js";


const RETURN_WINDOW_DAYS = 7;
const RETURN_STATUSES = [
  "Requested",
  "Approved",
  "Rejected",
  "ProductReceived",
  "InspectionPassed",
  "InspectionFailed",
  "RefundProcessing",
  "Refunded",
];

const RESERVED_RETURN_STATUSES = [
  "Requested",
  "Approved",
  "ProductReceived",
  "InspectionPassed",
  "RefundProcessing",
  "Refunded",
];

const roundMoney = (amount) =>
  Math.round((amount + Number.EPSILON) * 100) / 100;

const generateReturnNumber = () => {
  const randomCode = crypto.randomBytes(4).toString("hex").toUpperCase();

  return `RET-${Date.now()}-${randomCode}`;
};

const getItemKey = (productId, variantId) =>
  `${productId.toString()}_${variantId.toString()}`;

const safeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);

const appendReturnHistory = (returnRequest, status, description, changedBy, source) => {
  returnRequest.history.push({
    status,
    description,
    changedBy: changedBy || null,
    source,
    timestamp: new Date(),
  });
};

export const sendReturnUpdate = async (
  returnRequest,
  { title, message, type, notifyAdmins = false, eventKey = "update" },
) => {
  try {
    const customer = await User.findById(returnRequest.user)
      .select("name email")
      .lean();
    const recipients = [returnRequest.user];
    if (notifyAdmins) {
      const admins = await User.find({ role: "admin", isActive: true })
        .select("_id")
        .lean();
      recipients.push(...admins.map((admin) => admin._id));
    }

    await Promise.allSettled(
      recipients.map((recipient) =>
        createNotification({
          recipient,
          title,
          message,
          type,
          relatedId: returnRequest._id,
          relatedModel: "Return",
          dedupeKey: `return:${returnRequest._id}:${eventKey}:${recipient}`,
        }),
      ),
    );

    if (customer?.email) {
      const { sendEmail } = await import("./email.service.js");
      const escapedName = safeHtml(customer.name || "Customer");
      const escapedNumber = safeHtml(returnRequest.returnNumber);
      await sendEmail({
        to: customer.email,
        subject: `${title} · ${returnRequest.returnNumber}`,
        text: `Hello ${customer.name || "Customer"},\n\n${message}\n\nReturn ${returnRequest.returnNumber}`,
        html: `<div style="font-family:Arial,sans-serif;color:#101828;max-width:600px;margin:auto;padding:28px"><p>Hello ${escapedName},</p><h2 style="color:#0755E9">${safeHtml(title)}</h2><p>${safeHtml(message)}</p><p style="color:#64748B">Return reference: <strong>${escapedNumber}</strong></p><p>ELENZO Customer Care</p></div>`,
      });
    }
  } catch (error) {
    console.error(`Return update delivery failed (${returnRequest.returnNumber}):`, error.message);
  }
};

const recordReturnGatewayError = async ({ returnId, refundId, paymentId, error }) => {
  const session = await mongoose.startSession();
  let returnUpdate = null;
  try {
    await session.withTransaction(async () => {
      const returnRequest = await Return.findById(returnId).session(session);
      const refund = await PaymentRefund.findById(refundId).session(session);
      const payment = await Payment.findById(paymentId).session(session);
      if (!returnRequest || !refund || !payment) {
        throw createError("Refund reconciliation records were not found", 404);
      }
      const now = new Date();

      if (error?.isUncertain) {
        refund.uncertainState = true;
        refund.failureReason = error.message || "Razorpay refund status is uncertain";
        await refund.save({ session });
        payment.refundReconciliationRequired = true;
        payment.refundReconciliationReason = [payment.refundReconciliationReason, `Return refund attempt ${refund.attempt} needs gateway verification`].filter(Boolean).join(" | ");
        payment.refundReconciliationAt = now;
        await payment.save({ session });
        returnRequest.history.push({
          status: "RefundProcessing",
          description: `Refund needs manual gateway verification: ${refund.failureReason}`,
          changedBy: null,
          source: "SYSTEM",
          timestamp: now,
        });
        await returnRequest.save({ session });
        returnUpdate = {
          title: "Return refund needs attention",
          message: `We could not confirm the refund request for ${returnRequest.returnNumber}. Our team is checking its payment status; please do not retry or send another payment.`,
          type: "RETURN_ATTENTION",
          eventKey: `refund-uncertain-${refund.attempt}`,
        };
        return;
      }

      const releasedPayment = refund.reservationReleasedAt
        ? payment
        : await Payment.findOneAndUpdate(
            { _id: payment._id, reservedRefundAmount: { $gte: refund.amount } },
            { $inc: { reservedRefundAmount: -refund.amount } },
            { new: true, session },
          );
      if (!releasedPayment) {
        payment.refundReconciliationRequired = true;
        payment.refundReconciliationReason = [payment.refundReconciliationReason, `Unable to release return refund reservation for attempt ${refund.attempt}`].filter(Boolean).join(" | ");
        payment.refundReconciliationAt = now;
        await payment.save({ session });
        refund.uncertainState = true;
        refund.failureReason = "Unable to safely release the refund reservation";
        await refund.save({ session });
        returnRequest.history.push({
          status: "RefundProcessing",
          description: "Refund reservation needs manual reconciliation; no retry was started",
          changedBy: null,
          source: "SYSTEM",
          timestamp: new Date(),
        });
        await returnRequest.save({ session });
        returnUpdate = {
          title: "Return refund needs attention",
          message: `We could not safely reconcile the refund for ${returnRequest.returnNumber}. Our team will review the payment status before any retry.`,
          type: "RETURN_ATTENTION",
          eventKey: `reservation-reconciliation-${refund.attempt}`,
        };
        return;
      }

      refund.status = "Failed";
      refund.providerStatus = "failed";
      refund.providerStatusCheckedAt = now;
      refund.failureReason = error.message || "Razorpay rejected the refund";
      refund.uncertainState = false;
      refund.reservationReleasedAt = refund.reservationReleasedAt || now;
      await refund.save({ session });

      const activeRefunds = await PaymentRefund.countDocuments({
        payment: payment._id,
        _id: { $ne: refund._id },
        status: { $in: ["Pending", "Processing"] },
      }).session(session);
      if (activeRefunds === 0 && releasedPayment.status === "RefundPending") {
        releasedPayment.status = Number(releasedPayment.refundedAmount || 0) > 0 ? "PartiallyRefunded" : "Paid";
        await releasedPayment.save({ session });
      }

      if (returnRequest.status === "RefundProcessing" && returnRequest.paymentRefund?.toString() === refund._id.toString()) {
        returnRequest.status = "InspectionPassed";
        returnRequest.history.push({
          status: "InspectionPassed",
          description: `Razorpay rejected the refund request: ${refund.failureReason}. A retry is available.`,
          changedBy: null,
          source: "SYSTEM",
          timestamp: now,
        });
        await returnRequest.save({ session });
        returnUpdate = {
          title: "Return refund needs attention",
          message: `Razorpay rejected the refund for ${returnRequest.returnNumber}. The failure was confirmed and an admin may safely retry.`,
          type: "RETURN_ATTENTION",
          eventKey: `refund-failed-${refund.attempt}`,
        };
      }
    });
  } finally {
    await session.endSession();
  }
  if (returnUpdate) {
    const currentReturn = await Return.findById(returnId);
    if (currentReturn) await sendReturnUpdate(currentReturn, returnUpdate);
  }
};

export const requestReturn = async (userId, data) => {
  const { orderId, reason, description = "", items } = data;

  // 1. Validate IDs.
  if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(orderId)) {
    throw createError("Invalid user or order ID", 400);
  }

  // 2. Validate items.
  if (!Array.isArray(items) || items.length === 0) {
    throw createError("At least one return item is required", 400);
  }

  // 3. Prevent duplicate product + variant entries.
  const requestedKeys = new Set();

  for (const item of items) {
    if (
      !mongoose.isValidObjectId(item.productId) ||
      !mongoose.isValidObjectId(item.variantId) ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1
    ) {
      throw createError("Invalid return item details", 400);
    }

    const key = getItemKey(item.productId, item.variantId);

    if (requestedKeys.has(key)) {
      throw createError("Duplicate return items are not allowed", 400);
    }

    requestedKeys.add(key);
  }

  const session = await mongoose.startSession();

  let createdReturn = null;

  try {
    await session.withTransaction(async () => {
      // 4. Find customer's order.
      const order = await Order.findOne({
        _id: orderId,
        user: userId,
      }).session(session);

      if (!order) {
        throw createError("Order not found", 404);
      }

      // 5. Validate delivery status.
      if (order.orderStatus !== "Delivered") {
        throw createError("Only delivered orders can be returned", 400);
      }

      if (!order.deliveredAt) {
        throw createError("Order delivery date is unavailable", 400);
      }

      // 6. Validate 7-day return window.
      const returnDeadline =
        new Date(order.deliveredAt).getTime() +
        RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;

      if (Date.now() > returnDeadline) {
        throw createError("The 7-day return window has expired", 400);
      }

      const productIds = [...new Set(items.map((item) => item.productId))];
      const eligibleProducts = await Product.find({ _id: { $in: productIds } })
        .select("_id returnEligible")
        .session(session)
        .lean();
      const eligibleProductIds = new Set(
        eligibleProducts
          .filter((product) => product.returnEligible !== false)
          .map((product) => product._id.toString()),
      );

      // 7. Atomically increment version.
      // Supports both old orders without returnRequestVersion
      // and new orders with returnRequestVersion.
      const currentVersion = order.returnRequestVersion ?? 0;

      const versionFilter =
        currentVersion === 0
          ? {
              $or: [
                { returnRequestVersion: 0 },
                { returnRequestVersion: { $exists: false } },
              ],
            }
          : {
              returnRequestVersion: currentVersion,
            };

      const updatedOrder = await Order.findOneAndUpdate(
        {
          _id: order._id,
          ...versionFilter,
        },
        {
          $inc: { returnRequestVersion: 1 },
        },
        {
          new: true,
          session,
        },
      );

      if (!updatedOrder) {
        throw createError(
          "Order was updated by another request. Please try again",
          409,
        );
      }

      // 8. Get previous returns that reserve quantities.
      const previousReturns = await Return.find({
        order: order._id,
        status: { $in: RESERVED_RETURN_STATUSES },
      })
        .select("items")
        .session(session)
        .lean();

      const previouslyRequested = new Map();

      for (const previousReturn of previousReturns) {
        for (const previousItem of previousReturn.items) {
          const key = getItemKey(previousItem.product, previousItem.variantId);

          const currentQuantity = previouslyRequested.get(key) || 0;

          previouslyRequested.set(
            key,
            currentQuantity + previousItem.returnQuantity,
          );
        }
      }

      // 9. Calculate refund amount and prepare return items.
      const returnItems = [];
      let totalRefundAmount = 0;

      const orderSubtotal = Number(order.subtotal || 0);
      const orderDiscount = Number(order.discount || 0);

      for (const requestedItem of items) {
        const orderItem = order.items.find(
          (item) =>
            item.product.toString() === requestedItem.productId &&
            item.variantId.toString() === requestedItem.variantId,
        );

        if (!orderItem) {
          throw createError(
            "Product or variant does not belong to this order",
            400,
          );
        }

        if (!eligibleProductIds.has(orderItem.product.toString())) {
          throw createError(
            `${orderItem.productName} is not eligible for return`,
            400,
          );
        }

        const key = getItemKey(
          requestedItem.productId,
          requestedItem.variantId,
        );

        const alreadyRequested = previouslyRequested.get(key) || 0;

        const availableQuantity = orderItem.quantity - alreadyRequested;

        if (requestedItem.quantity > availableQuantity) {
          throw createError(
            `Only ${Math.max(availableQuantity, 0)} quantity available for return`,
            400,
          );
        }

        // 10. Calculate original item subtotal.
        const itemSubtotal = Number(
          orderItem.subtotal || orderItem.sellingPrice * orderItem.quantity,
        );

        const unitPrice = Number(orderItem.sellingPrice);

        if (
          !Number.isFinite(itemSubtotal) ||
          !Number.isFinite(unitPrice) ||
          itemSubtotal <= 0 ||
          unitPrice <= 0
        ) {
          throw createError("Invalid order item pricing", 400);
        }

        // 11. Proportional coupon discount allocation.
        const itemDiscount =
          orderSubtotal > 0
            ? (orderDiscount * itemSubtotal) / orderSubtotal
            : 0;

        const allocatedDiscount = roundMoney(
          itemDiscount * (requestedItem.quantity / orderItem.quantity),
        );

        // 12. Calculate refund amount.
        const refundAmount = roundMoney(
          unitPrice * requestedItem.quantity - allocatedDiscount,
        );

        if (!Number.isFinite(refundAmount) || refundAmount <= 0) {
          throw createError("Invalid refund amount", 400);
        }

        returnItems.push({
          product: orderItem.product,
          productName: orderItem.productName,
          slug: orderItem.slug,
          thumbnail:
            typeof orderItem.thumbnail === "string"
              ? orderItem.thumbnail
              : orderItem.thumbnail?.url || "",
          variantId: orderItem.variantId,
          sku: orderItem.sku,
          attributes: orderItem.attributes || {},
          orderedQuantity: orderItem.quantity,
          returnQuantity: requestedItem.quantity,
          unitPrice,
          allocatedDiscount,
          refundAmount,
        });

        totalRefundAmount = roundMoney(totalRefundAmount + refundAmount);
      }

      // 13. Determine refund method.
      const refundMethod =
        order.paymentMethod === "Online" ? "Razorpay" : "Manual";

      // 14. Create return request.
      const [newReturn] = await Return.create(
        [
          {
            returnNumber: generateReturnNumber(),
            order: order._id,
            user: order.user,
            items: returnItems,
            reason,
            description,
            status: "Requested",
            refundAmount: totalRefundAmount,
            refundMethod,
            history: [
              {
                status: "Requested",
                description: "Return request submitted by customer",
                changedBy: userId,
                source: "CUSTOMER",
              },
            ],
          },
        ],
        { session },
      );

      createdReturn = newReturn;
    });

    await sendReturnUpdate(createdReturn, {
      title: "Return request submitted",
      message: `Your return request ${createdReturn.returnNumber} is under review.`,
      type: "RETURN_REQUESTED",
      notifyAdmins: true,
      eventKey: "requested",
    });

    return createdReturn;
  } finally {
    await session.endSession();
  }
};

export const getAdminReturns = async (query = {}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const sortOrder = query.sort === "oldest" ? 1 : -1;

  const filter = {};

  if (query.status && query.status !== "all") {
    if (!RETURN_STATUSES.includes(query.status)) {
      throw createError("Invalid return status", 400);
    }
    filter.status = query.status;
  }

  if (query.fromDate || query.toDate) {
    const createdAt = {};
    if (query.fromDate) {
      const fromDate = new Date(query.fromDate);
      if (Number.isNaN(fromDate.getTime())) {
        throw createError("Invalid start date filter", 400);
      }
      createdAt.$gte = fromDate;
    }
    if (query.toDate) {
      const toDate = new Date(query.toDate);
      if (Number.isNaN(toDate.getTime())) {
        throw createError("Invalid end date filter", 400);
      }
      toDate.setHours(23, 59, 59, 999);
      createdAt.$lte = toDate;
    }
    filter.createdAt = createdAt;
  }

  if (query.search && String(query.search).trim()) {
    const escaped = String(query.search)
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = { $regex: escaped, $options: "i" };
    const [matchingOrders, matchingUsers] = await Promise.all([
      Order.find({ orderNumber: regex }).distinct("_id"),
      User.find({ name: regex }).distinct("_id"),
    ]);
    filter.$or = [
      { returnNumber: regex },
      { "items.productName": regex },
      { order: { $in: matchingOrders } },
      { user: { $in: matchingUsers } },
    ];
  }

  const skip = (page - 1) * limit;

  const [returns, total, groupedStatuses] = await Promise.all([
    Return.find(filter)
      .populate("user", "name email phone")
      .populate(
        "order",
        "orderNumber orderStatus paymentMethod paymentStatus totalAmount subtotal discount deliveredAt createdAt",
      )
      .sort({ createdAt: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean(),

    Return.countDocuments(filter),
    Return.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);

  const statusCounts = Object.fromEntries(
    RETURN_STATUSES.map((status) => [status, 0]),
  );
  for (const group of groupedStatuses) statusCounts[group._id] = group.count;

  return {
    returns,
    statusCounts,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  };
};

export const getAdminReturnById = async (returnId) => {
  if (!mongoose.isValidObjectId(returnId)) {
    throw createError("Invalid return ID", 400);
  }
  const returnRequest = await Return.findById(returnId)
    .populate("user", "name email phone")
    .populate(
      "order",
      "orderNumber orderStatus paymentMethod paymentStatus totalAmount subtotal discount shippingFee deliveredAt createdAt",
    )
    .populate("paymentRefund")
    .lean();
  if (!returnRequest) throw createError("Return request not found", 404);
  return returnRequest;
};

export const getCustomerReturns = async (userId, query = {}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const filter = { user: userId };
  if (query.orderId) {
    if (!mongoose.isValidObjectId(query.orderId)) {
      throw createError("Invalid order ID", 400);
    }
    filter.order = query.orderId;
  }
  const [returns, total] = await Promise.all([
    Return.find(filter)
      .populate("order", "orderNumber deliveredAt totalAmount")
      .populate("paymentRefund")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Return.countDocuments(filter),
  ]);
  return {
    returns,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  };
};

export const getCustomerReturnById = async (userId, returnId) => {
  if (!mongoose.isValidObjectId(returnId)) {
    throw createError("Invalid return ID", 400);
  }
  const returnRequest = await Return.findOne({ _id: returnId, user: userId })
    .populate(
      "order",
      "orderNumber orderStatus paymentMethod paymentStatus totalAmount subtotal discount deliveredAt createdAt",
    )
    .populate("paymentRefund", "provider amount currency status providerStatus processedAt failureReason")
    .lean();
  if (!returnRequest) throw createError("Return request not found", 404);
  const deliveredAt = returnRequest.order?.deliveredAt;
  const deadline = deliveredAt
    ? new Date(new Date(deliveredAt).getTime() + RETURN_WINDOW_DAYS * 86400000)
    : null;
  return {
    ...returnRequest,
    returnEligibility: {
      eligible: Boolean(deadline && Date.now() <= deadline.getTime()),
      deadline,
      windowDays: RETURN_WINDOW_DAYS,
    },
  };
};

export const addReturnImages = async (userId, returnId, files = []) => {
  if (!mongoose.isValidObjectId(returnId)) {
    throw createError("Invalid return ID", 400);
  }
  if (!files.length || files.length > 7) {
    throw createError("Choose between 1 and 7 return images", 400);
  }
  const current = await Return.findOne({
    _id: returnId,
    user: userId,
    status: "Requested",
  }).select("images");
  if (!current) {
    const existing = await Return.exists({ _id: returnId, user: userId });
    if (!existing) throw createError("Return request not found", 404);
    throw createError("Images can only be added while the request is under review", 409);
  }
  if (current.images.length + files.length > 7) {
    throw createError("A return can include up to 7 images", 400);
  }

  const uploadResults = await Promise.allSettled(
    files.map((file) => uploadImage(file.buffer, "mobi-hub/returns")),
  );
  const uploaded = uploadResults
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value);
  const uploadFailure = uploadResults.find((result) => result.status === "rejected");
  if (uploadFailure) {
    await Promise.allSettled(uploaded.map((image) => deleteImage(image.publicId)));
    throw createError(uploadFailure.reason?.message || "One or more images could not be uploaded", 502);
  }
  try {
    const updatedReturn = await Return.findOneAndUpdate(
      {
        _id: returnId,
        user: userId,
        status: "Requested",
        $expr: {
          $lte: [
            {
              $add: [
                { $size: { $ifNull: ["$images", []] } },
                uploaded.length,
              ],
            },
            7,
          ],
        },
      },
      {
        $push: {
          images: { $each: uploaded },
          history: {
            status: "Requested",
            description: `${uploaded.length} return image${uploaded.length === 1 ? "" : "s"} uploaded`,
            changedBy: userId,
            source: "CUSTOMER",
          },
        },
      },
      { new: true, runValidators: true },
    );
    if (!updatedReturn) {
      throw createError("Return images could not be attached; reload and retry", 409);
    }
    return updatedReturn;
  } catch (error) {
    await Promise.allSettled(uploaded.map((image) => deleteImage(image.publicId)));
    throw error;
  }
};

export const updateReturnShipment = async (userId, returnId, data) => {
  if (!mongoose.isValidObjectId(returnId)) {
    throw createError("Invalid return ID", 400);
  }
  const { carrier, trackingNumber, trackingUrl = "", shippedAt = new Date() } = data;
  const updatedReturn = await Return.findOneAndUpdate(
    { _id: returnId, user: userId, status: "Approved" },
    {
      $set: {
        "returnShipment.carrier": carrier,
        "returnShipment.trackingNumber": trackingNumber,
        "returnShipment.trackingUrl": trackingUrl,
        "returnShipment.shippedAt": shippedAt,
      },
      $push: {
        history: {
          status: "ReturnShipmentUpdated",
          description: `Return parcel shipped via ${carrier}; tracking ${trackingNumber}`,
          changedBy: userId,
          source: "CUSTOMER",
          timestamp: new Date(),
        },
      },
    },
    { new: true, runValidators: true },
  );
  if (!updatedReturn) {
    const existing = await Return.findOne({ _id: returnId, user: userId }).select("status");
    if (!existing) throw createError("Return request not found", 404);
    throw createError("Return shipment can only be recorded after approval", 409);
  }
  return updatedReturn;
};

export const reviewReturnRequest = async (returnId, adminId, data) => {
  const { status, adminNote = "" } = data;

  if (!mongoose.isValidObjectId(returnId)) {
    throw createError("Invalid return ID", 400);
  }

  if (!mongoose.isValidObjectId(adminId)) {
    throw createError("Invalid admin ID", 400);
  }

  if (!["Approved", "Rejected"].includes(status)) {
    throw createError("Invalid return review status", 400);
  }
  if (status === "Rejected" && !adminNote.trim()) {
    throw createError("A rejection reason is required", 400);
  }

  const returnInstructions =
    status === "Approved"
      ? String(data.returnInstructions || "").trim() ||
        `Please pack the item securely and contact ELENZO support with return reference ${returnId} for the manual return address and carrier instructions.`
      : "";
  const description =
    status === "Approved"
      ? "Return request approved; return instructions are available"
      : `Return request rejected: ${adminNote.trim()}`;

  const updatedReturn = await Return.findOneAndUpdate(
    {
      _id: returnId,
      status: "Requested",
    },
    {
      $set: {
        status,
        adminNote,
        ...(status === "Approved" ? { returnInstructions } : {}),
      },
      $push: {
        history: {
          status,
          description,
          changedBy: adminId,
          source: "ADMIN",
        },
      },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!updatedReturn) {
    const existingReturn = await Return.findById(returnId).select("status");

    if (!existingReturn) {
      throw createError("Return request not found", 404);
    }

    throw createError(
      `Return request cannot be reviewed because its current status is ${existingReturn.status}`,
      409,
    );
  }

  await sendReturnUpdate(updatedReturn, {
    title: status === "Approved" ? "Return approved" : "Return rejected",
    message:
      status === "Approved"
        ? `Your return ${updatedReturn.returnNumber} has been approved. Return instructions are available in your account.`
        : `Your return ${updatedReturn.returnNumber} was rejected. Reason: ${adminNote.trim()}`,
    type: status === "Approved" ? "RETURN_APPROVED" : "RETURN_REJECTED",
    eventKey: status.toLowerCase(),
  });

  return updatedReturn;
};

export const markReturnProductReceived = async (
  returnId,
  adminId,
  data = {},
) => {
  if (
    !mongoose.isValidObjectId(returnId) ||
    !mongoose.isValidObjectId(adminId)
  ) {
    throw createError("Invalid return or admin ID", 400);
  }

  const updatedReturn = await Return.findOneAndUpdate(
    {
      _id: returnId,
      status: "Approved",
    },
    {
      $set: {
        status: "ProductReceived",
        receivedAt: new Date(),
        receivedParcelNote: data.parcelNote || "",
      },
      $push: {
        history: {
          status: "ProductReceived",
          description: data.parcelNote?.trim()
            ? `Returned parcel received. ${data.parcelNote.trim()}`
            : "Returned parcel marked as received",
          changedBy: adminId,
          source: "ADMIN",
        },
      },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!updatedReturn) {
    const existingReturn = await Return.findById(returnId).select("status");

    if (!existingReturn) {
      throw createError("Return request not found", 404);
    }

    throw createError(
      `Product cannot be marked as received because current status is ${existingReturn.status}`,
      409,
    );
  }

  await sendReturnUpdate(updatedReturn, {
    title: "Returned product received",
    message: `ELENZO has received the returned product for ${updatedReturn.returnNumber}. Inspection will follow.`,
    type: "RETURN_RECEIVED",
    eventKey: "received",
  });

  return updatedReturn;
};

export const inspectReturnProduct = async (returnId, adminId, data) => {
  const { status, adminNote = "" } = data;

  if (!mongoose.isValidObjectId(returnId)) {
    throw createError("Invalid return ID", 400);
  }

  if (!mongoose.isValidObjectId(adminId)) {
    throw createError("Invalid admin ID", 400);
  }

  if (!["InspectionPassed", "InspectionFailed"].includes(status)) {
    throw createError("Invalid inspection status", 400);
  }
  if (status === "InspectionFailed" && !adminNote.trim()) {
    throw createError("An inspection failure reason is required", 400);
  }

  const updateFields = {
    status,
    inspectedAt: new Date(),
    restockEligible: status === "InspectionPassed" && data.restockEligible === true,
  };

  // Preserve the previous note when no new note is provided.
  if (adminNote.trim()) {
    updateFields.adminNote = adminNote.trim();
  }

  const updatedReturn = await Return.findOneAndUpdate(
    {
      _id: returnId,
      status: "ProductReceived",
    },
    {
      $set: updateFields,
      $push: {
        history: {
          status,
          description:
            status === "InspectionPassed"
              ? `Inspection passed${data.restockEligible ? "; item is eligible for resale" : ""}`
              : `Inspection failed: ${adminNote.trim()}`,
          changedBy: adminId,
          source: "ADMIN",
        },
      },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!updatedReturn) {
    const existingReturn = await Return.findById(returnId).select("status");

    if (!existingReturn) {
      throw createError("Return request not found", 404);
    }

    throw createError(
      `Return product cannot be inspected because its current status is ${existingReturn.status}`,
      409,
    );
  }

  await sendReturnUpdate(updatedReturn, {
    title: "Return inspection completed",
    message:
      status === "InspectionPassed"
        ? `Inspection for return ${updatedReturn.returnNumber} passed. Refund processing will follow.`
        : `Inspection for return ${updatedReturn.returnNumber} failed. Reason: ${adminNote.trim()}`,
    type: "RETURN_INSPECTED",
    eventKey: status.toLowerCase(),
  });

  return updatedReturn;
};

export const restoreReturnStock = async (returnId, adminId) => {
  if (!mongoose.isValidObjectId(returnId)) {
    throw createError("Invalid return ID", 400);
  }

  if (!mongoose.isValidObjectId(adminId)) {
    throw createError("Invalid admin ID", 400);
  }

  const session = await mongoose.startSession();

  let updatedReturn;

  try {
    await session.withTransaction(async () => {
      const returnRequest = await Return.findOne({
        _id: returnId,
        status: "InspectionPassed",
      }).session(session);

      if (!returnRequest) {
        const existingReturn = await Return.findById(returnId)
          .select("status stockRestoredAt")
          .session(session);

        if (!existingReturn) {
          throw createError("Return request not found", 404);
        }

        if (existingReturn.stockRestoredAt) {
          throw createError("Return stock has already been restored", 409);
        }

        throw createError(
          `Stock cannot be restored because current return status is ${existingReturn.status}`,
          409,
        );
      }

      // Prevent duplicate stock restoration.
      if (returnRequest.stockRestoredAt) {
        throw createError("Return stock has already been restored", 409);
      }

      if (!returnRequest.restockEligible) {
        throw createError(
          "This item was not marked eligible for resale during inspection",
          409,
        );
      }

      // Restore stock for every returned item.
      for (const item of returnRequest.items) {
        await updateVariantStock({
          productId: item.product,
          variantId: item.variantId,
          quantity: item.returnQuantity,
          direction: "IN",
          type: "Return",
          referenceType: "Return",
          referenceId: returnRequest._id,
          performedBy: adminId,
          note: `Stock restored for return ${returnRequest.returnNumber}`,
          idempotencyKey: `return:${returnRequest._id}:${item.product}:${item.variantId}`,
          session,
        });
      }

      // Mark stock restoration inside the same transaction.
      returnRequest.stockRestoredAt = new Date();
      appendReturnHistory(
        returnRequest,
        "InspectionPassed",
        "Returned quantity restored to inventory after inspection",
        adminId,
        "ADMIN",
      );

      await returnRequest.save({ session });

      updatedReturn = returnRequest;
    });

    return updatedReturn;
  } finally {
    await session.endSession();
  }
};

export const processReturnRefund = async (returnId, adminId, data = {}) => {
  if (
    !mongoose.isValidObjectId(returnId) ||
    !mongoose.isValidObjectId(adminId)
  ) {
    throw createError("Invalid return or admin ID", 400);
  }

  // 1. Find return request.
  const initialReturn = await Return.findOne({
    _id: returnId,
    status: { $in: ["InspectionPassed", "RefundProcessing"] },
  });

  if (!initialReturn) {
    const existing = await Return.findById(returnId).select("status");

    if (!existing) {
      throw createError("Return request not found", 404);
    }

    throw createError(
      `Refund cannot be processed because current status is ${existing.status}`,
      409,
    );
  }

  const isOnline = initialReturn.refundMethod === "Razorpay";
  const isManual = initialReturn.refundMethod === "Manual";

  if (!isOnline && !isManual) {
    throw createError("Unsupported refund method", 400);
  }

  const refundAmount = Number(Number(initialReturn.refundAmount).toFixed(2));

  if (!Number.isFinite(refundAmount) || refundAmount <= 0) {
    throw createError("Invalid refund amount", 400);
  }

  if (isManual && data.manualRefundConfirmed !== true) {
    throw createError(
      "Confirm that the manual refund has actually been transferred",
      400,
    );
  }

  // 2. Get order.
  const order = await Order.findById(initialReturn.order);

  if (!order) {
    throw createError("Order not found", 404);
  }

  let payment = null;

  // 3. Verify captured Razorpay payment.
  if (isOnline) {
    payment = await Payment.findOne({
      order: order._id,
      user: initialReturn.user,
      status: { $in: ["Paid", "PartiallyRefunded"] },
    });

    if (!payment || !payment.razorpayPaymentId) {
      throw createError(
        "A captured Razorpay payment was not found for this order",
        409,
      );
    }

    // Block refunds requiring manual reconciliation.
    if (payment.refundReconciliationRequired) {
      throw createError(
        "Refund requires manual reconciliation. New refund attempts are blocked.",
        409,
      );
    }

    const razorpayPayment = await razorpay.payments.fetch(
      payment.razorpayPaymentId,
    );

    if (
      razorpayPayment.status !== "captured" ||
      razorpayPayment.amount !== Math.round(payment.amount * 100) ||
      razorpayPayment.currency?.toUpperCase() !==
        payment.currency?.toUpperCase()
    ) {
      throw createError("Razorpay captured payment verification failed", 409);
    }
  }

  // 4. Find previous refund attempt.
  const previousAttempt = await PaymentRefund.findOne({
    referenceType: "Return",
    referenceId: initialReturn._id,
  }).sort({ attempt: -1 });

  // Manual refunds must not be duplicated.
  if (isManual && previousAttempt) {
    throw createError("A refund attempt already exists for this return", 409);
  }

  // 5. Verify previous Razorpay refund before allowing retry.
  if (
    isOnline &&
    previousAttempt &&
    !(
      previousAttempt.status === "Failed" &&
      previousAttempt.providerStatus === "failed" &&
      previousAttempt.reservationReleasedAt &&
      !previousAttempt.uncertainState &&
      !previousAttempt.providerRefundId
    )
  ) {
    if (previousAttempt.provider !== "Razorpay") {
      throw createError("Previous refund provider mismatch", 409);
    }

    if (!previousAttempt.providerRefundId) {
      throw createError(
        "Previous refund has no Razorpay refund ID. Manual verification is required before retrying.",
        409,
      );
    }

    let providerRefund;

    try {
      providerRefund = await fetchRazorpayRefund(previousAttempt.providerRefundId);
    } catch (error) {
      console.error("Previous Razorpay refund verification failed:", error);

      throw createError(
        "Unable to verify previous Razorpay refund status. Retry is blocked.",
        502,
      );
    }

    // Verify provider refund details.
    if (
      providerRefund.id !== previousAttempt.providerRefundId ||
      providerRefund.payment_id !== payment.razorpayPaymentId ||
      providerRefund.amount !== Math.round(previousAttempt.amount * 100) ||
      !["pending", "processed", "failed"].includes(providerRefund.status)
    ) {
      throw createError(
        "Razorpay refund verification mismatch. Retry is blocked.",
        409,
      );
    }

    const checkedAt = new Date();

    // Provider still processing.
    if (providerRefund.status === "pending") {
      if (previousAttempt.status === "Processed") {
        await Payment.updateOne(
          { _id: payment._id },
          {
            $set: {
              refundReconciliationRequired: true,
              refundReconciliationReason:
                "Razorpay returned pending for an already processed refund attempt.",
              refundReconciliationAt: checkedAt,
            },
          },
        );

        throw createError(
          "Refund status mismatch. Manual reconciliation is required.",
          409,
        );
      }

      if (previousAttempt.status === "Failed") {
        throw createError(
          "Previous refund is locally marked failed but Razorpay reports pending. Manual reconciliation is required.",
          409,
        );
      }

      await PaymentRefund.updateOne(
        { _id: previousAttempt._id },
        {
          $set: {
            providerStatus: "pending",
            providerStatusCheckedAt: checkedAt,
          },
        },
      );

      throw createError(
        "Previous Razorpay refund is still pending. Wait before retrying.",
        409,
      );
    }

    // Provider already processed the refund.
    if (providerRefund.status === "processed") {
      await PaymentRefund.updateOne(
        { _id: previousAttempt._id },
        {
          $set: {
            providerStatus: "processed",
            providerStatusCheckedAt: checkedAt,
          },
        },
      );

      throw createError(
        "Previous Razorpay refund has been processed. Do not retry. Wait for refund reconciliation.",
        409,
      );
    }

    // Only provider-confirmed failure can release the reservation.
    if (providerRefund.status === "failed") {
      const session = await mongoose.startSession();

      try {
        await session.withTransaction(async () => {
          const oldRefund = await PaymentRefund.findById(
            previousAttempt._id,
          ).session(session);

          if (!oldRefund) {
            throw createError("Previous refund record not found", 404);
          }

          if (
            oldRefund.providerRefundId !== providerRefund.id ||
            !oldRefund.payment ||
            oldRefund.payment.toString() !== payment._id.toString()
          ) {
            throw createError(
              "Previous refund record verification failed",
              409,
            );
          }

          // Never downgrade an already processed refund.
          if (oldRefund.status === "Processed") {
            throw createError(
              "This refund is already processed and cannot be retried.",
              409,
            );
          }

          // Release reservation exactly once.
          if (!oldRefund.reservationReleasedAt) {
            const releasedPayment = await Payment.findOneAndUpdate(
              {
                _id: payment._id,
                reservedRefundAmount: {
                  $gte: oldRefund.amount,
                },
              },
              {
                $inc: {
                  reservedRefundAmount: -oldRefund.amount,
                },
              },
              {
                new: true,
                session,
              },
            );

            if (!releasedPayment) {
              throw createError(
                "Unable to safely release previous refund reservation",
                409,
              );
            }

            oldRefund.reservationReleasedAt = checkedAt;
          }

          oldRefund.status = "Failed";
          oldRefund.providerStatus = "failed";
          oldRefund.providerStatusCheckedAt = checkedAt;
          oldRefund.failureReason =
            providerRefund.error_description ||
            "Razorpay confirmed refund failure";

          await oldRefund.save({ session });

          // Reset only if this old attempt still owns the Return.
          const returnRequest =
            await Return.findById(returnId).session(session);

          if (
            returnRequest?.status === "RefundProcessing" &&
            returnRequest.paymentRefund?.toString() === oldRefund._id.toString()
          ) {
            returnRequest.status = "InspectionPassed";
            await returnRequest.save({ session });
          }
        });
      } finally {
        await session.endSession();
      }
    }
  }

  // 6. Create the next refund attempt.
  const session = await mongoose.startSession();

  let paymentRefund;
  let attempt;

  try {
    await session.withTransaction(async () => {
      const returnRequest = await Return.findOne({
        _id: returnId,
        status: "InspectionPassed",
      }).session(session);

      if (!returnRequest) {
        throw createError("Return is not ready for refund processing", 409);
      }

      const latestAttempt = await PaymentRefund.findOne({
        referenceType: "Return",
        referenceId: returnRequest._id,
      })
        .sort({ attempt: -1 })
        .session(session);

      // Do not allow an unverified previous attempt.
      if (
        latestAttempt &&
        (latestAttempt.status !== "Failed" ||
          latestAttempt.providerStatus !== "failed" ||
          !latestAttempt.reservationReleasedAt)
      ) {
        throw createError(
          "Previous refund attempt has not been safely resolved",
          409,
        );
      }

      attempt = latestAttempt ? latestAttempt.attempt + 1 : 1;

      // ------------------------------------
      // MANUAL REFUND
      // ------------------------------------
      if (isManual) {
        paymentRefund = new PaymentRefund({
          payment: null,
          order: returnRequest.order,
          user: returnRequest.user,
          referenceType: "Return",
          referenceId: returnRequest._id,
          attempt,
          provider: "Manual",
          amount: refundAmount,
          currency: "INR",
          status: "Processed",
          idempotencyKey: `return-${returnRequest._id}-attempt-${attempt}`,
          reason:
            data.reason ||
            `Manual refund for return ${returnRequest.returnNumber}`,
          processedAt: new Date(),
        });

        await paymentRefund.save({ session });

        returnRequest.paymentRefund = paymentRefund._id;
        returnRequest.status = "Refunded";
        returnRequest.refundedAt = new Date();
        returnRequest.refundProcessedAt = new Date();
        appendReturnHistory(
          returnRequest,
          "Refunded",
          `Manual refund of INR ${refundAmount.toFixed(2)} confirmed by admin`,
          adminId,
          "ADMIN",
        );

        await returnRequest.save({ session });

        const processedRefunds = await PaymentRefund.find({
          order: returnRequest.order,
          status: "Processed",
        }).session(session);
        const order = await Order.findById(returnRequest.order).session(session);
        if (order) {
          const totalRefunded = roundMoney(
            processedRefunds.reduce((sum, refund) => sum + Number(refund.amount || 0), 0),
          );
          order.paymentStatus =
            totalRefunded >= Number(order.totalAmount || 0)
              ? "Refunded"
              : "PartiallyRefunded";
          await order.save({ session });
        }

        return;
      }

      // ------------------------------------
      // RAZORPAY REFUND
      // ------------------------------------
      const currentPayment = await Payment.findOne({
        _id: payment._id,
        order: returnRequest.order,
        user: returnRequest.user,
        status: { $in: ["Paid", "PartiallyRefunded"] },
      }).session(session);

      if (!currentPayment) {
        throw createError("Payment is no longer eligible for refund", 409);
      }

      // Recheck reconciliation flag inside transaction.
      if (currentPayment.refundReconciliationRequired) {
        throw createError(
          "Refund requires manual reconciliation. New refund attempts are blocked.",
          409,
        );
      }

      // Reserve the refund amount atomically.
      const reservedPayment = await Payment.findOneAndUpdate(
        {
          _id: currentPayment._id,
          status: { $in: ["Paid", "PartiallyRefunded"] },
          refundReconciliationRequired: { $ne: true },
          $expr: {
            $lte: [
              {
                $add: [
                  { $ifNull: ["$refundedAmount", 0] },
                  { $ifNull: ["$reservedRefundAmount", 0] },
                  refundAmount,
                ],
              },
              "$amount",
            ],
          },
        },
        {
          $inc: {
            reservedRefundAmount: refundAmount,
          },
        },
        {
          new: true,
          session,
        },
      );

      if (!reservedPayment) {
        throw createError(
          "Refund amount exceeds the remaining refundable payment balance or reconciliation is required",
          409,
        );
      }

      paymentRefund = new PaymentRefund({
        payment: reservedPayment._id,
        order: returnRequest.order,
        user: returnRequest.user,
        referenceType: "Return",
        referenceId: returnRequest._id,
        attempt,
        provider: "Razorpay",
        amount: refundAmount,
        currency: reservedPayment.currency,
        status: "Pending",
        idempotencyKey: `return-${returnRequest._id}-attempt-${attempt}`,
        reason:
          data.reason || `Refund for return ${returnRequest.returnNumber}`,
      });

      await paymentRefund.save({ session });

      returnRequest.paymentRefund = paymentRefund._id;
      returnRequest.status = "RefundProcessing";
      appendReturnHistory(
        returnRequest,
        "RefundProcessing",
        `Razorpay refund of INR ${refundAmount.toFixed(2)} submitted for processing`,
        adminId,
        "ADMIN",
      );

      await returnRequest.save({ session });
    });
  } finally {
    await session.endSession();
  }

  // 7. Manual refund completed.
  if (isManual) {
    const updatedReturn = await Return.findById(returnId).populate("paymentRefund");
    await sendReturnUpdate(updatedReturn, {
      title: "Return refund completed",
      message: `Your manual refund of INR ${refundAmount.toFixed(2)} for return ${updatedReturn.returnNumber} has been processed.`,
      type: "RETURN_REFUNDED",
      eventKey: "refunded",
    });
    return updatedReturn;
  }

  // 8. Submit Razorpay refund with request timeout.
  let refundData;

  try {
    refundData = await createRazorpayRefund({
      razorpayPaymentId: payment.razorpayPaymentId,
      amountPaise: toPaise(refundAmount),
      receipt: `ret_${String(returnId).slice(-16)}_a${attempt}`,
      idempotencyKey: paymentRefund.idempotencyKey,
      notes: {
        reason: paymentRefund.reason,
        orderId: order._id.toString(),
        returnId: returnId.toString(),
        attempt: String(attempt),
      },
    });
  } catch (error) {
    console.error("Razorpay Return Refund Error:", {
      status: error.statusCode,
      code: error.gatewayCode,
      message: error.message,
    });

    try {
      await recordReturnGatewayError({
        returnId,
        refundId: paymentRefund._id,
        paymentId: payment._id,
        error,
      });
    } catch (recordError) {
      console.error("Return refund failure recording error:", recordError.message);
    }

    throw createError(
      error.message ||
        "Razorpay refund request failed. Check Razorpay before retrying.",
      error.statusCode || 502,
    );
  }

  // 9. Save Razorpay refund ID and provider status.
  const updatedRefund = await PaymentRefund.findOneAndUpdate(
    {
      _id: paymentRefund._id,
      status: "Pending",
    },
    {
      $set: {
        status: "Processing",
        providerRefundId: refundData.id,
        providerStatus: refundData.status,
        providerStatusCheckedAt: new Date(),
      },
    },
    {
      new: true,
    },
  );

  if (!updatedRefund) {
    throw createError(
      "Refund was submitted but its record could not be updated. Check Razorpay before retrying.",
      409,
    );
  }

  const updatedReturn = await Return.findById(returnId);
  await sendReturnUpdate(updatedReturn, {
    title: "Return refund processing",
    message: `Your refund for return ${updatedReturn.returnNumber} has been submitted to Razorpay. We will update you when it is confirmed.`,
    type: "RETURN_REFUND_PROCESSING",
    eventKey: `refund-processing-${attempt}`,
  });

  return {
    returnId,
    return: updatedReturn,
    paymentRefund: updatedRefund,
    razorpayRefundStatus: refundData.status,
  };
};
