import mongoose from "mongoose";
import crypto from "crypto";

import Order from "../models/order.model.js";
import Cart from "../models/cart.model.js";
import Product from "../models/product.model.js";
import Address from "../models/address.model.js";
import Coupon from "../models/coupon.model.js";
import CouponUsage from "../models/coupon-usage.model.js";
import { updateVariantStock } from "./inventory.service.js";
import User from "../models/user.model.js";
import { createNotification } from "./notification.service.js";
import { sendEmail } from "./email.service.js";
import orderConfirmationTemplate from "../templates/emails/order-confirmation.template.js";
import adminNewOrderTemplate from "../templates/emails/admin-new-order.template.js";
import orderStatusTemplate from "../templates/emails/order-status.template.js";
import Payment from "../models/payment.model.js";
import PaymentRefund from "../models/payment-refund.model.js";
import { logSafeError } from "../utils/safe-log.js";
import {
  getPaymentMethodKey,
  getProductPaymentMethods,
} from "../utils/payment-methods.js";
import {
  buildRefundSummary,
  executeReservedRazorpayRefund,
  reserveCancellationRefundInSession,
  sanitizePaymentForCustomer,
} from "./payment.service.js";

const DISPATCHED_SHIPMENT_STATUSES = new Set([
  "PICKUP SCHEDULED",
  "PICKED UP",
  "IN TRANSIT",
  "OUT FOR DELIVERY",
  "DELIVERED",
]);

export const isOrderCancellable = (order) => {
  if (!order) {
    return { cancellable: false, reason: "Order not found" };
  }

  if (order.orderStatus === "Cancelled") {
    return { cancellable: false, reason: "Order is already cancelled" };
  }

  if (!["Pending", "Confirmed"].includes(order.orderStatus)) {
    return {
      cancellable: false,
      reason: `This order cannot be cancelled at ${order.orderStatus} stage`,
    };
  }

  const shipmentStatus = String(order.shipment?.currentStatus || "")
    .trim()
    .toUpperCase();

  if (
    order.shipment?.shippedAt ||
    order.shipment?.deliveredAt ||
    order.shipment?.awbCode ||
    DISPATCHED_SHIPMENT_STATUSES.has(shipmentStatus)
  ) {
    return {
      cancellable: false,
      reason:
        "Order cannot be cancelled after courier pickup has been scheduled or shipped",
    };
  }

  return { cancellable: true, reason: null };
};

