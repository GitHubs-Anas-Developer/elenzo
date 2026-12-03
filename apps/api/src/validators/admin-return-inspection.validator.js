import { z } from "zod";

export const inspectReturnSchema = z
  .object({
    status: z.enum(["InspectionPassed", "InspectionFailed"]),
    adminNote: z
      .string()
      .trim()
      .max(1000, "Admin note cannot exceed 1000 characters")
      .optional()
      .default(""),
    restockEligible: z.boolean().optional().default(false),
  })
  .superRefine((data, context) => {
    if (data.status === "InspectionFailed" && !data.adminNote) {
      context.addIssue({
        code: "custom",
        path: ["adminNote"],
        message: "Provide the inspection failure reason",
      });
    }
    if (data.status === "InspectionFailed" && data.restockEligible) {
      context.addIssue({
        code: "custom",
        path: ["restockEligible"],
        message: "Failed inspection items cannot be restored to stock",
      });
    }
  });
