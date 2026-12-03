import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const directCheckoutItemSchema = z.object({
  productId: objectIdSchema,
  variantId: objectIdSchema,
  quantity: z.coerce.number().int().min(1).max(100),
});

export const createOrderSchema = z
  .object({
    addressId: objectIdSchema,

    checkoutRequestId: z.string().uuid(),

    paymentMethod: z.enum(["COD", "Online"]),

    couponCode: z
      .string()
      .trim()
      .min(3)
      .max(30)
      .transform((value) => value.toUpperCase())
      .optional(),

    checkoutType: z.enum(["cart", "direct"]).default("cart"),

    items: z.array(directCheckoutItemSchema).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.checkoutType === "direct") {
      if (!data.items || data.items.length !== 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Direct checkout requires exactly one product",
          path: ["items"],
        });
      }
    }

    if (data.checkoutType === "cart" && data.items !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Items should not be provided for cart checkout",
        path: ["items"],
      });
    }
  });

export const orderIdSchema = z.object({
  orderId: objectIdSchema,
});

export const cancelOrderSchema = z
  .object({
    reason: z
      .string({
        required_error: "Cancellation reason is required",
      })
      .trim()
      .min(3, "Cancellation reason must be at least 3 characters")
      .max(200, "Cancellation reason cannot exceed 200 characters"),

    comment: z
      .string()
      .trim()
      .max(500, "Cancellation comment cannot exceed 500 characters")
      .optional()
      .default(""),
  })
  .strict();

export const adminCancelOrderSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(3, "Cancellation reason must be at least 3 characters")
      .max(200, "Cancellation reason cannot exceed 200 characters"),

    comment: z
      .string()
      .trim()
      .max(500, "Cancellation comment cannot exceed 500 characters")
      .optional()
      .default(""),
  })
  .strict();

export const updateOrderStatusSchema = z.object({
  orderStatus: z.enum([
    "Confirmed",
    "Processing",
    "Packed",
    "Ready to Ship",
  ]),
});

export const updatePaymentStatusSchema = z.object({
  paymentStatus: z.enum(["Pending", "Paid", "Failed", "Refunded"]),
});

export const orderQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(50).default(10),

    status: z
      .enum([
        "Pending",
        "Confirmed",
        "Processing",
        "Packed",
        "Ready to Ship",
        "Shipped",
        "Delivered",
        "Cancelled",
      ])
      .optional(),

    paymentStatus: z
      .enum(["Pending", "Paid", "Failed", "PartiallyRefunded", "Refunded"])
      .optional(),

    search: z.string().trim().max(100).optional(),

    sort: z
      .enum(["newest", "oldest", "amount-high", "amount-low"])
      .default("newest"),

    startDate: z.string().date().optional(),

    endDate: z.string().date().optional(),
  })
  .refine(
    (data) =>
      !data.startDate || !data.endDate || data.startDate <= data.endDate,
    {
      message: "End date must be after or equal to start date",
      path: ["endDate"],
    },
  );

// ==========================================
// Update Shipment Tracking Schema
// ==========================================

const nullableTrimmedString = (max = 150) =>
  z.union([z.string().trim().max(max), z.null()]).optional();
const nullableShipmentId = (label) =>
  z
    .union([
      z.literal(""),
      z
        .string()
        .trim()
        .max(100)
        .regex(/^[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)*$/, `${label} contains invalid characters`),
      z.null(),
    ])
    .optional();

export const updateShipmentTrackingSchema = z
  .object({
    provider: z.literal("SHIPROCKET").optional(),

    shiprocketOrderId: nullableShipmentId("Shiprocket Order ID"),

    shipmentId: nullableShipmentId("Shipment ID"),

    awbCode: z
      .union([
        z.literal(""),
        z
          .string()
          .trim()
          .max(50)
          .regex(/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/, "Enter a valid AWB number")
          .refine((value) => value.replaceAll("-", "").length >= 3, {
            message: "Enter a valid AWB number",
          }),
        z.null(),
      ])
      .optional(),

    courierName: nullableTrimmedString(120),

    adminNotes: nullableTrimmedString(1000),

    trackingUrl: z
      .union([
        z.literal(""),
        z
          .string()
          .trim()
          .url("Tracking URL must be a valid URL")
          .refine((val) => /^https?:\/\//i.test(val), {
            message: "Tracking URL must use HTTP or HTTPS",
          }),
        z.null(),
      ])
      .optional(),

    estimatedDeliveryDate: z
      .union([z.literal(""), z.null(), z.coerce.date()])
      .optional(),

    shippedAt: z
      .union([z.literal(""), z.null(), z.coerce.date()])
      .optional(),

    status: z
      .enum([
        "NEW",
        "PICKUP SCHEDULED",
        "PICKED UP",
        "IN TRANSIT",
        "OUT FOR DELIVERY",
        "DELIVERED",
      ])
      .optional(),

    description: nullableTrimmedString(500),

    location: nullableTrimmedString(150),

  })
  .strict()
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "At least one shipment field is required",
      });
    }

    if (
      data.shippedAt instanceof Date &&
      data.estimatedDeliveryDate instanceof Date &&
      data.estimatedDeliveryDate < data.shippedAt
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Estimated delivery must be on or after the shipping date",
        path: ["estimatedDeliveryDate"],
      });
    }
  });

export const shiprocketPackageSchema = z.object({
  weight: z.coerce.number().positive().max(1000),
  length: z.coerce.number().positive().max(300),
  breadth: z.coerce.number().positive().max(300),
  height: z.coerce.number().positive().max(300),
}).strict();

export const createShiprocketShipmentSchema = shiprocketPackageSchema.extend({
  courierId: z.string().trim().min(1).max(30).optional(),
}).strict();