const attachCustomerOrderSummaries = async (orders = []) => {
  if (!Array.isArray(orders) || orders.length === 0) {
    return [];
  }

  const orderIds = orders.map((order) => order._id);

  const [payments, refunds] = await Promise.all([
    Payment.find({ order: { $in: orderIds } })
      .sort({ createdAt: -1 })
      .lean(),
    PaymentRefund.find({ order: { $in: orderIds } })
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const paymentsByOrder = new Map();
  for (const payment of payments) {
    const key = payment.order.toString();
    const list = paymentsByOrder.get(key) || [];
    list.push(payment);
    paymentsByOrder.set(key, list);
  }

  const refundsByOrder = new Map();
  for (const refund of refunds) {
    const key = refund.order.toString();
    const list = refundsByOrder.get(key) || [];
    list.push(refund);
    refundsByOrder.set(key, list);
  }

  return orders.map((order) => {
    const key = order._id.toString();
    const orderPayments = paymentsByOrder.get(key) || [];
    const primaryPayment =
      orderPayments.find((p) =>
        ["Paid", "RefundPending", "PartiallyRefunded", "Refunded"].includes(
          p.status,
        ),
      ) ||
      orderPayments[0] ||
      null;
    const orderRefunds = refundsByOrder.get(key) || [];
    const eligibility = isOrderCancellable(order);

    return {
      ...order,
      cancellable: eligibility.cancellable,
      cancelIneligibleReason: eligibility.reason,
      paymentSummary: primaryPayment
        ? sanitizePaymentForCustomer(primaryPayment)
        : null,
      refundSummary: buildRefundSummary({
        order,
        payment: primaryPayment,
        refunds: orderRefunds,
      }),
    };
  });
};

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const generateOrderNumber = () => {
  const randomPart = crypto.randomBytes(4).toString("hex").toUpperCase();

  return `MH-${Date.now()}-${randomPart}`;
};

const sendOrderNotifications = async ({
  customerId,
  order,
  type,
  title,
  message,
  notifyAdmins = false,
}) => {
  try {
    const notifications = [
      createNotification({
        recipient: customerId,
        title,
        message,
        type,
        relatedId: order._id,
        relatedModel: "Order",
      }),
    ];

    if (notifyAdmins) {
      const admins = await User.find({
        role: "admin",
        isActive: true,
      })
        .select("_id")
        .lean();

      for (const admin of admins) {
        notifications.push(
          createNotification({
            recipient: admin._id,
            title: "New Order Received",
            message: `New order ${order.orderNumber} has been placed.`,
            type,
            relatedId: order._id,
            relatedModel: "Order",
          }),
        );
      }
    }

    const results = await Promise.allSettled(notifications);

    const failedCount = results.filter(
      (result) => result.status === "rejected",
    ).length;

    if (failedCount > 0) {
      console.error(`Failed to create ${failedCount} order notification(s)`);
    }
  } catch (error) {
    logSafeError("Order notification failed", error);
  }
};

const sendOrderConfirmationEmail = async (order, userId) => {
  try {
    const user = await User.findById(userId).select("name email").lean();

    if (!user?.email) {
      console.warn(
        `Order confirmation skipped: customer email not found for ${order.orderNumber}`,
      );
      return;
    }

    await sendEmail({
      to: user.email,
      subject: `Order Confirmed - ${order.orderNumber}`,
      html: orderConfirmationTemplate(order),
      text: [
        `Hello ${order.shippingAddress.fullName},`,
        `Your ELENZO order ${order.orderNumber} has been confirmed.`,
        `Total: INR ${order.totalAmount}`,
        "Thank you for shopping with ELENZO.",
      ].join("\n"),
    });

    console.log(`Order confirmation email sent: ${order.orderNumber}`);
  } catch (error) {
    logSafeError("Order confirmation email failed", error);
  }
};

const sendAdminNewOrderEmail = async (order, userId) => {
  try {
    const [customer, adminEmail] = await Promise.all([
      User.findById(userId).select("name email").lean(),
      Promise.resolve(process.env.ADMIN_EMAIL),
    ]);

    if (!adminEmail) {
      console.warn("Admin order email skipped: ADMIN_EMAIL is missing");
      return;
    }

    if (!customer?.email) {
      console.warn(
        `Admin order email skipped: customer email missing for ${order.orderNumber}`,
      );
      return;
    }

    await sendEmail({
      to: adminEmail,
      subject: `New Order Received - ${order.orderNumber}`,
      html: adminNewOrderTemplate(order, customer),
      text: [
        "New order received - ELENZO",
        `Order Number: ${order.orderNumber}`,
        `Customer: ${order.shippingAddress.fullName}`,
        `Customer Email: ${customer.email}`,
        `Phone: ${order.shippingAddress.phone}`,
        `Total: INR ${order.totalAmount}`,
        `Payment Method: ${order.paymentMethod}`,
      ].join("\n"),
    });

    console.log(`Admin order email sent: ${order.orderNumber}`);
  } catch (error) {
    logSafeError("Admin order email failed", error);
  }
};

const sendOrderStatusEmail = async (order) => {
  console.log("STATUS EMAIL FUNCTION CALLED:", order.orderNumber);

  try {
    const user = await User.findById(order.user).select("name email").lean();

    if (!user?.email) {
      console.warn(
        "STATUS EMAIL SKIPPED: Customer email not found",
        order.orderNumber,
      );
      return;
    }

    const html = orderStatusTemplate(order);

    if (typeof html !== "string" || !html.trim()) {
      throw new Error("Order status email template is empty or invalid");
    }

    const result = await sendEmail({
      to: user.email,
      subject: `ELENZO - Order ${order.orderNumber} ${order.orderStatus}`,
      html,
      text: [
        `Hello ${order.shippingAddress?.fullName || user.name || "Customer"},`,
        `Your order ${order.orderNumber} is now ${order.orderStatus}.`,
        `Total: INR ${order.totalAmount}`,
        "Thank you for shopping with ELENZO.",
      ].join("\n"),
    });

    console.log("Order status email delivered", {
      orderNumber: order.orderNumber,
      messageId: result.messageId,
    });
  } catch (error) {
    logSafeError("Order status email failed", error);
  }
};

export const createOrder = async (userId, data) => {
  const checkoutRequestId = data?.checkoutRequestId;
  if (
    typeof checkoutRequestId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      checkoutRequestId,
    )
  ) {
    throw createError("A valid checkout request ID is required", 400);
  }

  const session = await mongoose.startSession();

  try {
    const existingOrder = await Order.findOne({
      user: userId,
      checkoutRequestId,
    });
    if (existingOrder) {
      if (data?.paymentMethod && existingOrder.paymentMethod !== data.paymentMethod) {
        throw createError(
          "This checkout request was already used with a different payment method. Refresh checkout and try again.",
          409,
        );
      }
      return existingOrder;
    }

    session.startTransaction();

    const {
      addressId,
      paymentMethod,
      couponCode,
      checkoutType = "cart",
      items: directItems,
    } = data;

    const isDirectCheckout = checkoutType === "direct";

    if (!getPaymentMethodKey(paymentMethod)) {
      throw createError("Choose a valid payment method", 400);
    }

    // 1. Validate checkout type
    if (!["cart", "direct"].includes(checkoutType)) {
      throw createError("Invalid checkout type", 400);
    }

    // 2. Validate shipping address
    const address = await Address.findOne({
      _id: addressId,
      user: userId,
    })
      .session(session)
      .lean();

    if (!address) {
      throw createError("Shipping address not found", 404);
    }

    // 3. Get checkout items
    let cart = null;
    let checkoutItems = [];

    if (isDirectCheckout) {
      if (!Array.isArray(directItems) || directItems.length !== 1) {
        throw createError("Direct checkout requires exactly one product", 400);
      }

      const directItem = directItems[0];

      if (
        !mongoose.isValidObjectId(directItem.productId) ||
        !mongoose.isValidObjectId(directItem.variantId)
      ) {
        throw createError("Invalid product or variant", 400);
      }

      const quantity = Number(directItem.quantity);

      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
        throw createError("Invalid product quantity", 400);
      }

      checkoutItems = [
        {
          productId: directItem.productId,
          variantId: directItem.variantId,
          quantity,
        },
      ];
    } else {
      // Normal cart checkout
      if (directItems !== undefined) {
        throw createError(
          "Direct checkout items are not allowed for cart checkout",
          400,
        );
      }

      cart = await Cart.findOne({ user: userId }).session(session).populate({
        path: "items.product",
        options: { session },
      });

      if (!cart || !cart.items || cart.items.length === 0) {
        throw createError("Your cart is empty", 400);
      }

      checkoutItems = cart.items;
    }

    // 4. Validate products and prepare order items
    const orderItems = [];
    let subtotal = 0;

    for (const item of checkoutItems) {
      const product = isDirectCheckout
        ? await Product.findById(item.productId).session(session)
        : item.product;

      if (!product || !product.isActive) {
        throw createError("A product is unavailable", 400);
      }

      if (product.status && product.status !== "active") {
        throw createError("A product is unavailable", 400);
      }

      const supportedPaymentMethods = getProductPaymentMethods(product);
      if (!supportedPaymentMethods.cod && !supportedPaymentMethods.online) {
        throw createError(
          `No payment method is available for ${product.name}. Please contact support.`,
          400,
        );
      }

      const paymentMethodKey = getPaymentMethodKey(paymentMethod);
      if (!supportedPaymentMethods[paymentMethodKey]) {
        const paymentLabel = paymentMethod === "COD" ? "Cash on Delivery" : "Online payment";
        throw createError(
          `${paymentLabel} is unavailable for ${product.name}. Please choose an available method or remove this product from your order.`,
          400,
        );
      }

      if (!mongoose.isValidObjectId(item.variantId)) {
        throw createError("Invalid product variant", 400);
      }

      const variant = product.variants.id(item.variantId);

      if (!variant || !variant.isActive) {
        throw createError("A product variant is unavailable", 400);
      }

      const quantity = Number(item.quantity);

      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
        throw createError("Invalid product quantity", 400);
      }

      if (variant.stock < quantity) {
        throw createError(`Insufficient stock for ${product.name}`, 400);
      }

      const itemSubtotal = variant.sellingPrice * quantity;

      subtotal += itemSubtotal;

      orderItems.push({
        product: product._id,
        productName: product.name,
        slug: product.slug,
        thumbnail: product.thumbnail,
        variantId: variant._id,
        sku: variant.sku,
        attributes: variant.attributes,
        quantity,
        mrp: variant.mrp,
        sellingPrice: variant.sellingPrice,
        subtotal: itemSubtotal,
      });
    }

    // 5. Calculate coupon discount
    let discount = 0;

    const couponSnapshot = {
      couponId: null,
      code: null,
      discountType: null,
      discountValue: null,
      discountAmount: 0,
    };

    let appliedCoupon = null;

    if (couponCode) {
      const normalizedCode = couponCode.trim().toUpperCase();
      const now = new Date();

      appliedCoupon = await Coupon.findOne({
        code: normalizedCode,
        isActive: true,
        startDate: { $lte: now },
        expiryDate: { $gte: now },
      }).session(session);

      if (!appliedCoupon) {
        throw createError("Invalid or expired coupon", 400);
      }

      if (
        appliedCoupon.usageLimit !== null &&
        appliedCoupon.usedCount >= appliedCoupon.usageLimit
      ) {
        throw createError("Coupon usage limit reached", 400);
      }

      if (subtotal < appliedCoupon.minOrderAmount) {
        throw createError(
          `Minimum order amount for this coupon is ${appliedCoupon.minOrderAmount}`,
          400,
        );
      }

      // Check per-user usage
      const existingUsage = await CouponUsage.findOne({
        coupon: appliedCoupon._id,
        user: userId,
      }).session(session);

      if (
        existingUsage &&
        existingUsage.usedCount >= appliedCoupon.perUserLimit
      ) {
        throw createError("You have reached this coupon's usage limit", 400);
      }

      // Calculate discount
      if (appliedCoupon.discountType === "Percentage") {
        discount = (subtotal * appliedCoupon.discountValue) / 100;
      } else {
        discount = appliedCoupon.discountValue;
      }

      if (appliedCoupon.maxDiscountAmount !== null) {
        discount = Math.min(discount, appliedCoupon.maxDiscountAmount);
      }

      discount = Math.min(discount, subtotal);
      discount = Math.round(discount * 100) / 100;

      couponSnapshot.couponId = appliedCoupon._id;
      couponSnapshot.code = appliedCoupon.code;
      couponSnapshot.discountType = appliedCoupon.discountType;
      couponSnapshot.discountValue = appliedCoupon.discountValue;
      couponSnapshot.discountAmount = discount;
    }

    // 6. Update coupon usage inside transaction
    if (appliedCoupon) {
      const couponFilter = {
        _id: appliedCoupon._id,
        isActive: true,
      };

      if (appliedCoupon.usageLimit !== null) {
        couponFilter.usedCount = {
          $lt: appliedCoupon.usageLimit,
        };
      }

      const updatedCoupon = await Coupon.findOneAndUpdate(
        couponFilter,
        {
          $inc: { usedCount: 1 },
        },
        {
          new: true,
          session,
        },
      );

      if (!updatedCoupon) {
        throw createError("Coupon usage limit reached", 400);
      }

      // Increment per-user usage
      const existingUsage = await CouponUsage.findOne({
        coupon: appliedCoupon._id,
        user: userId,
      }).session(session);

      if (existingUsage) {
        const usageUpdate = await CouponUsage.updateOne(
          {
            _id: existingUsage._id,
            usedCount: { $lt: appliedCoupon.perUserLimit },
          },
          {
            $inc: { usedCount: 1 },
          },
          { session },
        );

        if (usageUpdate.modifiedCount !== 1) {
          throw createError("You have reached this coupon's usage limit", 400);
        }
      } else {
        await CouponUsage.create(
          [
            {
              coupon: appliedCoupon._id,
              user: userId,
              usedCount: 1,
            },
          ],
          { session },
        );
      }
    }

    // 7. Calculate final order amount
    const shippingFee = 0;
    const totalAmount = subtotal + shippingFee - discount;

    // 8. Create order inside transaction
    const [order] = await Order.create(
      [
        {
          orderNumber: generateOrderNumber(),
          user: userId,
          checkoutRequestId,
          items: orderItems,

          shippingAddress: {
            fullName: address.fullName,
            phone: address.phone,
            alternatePhone: address.alternatePhone,
            addressLine1: address.addressLine1,
            addressLine2: address.addressLine2,
            landmark: address.landmark,
            city: address.city,
            state: address.state,
            pincode: address.pincode,
            country: address.country,
          },

          subtotal,
          shippingFee,
          discount,
          coupon: couponSnapshot,
          totalAmount,
          paymentMethod,

          // Initial order status
          orderStatus: "Pending",

          // Initial order status history
          orderStatusHistory: [
            {
              status: "Pending",
              note: "Order placed successfully",
              changedBy: userId,
              source: "SYSTEM",
              timestamp: new Date(),
            },
          ],
        },
      ],
      { session },
    );

    // 9. Deduct stock and create inventory history
    for (const [index, item] of order.items.entries()) {
      await updateVariantStock({
        productId: item.product,
        variantId: item.variantId,
        quantity: item.quantity,
        direction: "OUT",
        type: "Order",
        referenceType: "Order",
        referenceId: order._id,
        performedBy: userId,
        note: `Stock deducted for order ${order.orderNumber}`,
        idempotencyKey: `order:${order._id}:${index}`,
        requireActive: true,
        session,
      });
    }

    // 10. Clear cart only for normal cart checkout
    if (!isDirectCheckout) {
      cart.items = [];
      await cart.save({ session });
    }

    // 11. Commit transaction
    await session.commitTransaction();

    // 12. Send in-app notifications
    await sendOrderNotifications({
      customerId: userId,
      order,
      type: "ORDER_PLACED",
      title: "Order Placed Successfully",
      message: `Your order ${order.orderNumber} has been placed successfully.`,
      notifyAdmins: true,
    });

    // 13. Send customer order confirmation email
    await sendOrderConfirmationEmail(order, userId);

    // 14. Send admin new order email
    await sendAdminNewOrderEmail(order, userId);

    return order;
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    if (error?.code === 11000 && checkoutRequestId) {
      const existingOrder = await Order.findOne({
        user: userId,
        checkoutRequestId,
      });
      if (existingOrder) return existingOrder;
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

export const getUserOrders = async (userId, query = {}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter = { user: userId };

  if (query.status) {
    filter.orderStatus = query.status;
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .select("-__v")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Order.countDocuments(filter),
  ]);

  const enrichedOrders = await attachCustomerOrderSummaries(orders);

  return {
    orders: enrichedOrders.map(sanitizeOrderShipment),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getOrderById = async (orderId, userId) => {
  const order = await Order.findById(orderId).select("-__v").lean();

  if (!order) {
    throw createError("Order not found", 404);
  }

  if (order.user.toString() !== userId.toString()) {
    throw createError("You are not authorized to access this order", 403);
  }

  const [enriched] = await attachCustomerOrderSummaries([order]);
  return sanitizeOrderShipment(enriched);
};

export const getAdminOrderById = async (orderId) => {
  const order = await Order.findById(orderId)
    .populate("user", "name email")
    .lean();

  if (!order) {
    throw createError("Order not found", 404);
  }

  const [payments, refundHistory] = await Promise.all([
    Payment.find({ order: order._id })
      .select("-signature -__v")
      .sort({ createdAt: -1 })
      .lean(),
    PaymentRefund.find({ order: order._id }).sort({ createdAt: -1 }).lean(),
  ]);

  const primaryPayment =
    payments.find((p) =>
      ["Paid", "RefundPending", "PartiallyRefunded", "Refunded"].includes(
        p.status,
      ),
    ) ||
    payments[0] ||
    null;

  const eligibility = isOrderCancellable(order);

  const paymentDetails = primaryPayment
    ? {
        _id: primaryPayment._id,
        provider: primaryPayment.provider,
        razorpayOrderId: primaryPayment.razorpayOrderId || null,
        razorpayPaymentId: primaryPayment.razorpayPaymentId || null,
        amount: primaryPayment.amount,
        currency: primaryPayment.currency || "INR",
        status: primaryPayment.status,
        paymentMethod: primaryPayment.paymentMethod || null,
        verifiedAt: primaryPayment.verifiedAt || null,
        failureReason: primaryPayment.failureReason || null,
        refundedAmount: Number(primaryPayment.refundedAmount || 0),
        reservedRefundAmount: Number(primaryPayment.reservedRefundAmount || 0),
        remainingRefundableAmount: Number(
          Math.max(
            0,
            Number(primaryPayment.amount || 0) -
              Number(primaryPayment.refundedAmount || 0) -
              Number(primaryPayment.reservedRefundAmount || 0),
          ).toFixed(2),
        ),
        refundReconciliationRequired: Boolean(
          primaryPayment.refundReconciliationRequired,
        ),
        refundReconciliationReason:
          primaryPayment.refundReconciliationReason || null,
        refundReconciliationAt: primaryPayment.refundReconciliationAt || null,
        refundId: primaryPayment.refundId || null,
        refundedAt: primaryPayment.refundedAt || null,
      }
    : null;

  return {
    ...sanitizeOrderShipment(order, { includeAdminFields: true }),
    cancellable: eligibility.cancellable,
    cancelIneligibleReason: eligibility.reason,
    paymentDetails,
    refundSummary: buildRefundSummary({
      order,
      payment: primaryPayment,
      refunds: refundHistory,
    }),
    refundHistory,
  };
};

export const cancelOrder = async (
  orderId,
  userId,
  { reason = "", comment = "" } = {},
  { isAdmin = false, actorId = userId } = {},
) => {
  const trimmedReason = String(reason || "").trim();
  const trimmedComment = String(comment || "").trim();

  if (!trimmedReason || trimmedReason.length < 3) {
    throw createError("Please provide a valid cancellation reason", 400);
  }

  const existingOrder = await Order.findById(orderId);

  if (!existingOrder) {
    throw createError("Order not found", 404);
  }

  if (!isAdmin && existingOrder.user.toString() !== userId.toString()) {
    throw createError("You are not authorized to cancel this order", 403);
  }

  if (existingOrder.orderStatus === "Cancelled") {
    throw createError("Order is already cancelled", 409);
  }

  const eligibility = isOrderCancellable(existingOrder);
  if (!eligibility.cancellable) {
    throw createError(eligibility.reason, 400);
  }

  const session = await mongoose.startSession();
  let reservedRefund = null;
  let cancelledOrder = null;

  try {
    session.startTransaction();

    const cancelledAt = new Date();
    const actorSource = isAdmin ? "ADMIN" : "USER";
    const historyNote = trimmedComment
      ? `Cancelled (${trimmedReason}): ${trimmedComment}`
      : `Cancelled (${trimmedReason})`;

    // Atomic conditional cancellation prevents concurrent double cancel / ship races.
    cancelledOrder = await Order.findOneAndUpdate(
      {
        _id: orderId,
        ...(isAdmin ? {} : { user: existingOrder.user }),
        orderStatus: { $in: ["Pending", "Confirmed"] },
        $and: [
          {
            $or: [
              { "shipment.shippedAt": null },
              { "shipment.shippedAt": { $exists: false } },
            ],
          },
          {
            $or: [
              { "shipment.deliveredAt": null },
              { "shipment.deliveredAt": { $exists: false } },
            ],
          },
          {
            $or: [
              { "shipment.awbCode": null },
              { "shipment.awbCode": "" },
              { "shipment.awbCode": { $exists: false } },
            ],
          },
        ],
        "shipment.currentStatus": {
          $nin: Array.from(DISPATCHED_SHIPMENT_STATUSES),
        },
      },
      {
        $set: {
          orderStatus: "Cancelled",
          cancelledAt,
          cancellationReason: trimmedReason.slice(0, 200),
          cancellationComment: trimmedComment
            ? trimmedComment.slice(0, 500)
            : null,
          cancelledBy: actorSource,
          cancelledByUserId: actorId || userId || null,
        },
        $push: {
          orderStatusHistory: {
            status: "Cancelled",
            note: historyNote.slice(0, 500),
            changedBy: actorId || userId || null,
            source: actorSource,
            timestamp: cancelledAt,
          },
        },
      },
      { new: true, session },
    );

    if (!cancelledOrder) {
      throw createError(
        "Order status changed concurrently and can no longer be cancelled",
        409,
      );
    }

    // Restore stock and create idempotent inventory history
    for (const [index, item] of cancelledOrder.items.entries()) {
      await updateVariantStock({
        productId: item.product,
        variantId: item.variantId,
        quantity: item.quantity,
        direction: "IN",
        type: "Cancellation",
        referenceType: "Order",
        referenceId: cancelledOrder._id,
        performedBy: actorId || userId || cancelledOrder.user,
        note: `Stock restored for cancelled order ${cancelledOrder.orderNumber}`,
        idempotencyKey: `order-cancel:${cancelledOrder._id}:${index}`,
        session,
      });
    }

    // Restore coupon usage if coupon was applied
    if (cancelledOrder.coupon?.couponId) {
      const couponUpdate = await Coupon.updateOne(
        {
          _id: cancelledOrder.coupon.couponId,
          usedCount: { $gt: 0 },
        },
        {
          $inc: { usedCount: -1 },
        },
        { session },
      );

      if (couponUpdate.modifiedCount !== 1) {
        throw createError("Unable to restore coupon usage", 400);
      }

      const usageUpdate = await CouponUsage.updateOne(
        {
          coupon: cancelledOrder.coupon.couponId,
          user: cancelledOrder.user,
          usedCount: { $gt: 0 },
        },
        {
          $inc: { usedCount: -1 },
        },
        { session },
      );

      if (usageUpdate.modifiedCount !== 1) {
        throw createError("Unable to restore user coupon usage", 400);
      }
    }

    // Handle refund reservation for paid Online orders inside the same transaction.
    if (cancelledOrder.paymentMethod === "Online") {
      const paidPayment = await Payment.findOne({
        order: cancelledOrder._id,
        status: { $in: ["Paid", "PartiallyRefunded"] },
      })
        .sort({ createdAt: -1 })
        .session(session);

      if (paidPayment) {
        if (paidPayment.refundReconciliationRequired) {
          cancelledOrder.refundStatus = "RECONCILIATION_REQUIRED";
          cancelledOrder.refundAmount = Number(
            paidPayment.amount - (paidPayment.refundedAmount || 0),
          );
          cancelledOrder.refundRequestedAt = cancelledAt;
          cancelledOrder.refundFailureReason =
            "Manual payment reconciliation required before initiating refund";
          await cancelledOrder.save({ session });
        } else {
          reservedRefund = await reserveCancellationRefundInSession({
            order: cancelledOrder,
            payment: paidPayment,
            userId: actorId || userId || cancelledOrder.user,
            initiatedByRole: actorSource,
            reason: trimmedReason,
            session,
          });
        }
      } else {
        cancelledOrder.refundStatus = "NOT_REQUIRED";
        cancelledOrder.refundAmount = 0;
        await cancelledOrder.save({ session });
      }
    } else if (cancelledOrder.paymentMethod === "COD") {
      cancelledOrder.refundStatus =
        cancelledOrder.paymentStatus === "Paid" ? "PENDING" : "NOT_REQUIRED";
      cancelledOrder.refundAmount =
        cancelledOrder.paymentStatus === "Paid"
          ? cancelledOrder.totalAmount
          : 0;
      if (cancelledOrder.paymentStatus === "Paid") {
        cancelledOrder.refundRequestedAt = cancelledAt;
      }
      await cancelledOrder.save({ session });
    }

    await session.commitTransaction();
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw error;
  } finally {
    await session.endSession();
  }

  // Trigger Razorpay refund outside the DB transaction so gateway timeouts never undo cancellation/stock.
  if (reservedRefund?.paymentRefund) {
    await executeReservedRazorpayRefund({
      paymentRefund: reservedRefund.paymentRefund,
      payment: reservedRefund.payment,
      order: reservedRefund.order,
      swallowGatewayError: true,
    });
  }

  await sendOrderNotifications({
    customerId: cancelledOrder.user,
    order: cancelledOrder,
    type: "ORDER_CANCELLED",
    title: "Order Cancelled",
    message:
      cancelledOrder.paymentMethod === "Online" &&
      ["Paid", "PartiallyRefunded"].includes(cancelledOrder.paymentStatus)
        ? `Your order ${cancelledOrder.orderNumber} has been cancelled and your refund has been initiated.`
        : `Your order ${cancelledOrder.orderNumber} has been cancelled.`,
  });

  return isAdmin
    ? getAdminOrderById(cancelledOrder._id)
    : getOrderById(cancelledOrder._id, cancelledOrder.user);
};

export const getAllOrders = async (query = {}) => {
  const {
    page = 1,
    limit = 10,
    status,
    paymentStatus,
    search,
    sort = "newest",
    startDate,
    endDate,
  } = query;

  const skip = (page - 1) * limit;

  const filter = {};

  if (status) {
    filter.orderStatus = status;
  }

  if (paymentStatus) {
    filter.paymentStatus = paymentStatus;
  }

  if (startDate || endDate) {
    filter.createdAt = {};

    if (startDate) {
      filter.createdAt.$gte = new Date(`${startDate}T00:00:00.000Z`);
    }

    if (endDate) {
      const nextDay = new Date(`${endDate}T00:00:00.000Z`);

      nextDay.setUTCDate(nextDay.getUTCDate() + 1);

      filter.createdAt.$lt = nextDay;
    }
  }

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const searchRegex = {
      $regex: escapedSearch,
      $options: "i",
    };

    const matchingUsers = await User.find({
      $or: [{ name: searchRegex }, { email: searchRegex }],
    }).distinct("_id");

    filter.$or = [
      { orderNumber: searchRegex },
      { "items.productName": searchRegex },
      { "items.sku": searchRegex },
      { "shipment.shiprocketOrderId": searchRegex },
      { "shipment.shipmentId": searchRegex },
      { "shipment.awbCode": searchRegex },
      { "shipment.courierName": searchRegex },
      { user: { $in: matchingUsers } },
    ];
  }

  const sortOptions = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    "amount-high": { totalAmount: -1 },
    "amount-low": { totalAmount: 1 },
  };

  const sortBy = sortOptions[sort] || sortOptions.newest;

  const [orders, totalOrders] = await Promise.all([
    Order.find(filter)
      .populate("user", "name email")
      .sort(sortBy)
      .skip(skip)
      .limit(limit)
      .lean(),

    Order.countDocuments(filter),
  ]);

  return {
    orders: orders.map((order) =>
      sanitizeOrderShipment(order, { includeAdminFields: true }),
    ),
    pagination: {
      totalOrders,
      currentPage: page,
      totalPages: Math.ceil(totalOrders / limit),
      limit,
    },
  };
};

const ORDER_STATUS_TRANSITIONS = {
  Pending: ["Confirmed"],
  Confirmed: ["Processing"],
  Processing: ["Packed"],
  Packed: ["Ready to Ship"],
  "Ready to Ship": [],
  Shipped: [],
  Delivered: [],
  Cancelled: [],
};

const STATUS_NOTIFICATION_MAP = {
  Confirmed: {
    type: "ORDER_CONFIRMED",
    title: "Order Confirmed",
    getMessage: (order) =>
      `Your order ${order.orderNumber} has been confirmed.`,
  },
  Processing: {
    type: "SYSTEM",
    title: "Order Processing",
    getMessage: (order) =>
      `Your order ${order.orderNumber} is being processed.`,
  },
  Packed: {
    type: "SYSTEM",
    title: "Order Packed",
    getMessage: (order) => `Your order ${order.orderNumber} has been packed.`,
  },
  "Ready to Ship": {
    type: "SYSTEM",
    title: "Ready to Ship",
    getMessage: (order) => `Your order ${order.orderNumber} is ready to ship.`,
  },
  Shipped: {
    type: "ORDER_SHIPPED",
    title: "Order Shipped",
    getMessage: (order) =>
      order.shipment?.awbCode
        ? `Your order ${order.orderNumber} has been shipped${
            order.shipment?.courierName
              ? ` via ${order.shipment.courierName}`
              : ""
          }. AWB: ${order.shipment.awbCode}.`
        : `Your order ${order.orderNumber} has been shipped.`,
  },
  Delivered: {
    type: "ORDER_DELIVERED",
    title: "Order Delivered",
    getMessage: (order) =>
      `Your order ${order.orderNumber} has been delivered.`,
  },
};

const notifyOrderStatusChange = async (order, status) => {
  await sendOrderStatusEmail(order);

  const template = STATUS_NOTIFICATION_MAP[status];
  if (template) {
    await sendOrderNotifications({
      customerId: order.user,
      order,
      type: template.type,
      title: template.title,
      message: template.getMessage(order),
    });
  }
};

export const updateOrderStatus = async (
  orderId,
  orderStatus,
  changedBy = null,
) => {
  const order = await Order.findById(orderId);

  if (!order) {
    throw createError("Order not found", 404);
  }

  if (["Shipped", "Delivered"].includes(orderStatus)) {
    throw createError(
      "Please update shipment tracking to mark an order as Shipped or Delivered",
      400,
    );
  }

  if (order.paymentMethod === "Online" && order.paymentStatus !== "Paid") {
    throw createError(
      "Cannot confirm or fulfill an unpaid Online payment order",
      400,
    );
  }

  const allowedStatuses = ORDER_STATUS_TRANSITIONS[order.orderStatus];

  if (!allowedStatuses?.includes(orderStatus)) {
    throw createError(
      `Cannot change order status from ${order.orderStatus} to ${orderStatus}`,
      400,
    );
  }

  const now = new Date();

  order.orderStatus = orderStatus;

  order.orderStatusHistory.push({
    status: orderStatus,
    note: `Order status updated to ${orderStatus}`,
    changedBy,
    source: "ADMIN",
    timestamp: now,
  });

  await order.save();

  await notifyOrderStatusChange(order, orderStatus);

  return order;
};

export const updatePaymentStatus = async (
  orderId,
  paymentStatus,
  adminId = null,
) => {
  const order = await Order.findById(orderId);

  if (!order) {
    throw createError("Order not found", 404);
  }

  if (order.paymentStatus === "Refunded") {
    throw createError("Refunded payment status cannot be changed", 400);
  }

  if (order.paymentStatus === paymentStatus) {
    throw createError("Payment already has this status", 400);
  }

  // Online payments must be verified through payment gateway
  if (order.paymentMethod === "Online") {
    throw createError(
      "Online payment status must be updated through payment gateway verification",
      400,
    );
  }

  // COD payment can be marked as Paid only after delivery
  if (paymentStatus === "Paid" && order.orderStatus !== "Delivered") {
    throw createError(
      "COD payment can only be marked as Paid after delivery",
      400,
    );
  }

  const allowedTransitions = {
    Pending: ["Paid"],
    Paid: ["Refunded"],
    Failed: [],
  };

  const allowedStatuses = allowedTransitions[order.paymentStatus];

  if (!allowedStatuses?.includes(paymentStatus)) {
    throw createError(
      `Cannot change payment status from ${order.paymentStatus} to ${paymentStatus}`,
      400,
    );
  }

  if (paymentStatus === "Refunded") {
    if (!["Cancelled", "Delivered"].includes(order.orderStatus)) {
      throw createError(
        "COD refunds can only be recorded for cancelled or delivered orders",
        400,
      );
    }

    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const orderDoc = await Order.findById(orderId).session(session);
        const now = new Date();

        const refundDoc = new PaymentRefund({
          payment: null,
          order: orderDoc._id,
          user: orderDoc.user,
          referenceType: "OrderCancellation",
          referenceId: orderDoc._id,
          attempt: 1,
          provider: "Manual",
          amount: orderDoc.totalAmount,
          currency: "INR",
          status: "Processed",
          idempotencyKey: `cod-manual-refund-${orderDoc._id}-${Date.now()}`,
          reason:
            orderDoc.cancellationReason ||
            "Manual COD refund recorded by admin",
          initiatedBy: adminId,
          initiatedByRole: "ADMIN",
          processedAt: now,
        });

        await refundDoc.save({ session });

        orderDoc.paymentStatus = "Refunded";
        orderDoc.refundStatus = "SUCCESS";
        orderDoc.refundAmount = orderDoc.totalAmount;
        orderDoc.refundRequestedAt = orderDoc.refundRequestedAt || now;
        orderDoc.refundCompletedAt = now;
        await orderDoc.save({ session });
      });
    } finally {
      await session.endSession();
    }

    return Order.findById(orderId);
  }

  order.paymentStatus = paymentStatus;

  await order.save();

  return order;
};

