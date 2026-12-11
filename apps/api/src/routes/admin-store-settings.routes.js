import express from "express";
import {
  getAdminWhatsappSettings,
  updateAdminWhatsappSettings,
} from "../controllers/store-settings.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { updateWhatsappSettingsSchema } from "../validators/store-settings.validator.js";

const router = express.Router();

router.use(authenticate, authorize("admin"));

router.get("/whatsapp", getAdminWhatsappSettings);
router.patch(
  "/whatsapp",
  validate(updateWhatsappSettingsSchema, "body"),
  updateAdminWhatsappSettings,
);

export default router;
