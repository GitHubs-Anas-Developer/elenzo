import { z } from "zod";
import { PRODUCT_HIGHLIGHT_ICON_KEYS } from "../services/ai-product.constants.js";

export const AI_REGENERATE_SECTIONS = [
  "all",
  "description",
  "shortDescription",
  "highlights",
  "specificationGroups",
  "seoTitle",
  "seoDescription",
];

export const aiGenerateProductRequestSchema = z.object({
  productName: z
    .string()
    .trim()
    .min(2, "Product name must be at least 2 characters")
    .max(150, "Product name cannot exceed 150 characters"),
  supplierDescription: z
    .string()
    .trim()
    .max(8000, "Supplier description cannot exceed 8000 characters")
    .optional()
    .default(""),
  images: z
    .array(
      z.object({
        url: z
          .string()
          .trim()
          .url("Image URL must be a valid URL")
          .refine((val) => /^https?:\/\//i.test(val), "Image URL must use HTTP(S)"),
        publicId: z.string().trim().max(255).optional(),
      }),
    )
    .max(7, "Maximum 7 images can be analyzed at once")
    .optional()
    .default([]),
  section: z.enum(AI_REGENERATE_SECTIONS).optional().default("all"),
  currentContext: z
    .object({
      name: z.string().trim().max(150).optional(),
      brand: z.string().trim().max(100).optional(),
      shortDescription: z.string().trim().max(320).optional(),
      description: z.string().trim().max(5000).optional(),
    })
    .optional(),
});

const aiHighlightSchema = z.object({
  text: z.string().trim().min(1).max(220),
  icon: z
    .string()
    .trim()
    .transform((val) =>
      PRODUCT_HIGHLIGHT_ICON_KEYS.includes(val) ? val : "CheckCircle2",
    )
    .default("CheckCircle2"),
});

const aiSpecificationGroupSchema = z.object({
  groupName: z.string().trim().min(1).max(80),
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        value: z.string().trim().min(1).max(400),
      }),
    )
    .min(1)
    .max(25),
});

export const aiGeneratedProductOutputSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  brand: z.string().trim().max(100).optional(),
  shortDescription: z.string().trim().max(320).optional(),
  description: z.string().trim().max(5000).optional(),
  highlights: z.array(aiHighlightSchema).max(12).optional(),
  specificationGroups: z.array(aiSpecificationGroupSchema).max(15).optional(),
  boxContents: z.array(z.string().trim().min(1).max(160)).max(15).optional(),
  suggestedVariantAttributes: z
    .preprocess(
      (val) => {
        if (!Array.isArray(val)) return val;
        return val
          .map((entry) =>
            Array.isArray(entry)
              ? entry
              : entry && typeof entry === "object"
                ? [entry]
                : null,
          )
          .filter(Boolean);
      },
      z
        .array(
          z
            .array(
              z.object({
                key: z.string().trim().min(1).max(40),
                value: z.string().trim().min(1).max(80),
              }),
            )
            .min(1)
            .max(5),
        )
        .max(8),
    )
    .optional(),
  seoTitle: z.string().trim().max(180).optional(),
  seoDescription: z.string().trim().max(320).optional(),
  seoKeywords: z
    .preprocess(
      (val) =>
        typeof val === "string"
          ? val
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : val,
      z.array(z.string().trim().min(1).max(80)).max(20),
    )
    .optional(),
  suggestedCategoryId: z.string().trim().nullable().optional(),
  suggestedSubCategoryId: z.string().trim().nullable().optional(),
  suggestedCategoryName: z.string().trim().max(100).nullable().optional(),
  suggestedSubCategoryName: z.string().trim().max(100).nullable().optional(),
});
