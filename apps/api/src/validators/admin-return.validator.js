import { z } from "zod";

export const reviewReturnSchema = z
  .object({
    status: z.enum(["Approved", "Rejected"]),

    adminNote: z
      .string()
      .trim()
      .max(1000, "Admin note cannot exceed 1000 characters")
      .optional()
      .default(""),

    returnInstructions: z
      .string()
      .trim()
      .max(1000, "Return instructions cannot exceed 1000 characters")
      .optional()
      .default(""),
  })
  .superRefine((data, context) => {
    if (data.status === "Rejected" && !data.adminNote) {
      context.addIssue({
        code: "custom",
        path: ["adminNote"],
        message: "Provide a reason when rejecting a return",
      });
    }
  });

export const markReturnReceivedSchema = z.object({
  parcelNote: z
    .string()
    .trim()
    .max(500, "Parcel note cannot exceed 500 characters")
    .optional()
    .default(""),
}).default({});