const ADMIN_TRACKING_STEPS = [
  "NEW",
  "PICKUP SCHEDULED",
  "PICKED UP",
  "IN TRANSIT",
  "OUT FOR DELIVERY",
  "DELIVERED",
];

const DEFAULT_SHIPMENT_DESCRIPTIONS = {
  NEW: "Shipment details recorded by the admin",
  "PICKUP SCHEDULED": "Pickup scheduled by the admin",
  "PICKED UP": "Shipment marked as picked up by the admin",
  "IN TRANSIT": "Shipment marked in transit by the admin",
  "OUT FOR DELIVERY": "Shipment marked out for delivery by the admin",
  DELIVERED: "Delivery confirmed by the admin",
};

const normalizeNullableString = (value) => {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  return trimmed || null;
};

const normalizeNullableDate = (value, label) => {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw createError("Invalid " + label, 400);
  }
  return date;
};

const MANUAL_SHIPMENT_FIELDS = [
  "_id",
  "provider",
  "courierName",
  "awbCode",
  "trackingUrl",
  "currentStatus",
  "estimatedDeliveryDate",
  "shippedAt",
  "deliveredAt",
  "lastLocation",
  "trackingHistory",
];

const ADMIN_SHIPMENT_FIELDS = ["shiprocketOrderId", "shipmentId", "adminNotes"];

