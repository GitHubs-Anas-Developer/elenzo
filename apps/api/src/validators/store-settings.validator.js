import { z } from "zod";

const whatsappNumberSchema = z
  .string()
  .trim()
  .max(32, "WhatsApp number is too long")
  .refine((value) => /^[+\d\s().-]*$/.test(value), {
    message: "Use digits with an optional +, spaces, parentheses, or hyphens.",
  })
  .transform((value) => value.replace(/\D/g, ""))
  .refine((value) => value.length === 0 || /^\d{8,15}$/.test(value), {
    message: "Enter a valid international WhatsApp number with 8 to 15 digits.",
  });

export const updateWhatsappSettingsSchema = z
  .object({
    enabled: z.boolean(),
    phoneNumber: whatsappNumberSchema,
  })
  .strict()
  .superRefine((settings, context) => {
    if (settings.enabled && !settings.phoneNumber) {
      context.addIssue({
        code: "custom",
        path: ["phoneNumber"],
        message: "A WhatsApp number is required when enquiries are enabled.",
      });
    }
  });
