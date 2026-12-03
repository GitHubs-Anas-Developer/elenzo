import mongoose from "mongoose";

// Order item schema
const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    productName: {
      type: String,
      required: true,
    },
    slug: {
      type: String,
      required: true,
    },
    thumbnail: {
      url: {
        type: String,
        default: "",
      },
      publicId: {
        type: String,
        default: "",
      },
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    sku: {
      type: String,
      required: true,
    },
    attributes: {
      type: Map,
      of: String,
      default: {},
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    mrp: {
      type: Number,
      required: true,
      min: 0,
    },
    sellingPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false },
);

// Shipping address schema
const shippingAddressSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    alternatePhone: { type: String, default: "" },
    addressLine1: { type: String, required: true },
    addressLine2: { type: String, default: "" },
    landmark: { type: String, default: "" },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    country: { type: String, required: true },
  },
  { _id: false },
);

// Coupon snapshot schema
const couponSnapshotSchema = new mongoose.Schema(
  {
    couponId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Coupon",
      default: null,
    },
    code: {
      type: String,
      default: null,
    },
    discountType: {
      type: String,
      enum: ["Percentage", "Fixed"],
      default: null,
    },
    discountValue: {
      type: Number,
      default: null,
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false },
);

// Internal order status history
const orderStatusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Processing",
        "Packed",
        "Ready to Ship",
        "Shipped",
        "Delivered",
        "Cancelled",
      ],
      required: true,
    },
    note: {
      type: String,
      default: "",
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    source: {
      type: String,
      enum: ["ADMIN", "USER", "SYSTEM"],
      default: "SYSTEM",
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true },
);

// Manually recorded shipment history
const trackingEventSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    location: {
      type: String,
      default: "",
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    source: {
      type: String,
      enum: ["ADMIN", "SHIPROCKET", "SYSTEM"],
      default: "ADMIN",
    },
  },
  { _id: true },
);

// Shipment schema
const shipmentSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      enum: ["SHIPROCKET"],
      default: "SHIPROCKET",
    },
    bookingState: {
      type: String,
      enum: ["NOT_BOOKED", "BOOKING", "BOOKED", "FAILED", "UNKNOWN"],
      default: "NOT_BOOKED",
    },
    shiprocketOrderId: {
      type: String,
      default: null,
      trim: true,
    },
    shipmentId: {
      type: String,
      default: null,
      trim: true,
    },
    awbCode: {
      type: String,
      default: null,
      trim: true,
    },
    courierName: {
      type: String,
      default: null,
      trim: true,
    },
    adminNotes: {
      type: String,
      default: null,
      trim: true,
      maxlength: 1000,
    },
    manualUpdatedAt: {
      type: Date,
      default: null,
    },
    trackingUrl: {
      type: String,
      default: null,
      trim: true,
    },
    currentStatus: {
      type: String,
      enum: [
        "PENDING",
        "NEW",
        "PICKUP SCHEDULED",
        "PICKED UP",
        "IN TRANSIT",
        "OUT FOR DELIVERY",
        "DELIVERED",
      ],
      default: "PENDING",
      trim: true,
    },
    estimatedDeliveryDate: {
      type: Date,
      default: null,
    },
    shippedAt: {
      type: Date,
      default: null,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    lastLocation: {
      type: String,
      default: null,
      trim: true,
    },
    trackingHistory: {
      type: [trackingEventSchema],
      default: [],
    },
  },
  { _id: false },
);

// Main order schema
const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    checkoutRequestId: {
      type: String,
      trim: true,
      maxlength: 64,
      select: false,
    },

    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "Order must contain at least one item",
      },
    },

    shippingAddress: {
      type: shippingAddressSchema,
      required: true,
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    shippingFee: {
      type: Number,
      default: 0,
      min: 0,
    },

    discount: {
      type: Number,
      default: 0,
      min: 0,
    },

    coupon: {
      type: couponSnapshotSchema,
      default: () => ({
        couponId: null,
        code: null,
        discountType: null,
        discountValue: null,
        discountAmount: 0,
      }),
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    paymentMethod: {
      type: String,
      enum: ["COD", "Online"],
      required: true,
    },

    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Failed", "PartiallyRefunded", "Refunded"],
      default: "Pending",
    },

    orderStatus: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Processing",
        "Packed",
        "Ready to Ship",
        "Shipped",
        "Delivered",
        "Cancelled",
      ],
      default: "Pending",
    },

    // Internal ELEZIO order status timeline
    orderStatusHistory: {
      type: [orderStatusHistorySchema],
      default: [],
    },

    // Manually maintained shipment information
    shipment: {
      type: shipmentSchema,
      default: () => ({}),
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 200,
      default: null,
    },

    cancellationComment: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },

    cancelledBy: {
      type: String,
      enum: ["USER", "ADMIN", "SYSTEM", null],
      default: null,
    },

    cancelledByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    refundStatus: {
      type: String,
      enum: [
        "NOT_REQUIRED",
        "PENDING",
        "PROCESSING",
        "SUCCESS",
        "FAILED",
        "RECONCILIATION_REQUIRED",
      ],
      default: "NOT_REQUIRED",
    },

    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    refundRequestedAt: {
      type: Date,
      default: null,
    },

    refundCompletedAt: {
      type: Date,
      default: null,
    },

    refundFailureReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },

    deliveredAt: {
      type: Date,
      default: null,
    },

    returnRequestVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true },
);

orderSchema.index({ "shipment.awbCode": 1 });
orderSchema.index(
  { user: 1, checkoutRequestId: 1 },
  {
    unique: true,
    partialFilterExpression: { checkoutRequestId: { $type: "string" } },
  },
);

const Order = mongoose.model("Order", orderSchema);

export default Order;