const MANUAL_TRACKING_EVENT_FIELDS = [
  "_id",
  "status",
  "description",
  "location",
  "timestamp",
  "updatedBy",
  "source",
];

const sanitizeManualShipment = (
  shipment,
  { includeAdminFields = false } = {},
) => {
  if (!shipment || typeof shipment !== "object") return shipment;
  const plainShipment =
    typeof shipment.toObject === "function" ? shipment.toObject() : shipment;
  const sanitized = {};

  for (const field of MANUAL_SHIPMENT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(plainShipment, field)) {
      sanitized[field] = plainShipment[field];
    }
  }

  if (includeAdminFields) {
    for (const field of ADMIN_SHIPMENT_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(plainShipment, field)) {
        sanitized[field] = plainShipment[field];
      }
    }
  }

  if (Array.isArray(plainShipment.trackingHistory)) {
    const manualHistory = plainShipment.trackingHistory.filter(
      (event) =>
        event?.source === "ADMIN" || (!event?.source && event?.updatedBy),
    );
    const legacyAutomatedShipment = Boolean(
      (plainShipment.provider || plainShipment.mode) &&
      !plainShipment.manualUpdatedAt &&
      manualHistory.length === 0,
    );
    sanitized.trackingHistory = manualHistory.map((event) => {
      const sanitizedEvent = {};
      for (const field of MANUAL_TRACKING_EVENT_FIELDS) {
        if (Object.prototype.hasOwnProperty.call(event || {}, field)) {
          sanitizedEvent[field] = event[field];
        }
      }
      return sanitizedEvent;
    });

    if (manualHistory.length) {
      sanitized.currentStatus = manualHistory[manualHistory.length - 1].status;
    } else {
      sanitized.currentStatus = "PENDING";
      if (legacyAutomatedShipment) {
        for (const field of [
          "shiprocketOrderId",
          "shipmentId",
          "awbCode",
          "courierName",
          "trackingUrl",
          "estimatedDeliveryDate",
          "shippedAt",
          "deliveredAt",
          "lastLocation",
        ]) {
          delete sanitized[field];
        }
      }
    }
  } else if (
    (plainShipment.provider || plainShipment.mode) &&
    !plainShipment.manualUpdatedAt
  ) {
    sanitized.currentStatus = "PENDING";
    for (const field of [
      "shiprocketOrderId",
      "shipmentId",
      "awbCode",
      "courierName",
      "trackingUrl",
      "estimatedDeliveryDate",
      "shippedAt",
      "deliveredAt",
      "lastLocation",
    ]) {
      delete sanitized[field];
    }
  }

  return sanitized;
};

