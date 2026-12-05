import express from "express";
import {
  analyticsOverview,
  analyticsRealtime,
} from "../controllers/analytics.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(authenticate, authorize("admin"));
router.get("/overview", analyticsOverview);
router.get("/realtime", analyticsRealtime);

export default router;
