import { z } from "zod";

export const updateReturnShipmentSchema = z.object({
  carrier: z.string().trim().min(1).max(100),
  trackingNumber: z.string().trim().min(1).max(120),
  trackingUrl: z.union([z.literal(""), z.string().url().max(500)]).optional().default(""),
  shippedAt: z.string().datetime().optional(),
});
