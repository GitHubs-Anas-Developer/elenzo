import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import {
  AnalyticsEvent,
  AnalyticsSession,
  AnalyticsVisitor,
} from "../models/analytics.model.js";
import { logSafeError } from "../utils/safe-log.js";

const createAnalyticsIndexes = async () => {
  try {
    await connectDB();
    await Promise.all([
      AnalyticsVisitor.createIndexes(),
      AnalyticsSession.createIndexes(),
      AnalyticsEvent.createIndexes(),
    ]);
    console.info("Analytics indexes are ready.");
  } finally {
    await mongoose.disconnect();
  }
};

createAnalyticsIndexes().catch((error) => {
  logSafeError("Analytics index provisioning failed", error);
  process.exitCode = 1;
});
