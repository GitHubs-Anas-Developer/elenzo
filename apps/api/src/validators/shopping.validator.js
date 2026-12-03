import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const guestCartItemSchema = z.object({
  productId: objectIdSchema,
  variantId: objectIdSchema,
  quantity: z.coerce.number().int().min(1).max(100),
});

export const validateGuestShoppingSchema = z.object({
  cart: z.array(guestCartItemSchema).max(100).default([]),
  wishlist: z.array(objectIdSchema).max(200).default([]),
});

export const syncGuestShoppingSchema = validateGuestShoppingSchema.extend({
  syncId: z.string().uuid(),
});