const sanitizeOrderShipment = (order, options = {}) => {
  if (!order || typeof order !== "object") return order;
  const plainOrder =
    typeof order.toObject === "function" ? order.toObject() : order;
  return {
    ...plainOrder,
    ...(plainOrder.shipment
      ? { shipment: sanitizeManualShipment(plainOrder.shipment, options) }
      : {}),
  };
};

// Update manually maintained shipment details and tracking history (Admin).

export const updateShipmentTracking = async (
  orderId,
  data = {},
  adminId = null,
) => {
  const order = await Order.findById(orderId);

  if (!order) {
    throw createError("Order not found", 404);
  }

  if (order.orderStatus === "Cancelled") {
    throw createError("Cannot update shipment for a cancelled order", 400);
  }

  if (order.orderStatus === "Delivered") {
    throw createError(
      "Cannot update shipment for an already delivered order",
      400,
    );
  }

  if (order.orderStatus === "Pending") {
    throw createError(
      "Order must be confirmed by admin before updating shipment details",
      400,
    );
  }

  if (order.paymentMethod === "Online" && order.paymentStatus !== "Paid") {
    throw createError("Cannot update shipment for an unpaid Online order", 400);
  }

  if (!order.shipment) {
    order.shipment = {};
  }

  if (!Array.isArray(order.shipment.trackingHistory)) {
    order.shipment.trackingHistory = [];
  }

  if (!Array.isArray(order.orderStatusHistory)) {
    order.orderStatusHistory = [];
  }

  const shipment = order.shipment;

  const hasManualHistory = shipment.trackingHistory.some(
    (event) =>
      event?.source === "ADMIN" || (!event?.source && event?.updatedBy),
  );

  // Reset legacy automated shipment data when switching to manual tracking.
  if (
    (shipment.provider || shipment.mode) &&
    !shipment.manualUpdatedAt &&
    !hasManualHistory
  ) {
    for (const field of [
      "shiprocketOrderId",
      "shipmentId",
      "awbCode",
      "courierName",
      "adminNotes",
      "trackingUrl",
      "estimatedDeliveryDate",
      "shippedAt",
      "deliveredAt",
      "lastLocation",
    ]) {
      shipment[field] = null;
    }

    shipment.currentStatus = "PENDING";
    shipment.trackingHistory.splice(0, shipment.trackingHistory.length);
  }

  const previousAwb = shipment.awbCode || null;
  const now = new Date();

  const {
    shiprocketOrderId,
    shipmentId,
    awbCode,
    courierName,
    adminNotes,
    trackingUrl,
    estimatedDeliveryDate,
    shippedAt,
    status,
    description,
    location,
    source,
  } = data;
  const trackingSource = source === "SHIPROCKET" ? "SHIPROCKET" : "ADMIN";

  // Manual shipment provider.
  shipment.provider = "SHIPROCKET";
  shipment.manualUpdatedAt = now;

  if (shiprocketOrderId !== undefined) {
    shipment.shiprocketOrderId = normalizeNullableString(shiprocketOrderId);
  }

  if (shipmentId !== undefined) {
    shipment.shipmentId = normalizeNullableString(shipmentId);
  }

  if (awbCode !== undefined) {
    shipment.awbCode = normalizeNullableString(awbCode);
  }

  if (courierName !== undefined) {
    shipment.courierName = normalizeNullableString(courierName);
  }

  if (adminNotes !== undefined) {
    shipment.adminNotes = normalizeNullableString(adminNotes);
  }

  if (trackingUrl !== undefined) {
    shipment.trackingUrl = normalizeNullableString(trackingUrl);
  }

  if (estimatedDeliveryDate !== undefined) {
    shipment.estimatedDeliveryDate = normalizeNullableDate(
      estimatedDeliveryDate,
      "estimated delivery date",
    );
  }

  if (shippedAt !== undefined) {
    shipment.shippedAt = normalizeNullableDate(shippedAt, "shipping date");
  }

  if (location !== undefined) {
    shipment.lastLocation = normalizeNullableString(location);
  }

  let syncedOrderStatus = null;

  // Update shipment tracking status.
  if (status !== undefined) {
    const normalizedStatus = String(status).trim().toUpperCase();

    const currentStatus = String(shipment.currentStatus || "PENDING")
      .trim()
      .toUpperCase();

    // Backward compatibility for old SHIPPED tracking records.
    const normalizedCurrentStatus =
      currentStatus === "SHIPPED" ? "PICKED UP" : currentStatus;

    const currentIndex =
      normalizedCurrentStatus === "PENDING"
        ? -1
        : ADMIN_TRACKING_STEPS.indexOf(normalizedCurrentStatus);

    const nextIndex = ADMIN_TRACKING_STEPS.indexOf(normalizedStatus);

    if (nextIndex === -1) {
      throw createError("Invalid shipment status", 400);
    }

    if (currentIndex === -1 && normalizedCurrentStatus !== "PENDING") {
      throw createError("Current shipment status is invalid", 400);
    }

    if (normalizedCurrentStatus === "DELIVERED") {
      throw createError("Shipment is already marked as DELIVERED", 400);
    }

    // Prevent moving backwards or saving the same status.
    if (nextIndex <= currentIndex) {
      throw createError(
        `Shipment status must advance beyond ${normalizedCurrentStatus}`,
        400,
      );
    }

    if (
      ["PICKED UP", "IN TRANSIT", "OUT FOR DELIVERY", "DELIVERED"].includes(
        normalizedStatus,
      ) &&
      !["Ready to Ship", "Shipped"].includes(order.orderStatus)
    ) {
      throw createError(
        "Mark the order Ready to Ship before recording courier progress",
        400,
      );
    }

    if (!shipment.awbCode || !shipment.courierName) {
      throw createError(
        "Enter the courier name and AWB before recording a shipment status",
        400,
      );
    }

    const cleanLocation = normalizeNullableString(location) || "";

    shipment.currentStatus = normalizedStatus;

    shipment.trackingHistory.push({
      status: normalizedStatus,
      description:
        normalizeNullableString(description) ||
        DEFAULT_SHIPMENT_DESCRIPTIONS[normalizedStatus],
      location: cleanLocation,
      updatedBy: adminId,
      source: trackingSource,
      timestamp: now,
    });

    // Sync order status when shipment starts moving.
    if (
      ["PICKED UP", "IN TRANSIT", "OUT FOR DELIVERY"].includes(normalizedStatus)
    ) {
      shipment.shippedAt = shipment.shippedAt || now;

      if (order.orderStatus === "Ready to Ship") {
        order.orderStatus = "Shipped";

        order.orderStatusHistory.push({
          status: "Shipped",
          note: "Order marked as shipped by the admin",
          changedBy: adminId,
          source: "ADMIN",
          timestamp: now,
        });

        syncedOrderStatus = "Shipped";
      }
    }

    // Sync order status when delivery is completed.
    if (normalizedStatus === "DELIVERED") {
      shipment.shippedAt = shipment.shippedAt || now;

      shipment.deliveredAt = shipment.deliveredAt || now;

      order.deliveredAt = order.deliveredAt || shipment.deliveredAt;

      order.orderStatus = "Delivered";

      order.orderStatusHistory.push({
        status: "Delivered",
        note: "Delivery confirmed by the admin",
        changedBy: adminId,
        source: "ADMIN",
        timestamp: now,
      });

      syncedOrderStatus = "Delivered";
    }
  }

  // Validate estimated delivery date.
  if (
    shipment.shippedAt &&
    shipment.estimatedDeliveryDate &&
    shipment.estimatedDeliveryDate < shipment.shippedAt
  ) {
    throw createError(
      "Estimated delivery must be on or after the shipping date",
      400,
    );
  }

  await order.save();

  // Send notification when order status is synchronized.
  if (syncedOrderStatus) {
    await notifyOrderStatusChange(order, syncedOrderStatus);
  } else if (!previousAwb && shipment.awbCode) {
    await sendOrderNotifications({
      customerId: order.user,
      order,
      type: "SYSTEM",
      title: "Tracking Number Added",
      message:
        "A tracking number has been added for order " +
        order.orderNumber +
        (shipment.courierName ? " (" + shipment.courierName + ")" : "."),
    });
  }

  return order;
};

// Return manually maintained tracking details for the authenticated order owner.
export const getUserOrderTracking = async (orderId, userId) => {
  const order = await Order.findOne({
    _id: orderId,
    user: userId,
  })
    .select(
      "orderNumber orderStatus orderStatusHistory createdAt deliveredAt shipment",
    )
    .lean();

  if (!order) {
    throw createError("Order not found", 404);
  }

  const shipment = sanitizeManualShipment(order.shipment || {});
  const hasTrackingData = Boolean(
    shipment.awbCode ||
    shipment.courierName ||
    shipment.trackingUrl ||
    shipment.estimatedDeliveryDate ||
    shipment.shippedAt ||
    shipment.deliveredAt ||
    shipment.lastLocation ||
    (shipment.currentStatus && shipment.currentStatus !== "PENDING") ||
    shipment.trackingHistory?.length,
  );

  if (!hasTrackingData) {
    throw createError("Shipment tracking is not available yet", 404);
  }

  return {
    orderNumber: order.orderNumber,
    orderStatus: order.orderStatus,
    orderStatusHistory: order.orderStatusHistory || [],
    createdAt: order.createdAt,
    deliveredAt: order.deliveredAt || shipment.deliveredAt || null,
    shipment,
  };
};
