import express from "express";
import { getPublicWhatsappSettings } from "../controllers/store-settings.controller.js";

const router = express.Router();

router.get("/whatsapp", getPublicWhatsappSettings);

export default router;
