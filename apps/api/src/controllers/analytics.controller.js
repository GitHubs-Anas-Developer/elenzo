import {
  getAnalyticsOverview,
  getAnalyticsRealtime,
  recordAnalyticsHeartbeat,
  recordAnalyticsPurchase,
  trackAnalyticsEvent,
} from "../services/analytics.service.js";
import {
  analyticsRangeSchema,
  analyticsRealtimeQuerySchema,
} from "../validators/analytics.validator.js";

const parseRange = (query) => {
  const parsed = analyticsRangeSchema.safeParse(query);
  if (!parsed.success) {
    const error = new Error("Invalid analytics date range");
    error.statusCode = 400;
    error.details = parsed.error.flatten();
    throw error;
  }
  return parsed.data;
};

export const trackEvent = async (req, res, next) => {
  try {
    const data = await trackAnalyticsEvent(req.body, req);
    res.status(202).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const heartbeat = async (req, res, next) => {
  try {
    const data = await recordAnalyticsHeartbeat(req.body, req);
    res.status(202).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const trackPurchase = async (req, res, next) => {
  try {
    const data = await recordAnalyticsPurchase(req.body, req);
    res.status(202).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const analyticsOverview = async (req, res, next) => {
  try {
    const range = parseRange(req.query);
    const data = await getAnalyticsOverview(range);
    res.status(200).json({
      success: true,
      message: "Website analytics fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const analyticsRealtime = async (req, res, next) => {
  try {
    const parsed = analyticsRealtimeQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      const error = new Error("Invalid realtime pagination");
      error.statusCode = 400;
      throw error;
    }
    const data = await getAnalyticsRealtime(parsed.data);
    res.status(200).json({
      success: true,
      message: "Live visitor activity fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};
