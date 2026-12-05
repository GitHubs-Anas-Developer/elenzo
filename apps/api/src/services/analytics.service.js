import Order from "../models/order.model.js";
import Product from "../models/product.model.js";
import {
  AnalyticsEvent,
  AnalyticsSession,
  AnalyticsVisitor,
} from "../models/analytics.model.js";
import { createError } from "../utils/createError.js";
import {
  analyticsEventSchema,
  analyticsHeartbeatSchema,
  analyticsPurchaseSchema,
  classifyUserAgent,
  normalizeAnalyticsPath,
  normalizeAnalyticsSource,
} from "../validators/analytics.validator.js";

const HEARTBEAT_INTERVAL_MS = Math.min(
  300_000,
  Math.max(10_000, Number(process.env.ANALYTICS_HEARTBEAT_INTERVAL_MS) || 30_000),
);
const SESSION_ACTIVE_MS = HEARTBEAT_INTERVAL_MS * 3;
const SESSION_INACTIVE_MS = 30 * 60_000;
const RETENTION_DAYS = 400;
const DAY_MS = 24 * 60 * 60_000;

const getRetentionDate = (date = new Date()) =>
  new Date(date.getTime() + RETENTION_DAYS * DAY_MS);

const getCountry = (req) => {
  const value = req.get("x-vercel-ip-country") || req.get("cf-ipcountry");
  return /^[A-Z]{2}$/i.test(value || "") ? value.toUpperCase() : null;
};

const upsertByUniqueKey = async (Model, filter, update) => {
  try {
    return await Model.findOneAndUpdate(filter, update, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
  } catch (error) {
    if (error?.code !== 11000) throw error;
    const existing = await Model.findOneAndUpdate(
      filter,
      { $set: update.$set },
      { new: true },
    );
    if (!existing) throw createError("Analytics identifier conflict", 409);
    return existing;
  }
};

const validateOrThrow = (schema, payload) => {
  const result = schema.safeParse(payload);
  if (!result.success) {
    const error = createError("Invalid analytics payload", 400);
    error.details = result.error.flatten();
    throw error;
  }
  return result.data;
};

const saveVisitorAndSession = async ({ identity, req, path, source }) => {
  const now = new Date();
  const deviceInfo = classifyUserAgent(req.get("user-agent"));
  const session = await upsertByUniqueKey(
    AnalyticsSession,
    { sessionId: identity.sessionId, visitorId: identity.visitorId },
    {
      $setOnInsert: {
        startedAt: now,
        entryPath: path,
        source,
        ...deviceInfo,
        country: getCountry(req),
      },
      $set: {
        lastActiveAt: now,
        activeUntil: new Date(now.getTime() + SESSION_ACTIVE_MS),
        expiresAt: getRetentionDate(now),
      },
    },
  );

  await upsertByUniqueKey(
    AnalyticsVisitor,
    { visitorId: identity.visitorId },
    {
      $setOnInsert: {
        firstSeenAt: now,
        source,
      },
      $set: {
        lastSeenAt: now,
        expiresAt: getRetentionDate(now),
      },
    },
  );

  return session;
};

const persistEvent = async ({
  identity,
  req,
  source,
  type,
  path,
  title = "",
  productId = null,
  productName = "",
  category = "",
  eventId,
}) => {
  const existing = await AnalyticsEvent.exists({ eventId });
  if (existing) return { accepted: true, duplicate: true };

  const session = await saveVisitorAndSession({
    identity,
    req,
    path,
    source,
  });
  const now = new Date();

  if (type === "page_view") {
    if (session.currentPath && session.pageStartedAt) {
      const durationSeconds = Math.max(
        0,
        Math.min(
          SESSION_INACTIVE_MS / 1000,
          Math.floor((now.getTime() - session.pageStartedAt.getTime()) / 1000),
        ),
      );
      const previousPage = await AnalyticsEvent.findOne({
        sessionId: session.sessionId,
        type: "page_view",
        path: session.currentPath,
      })
        .sort({ occurredAt: -1 })
        .select("_id")
        .lean();
      if (previousPage) {
        await AnalyticsEvent.updateOne(
          { _id: previousPage._id },
          { $set: { durationSeconds } },
        );
      }
    }

    await AnalyticsSession.updateOne(
      { _id: session._id },
      {
        $set: {
          currentPath: path,
          exitPath: path,
          pageStartedAt: now,
        },
      },
    );
  } else {
    await AnalyticsSession.updateOne(
      { _id: session._id },
      { $set: { currentPath: path, exitPath: path } },
    );
  }

  try {
    await AnalyticsEvent.create({
      eventId,
      visitorId: identity.visitorId,
      sessionId: identity.sessionId,
      type,
      path,
      title,
      productId,
      productName,
      category,
      occurredAt: now,
      expiresAt: getRetentionDate(now),
    });
  } catch (error) {
    if (error?.code === 11000) return { accepted: true, duplicate: true };
    throw error;
  }

  return { accepted: true, duplicate: false };
};

export const trackAnalyticsEvent = async (payload, req) => {
  const data = validateOrThrow(analyticsEventSchema, payload);
  const path = normalizeAnalyticsPath(data.path);
  return persistEvent({
    identity: data,
    req,
    source: normalizeAnalyticsSource(data.attribution),
    type: data.type,
    path,
    title: path.includes("[orderId]") ? "" : data.title,
    productId: data.productId || null,
    productName: data.productName,
    category: data.category,
    eventId: data.eventId,
  });
};

export const recordAnalyticsHeartbeat = async (payload, req) => {
  const data = validateOrThrow(analyticsHeartbeatSchema, payload);
  const path = normalizeAnalyticsPath(data.path);
  const session = await saveVisitorAndSession({
    identity: data,
    req,
    path,
    source: normalizeAnalyticsSource(),
  });
  await AnalyticsSession.updateOne(
    { _id: session._id },
    { $set: { currentPath: path, exitPath: path } },
  );
  return { accepted: true };
};

export const recordAnalyticsPurchase = async (payload, req) => {
  const data = validateOrThrow(analyticsPurchaseSchema, payload);
  const order = await Order.findOne({
    _id: data.orderId,
    user: req.user._id,
    paymentStatus: { $in: ["Paid", "PartiallyRefunded"] },
    orderStatus: { $ne: "Cancelled" },
  })
    .select("_id items")
    .lean();

  if (!order) return { accepted: false, reason: "order_not_eligible" };

  const now = new Date();
  await saveVisitorAndSession({
    identity: data,
    req,
    path: "/order-success",
    source: normalizeAnalyticsSource(),
  });
  try {
    await AnalyticsEvent.create({
      eventId: `purchase:${order._id}`,
      visitorId: data.visitorId,
      sessionId: data.sessionId,
      type: "purchase",
      path: "/order-success",
      orderId: order._id,
      occurredAt: now,
      expiresAt: getRetentionDate(now),
    });
    return { accepted: true, duplicate: false };
  } catch (error) {
    if (error?.code === 11000) return { accepted: true, duplicate: true };
    throw error;
  }
};

const getRange = ({ from, to } = {}) => {
  const end = to ? new Date(to) : new Date();
  const start = from
    ? new Date(from)
    : new Date(end.getTime() - 29 * DAY_MS);
  if (!from) start.setHours(0, 0, 0, 0);
  return { start, end };
};

const groupByDay = [
  {
    $group: {
      _id: {
        $dateToString: { format: "%Y-%m-%d", date: "$date", timezone: "UTC" },
      },
      value: { $sum: 1 },
    },
  },
  { $sort: { _id: 1 } },
];

export const getAnalyticsOverview = async (query = {}) => {
  const { start, end } = getRange(query);
  const range = { $gte: start, $lte: end };
  const activeCutoff = new Date();
  const now = new Date();
  const orderMatch = {
    createdAt: range,
    paymentStatus: { $in: ["Paid", "PartiallyRefunded"] },
    orderStatus: { $ne: "Cancelled" },
  };

  const [
    totalVisitors,
    newVisitors,
    returningVisitors,
    todayVisitors,
    sessions,
    activeSessions,
    activeSessionCount,
    activeVisitorIds,
    pageViews,
    eventCounts,
    pageRows,
    landingRows,
    exitRows,
    bounceStats,
    sourceRows,
    purchaseSourceRows,
    deviceRows,
    browserRows,
    operatingSystemRows,
    productRows,
    visitorSeries,
    pageViewSeries,
    orderTotals,
    orderSeries,
    purchaseProductRows,
  ] = await Promise.all([
    AnalyticsVisitor.countDocuments({ lastSeenAt: range }),
    AnalyticsVisitor.countDocuments({ firstSeenAt: range }),
    AnalyticsVisitor.countDocuments({
      firstSeenAt: { $lt: start },
      lastSeenAt: range,
    }),
    AnalyticsVisitor.countDocuments({
      lastSeenAt: {
        $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
        $lte: now,
      },
    }),
    AnalyticsSession.aggregate([
      { $match: { startedAt: range } },
      {
        $project: {
          durationSeconds: {
            $min: [
              SESSION_INACTIVE_MS / 1000,
              { $max: [0, { $divide: [{ $subtract: ["$lastActiveAt", "$startedAt"] }, 1000] }] },
            ],
          },
        },
      },
      { $group: { _id: null, totalSessions: { $sum: 1 }, averageDurationSeconds: { $avg: "$durationSeconds" } } },
    ]),
    AnalyticsSession.find({ activeUntil: { $gt: activeCutoff } })
      .select("visitorId sessionId currentPath device country lastActiveAt")
      .sort({ lastActiveAt: -1 })
      .limit(100)
      .lean(),
    AnalyticsSession.countDocuments({ activeUntil: { $gt: activeCutoff } }),
    AnalyticsSession.distinct("visitorId", { activeUntil: { $gt: activeCutoff } }),
    AnalyticsEvent.countDocuments({ type: "page_view", occurredAt: range }),
    AnalyticsEvent.aggregate([
      { $match: { occurredAt: range } },
      {
        $group: {
          _id: "$type",
          count: { $sum: 1 },
          visitors: { $addToSet: "$visitorId" },
          sessions: { $addToSet: "$sessionId" },
        },
      },
      {
        $project: {
          count: 1,
          visitors: { $size: "$visitors" },
          sessions: { $size: "$sessions" },
        },
      },
    ]),
    AnalyticsEvent.aggregate([
      { $match: { type: "page_view", occurredAt: range } },
      {
        $group: {
          _id: "$path",
          pageViews: { $sum: 1 },
          uniqueVisitors: { $addToSet: "$visitorId" },
          averageTimeSeconds: { $avg: "$durationSeconds" },
        },
      },
      { $project: { pageViews: 1, uniqueVisitors: { $size: "$uniqueVisitors" }, averageTimeSeconds: { $round: ["$averageTimeSeconds", 0] } } },
      { $sort: { pageViews: -1 } },
      { $limit: 10 },
    ]),
    AnalyticsSession.aggregate([
      { $match: { startedAt: range } },
      { $group: { _id: "$entryPath", sessions: { $sum: 1 }, visitors: { $addToSet: "$visitorId" } } },
      { $project: { path: "$_id", sessions: 1, visitors: { $size: "$visitors" } } },
      { $sort: { sessions: -1 } },
      { $limit: 10 },
    ]),
    AnalyticsSession.aggregate([
      { $match: { startedAt: range } },
      { $group: { _id: "$exitPath", sessions: { $sum: 1 }, visitors: { $addToSet: "$visitorId" } } },
      { $project: { path: "$_id", sessions: 1, visitors: { $size: "$visitors" } } },
      { $sort: { sessions: -1 } },
      { $limit: 10 },
    ]),
    AnalyticsEvent.aggregate([
      { $match: { type: "page_view", occurredAt: range } },
      { $group: { _id: "$sessionId", pageViews: { $sum: 1 } } },
      {
        $group: {
          _id: null,
          sessionsWithPageViews: { $sum: 1 },
          singlePageSessions: { $sum: { $cond: [{ $eq: ["$pageViews", 1] }, 1, 0] } },
        },
      },
    ]),
    AnalyticsSession.aggregate([
      { $match: { startedAt: range } },
      {
        $group: {
          _id: {
            source: "$source.source",
            medium: "$source.medium",
            campaign: "$source.campaign",
            referrerDomain: "$source.referrerDomain",
          },
          sessions: { $sum: 1 },
          visitors: { $addToSet: "$visitorId" },
        },
      },
      {
        $project: {
          source: "$_id.source",
          medium: "$_id.medium",
          campaign: "$_id.campaign",
          referrerDomain: "$_id.referrerDomain",
          sessions: 1,
          visitors: { $size: "$visitors" },
        },
      },
      { $sort: { sessions: -1 } },
      { $limit: 10 },
    ]),
    AnalyticsEvent.aggregate([
      { $match: { type: "purchase", occurredAt: range, orderId: { $ne: null } } },
      {
        $lookup: {
          from: AnalyticsSession.collection.name,
          localField: "sessionId",
          foreignField: "sessionId",
          as: "session",
        },
      },
      { $unwind: "$session" },
      {
        $group: {
          _id: {
            source: "$session.source.source",
            medium: "$session.source.medium",
            campaign: "$session.source.campaign",
            referrerDomain: "$session.source.referrerDomain",
          },
          orders: { $addToSet: "$orderId" },
        },
      },
      {
        $project: {
          source: "$_id.source",
          medium: "$_id.medium",
          campaign: "$_id.campaign",
          referrerDomain: "$_id.referrerDomain",
          orders: { $size: "$orders" },
        },
      },
    ]),
    AnalyticsSession.aggregate([
      { $match: { startedAt: range } },
      { $group: { _id: "$device", sessions: { $sum: 1 } } },
      { $sort: { sessions: -1 } },
    ]),
    AnalyticsSession.aggregate([
      { $match: { startedAt: range } },
      { $group: { _id: "$browser", sessions: { $sum: 1 } } },
      { $sort: { sessions: -1 } },
    ]),
    AnalyticsSession.aggregate([
      { $match: { startedAt: range } },
      { $group: { _id: "$operatingSystem", sessions: { $sum: 1 } } },
      { $sort: { sessions: -1 } },
    ]),
    AnalyticsEvent.aggregate([
      { $match: { type: { $in: ["product_view", "add_to_cart"] }, occurredAt: range, productId: { $ne: null } } },
      {
        $group: {
          _id: "$productId",
          views: { $sum: { $cond: [{ $eq: ["$type", "product_view"] }, 1, 0] } },
          addToCart: { $sum: { $cond: [{ $eq: ["$type", "add_to_cart"] }, 1, 0] } },
          name: { $last: "$productName" },
        },
      },
      { $sort: { views: -1 } },
      { $limit: 10 },
    ]),
    AnalyticsSession.aggregate([
      { $match: { startedAt: range } },
      { $group: { _id: { visitorId: "$visitorId", day: { $dateToString: { format: "%Y-%m-%d", date: "$startedAt", timezone: "UTC" } } } } },
      { $project: { date: { $dateFromString: { dateString: "$_id.day" } } } },
      ...groupByDay,
    ]),
    AnalyticsEvent.aggregate([
      { $match: { type: "page_view", occurredAt: range } },
      { $project: { date: "$occurredAt" } },
      ...groupByDay,
    ]),
    Order.aggregate([
      { $match: orderMatch },
      {
        $group: {
          _id: null,
          orders: { $sum: 1 },
          revenue: {
            $sum: {
              $max: [
                0,
                { $subtract: ["$totalAmount", { $ifNull: ["$refundAmount", 0] }] },
              ],
            },
          },
        },
      },
    ]),
    Order.aggregate([
      { $match: orderMatch },
      { $project: { date: "$createdAt" } },
      ...groupByDay,
    ]),
    Order.aggregate([
      { $match: orderMatch },
      { $unwind: "$items" },
      { $group: { _id: "$items.product", orders: { $addToSet: "$_id" } } },
      { $project: { purchases: { $size: "$orders" } } },
    ]),
  ]);

  const eventCountMap = Object.fromEntries(
    eventCounts.map((row) => [row._id, row]),
  );
  const trafficSourceMap = new Map(
    sourceRows.map((row) => [
      JSON.stringify([row.source, row.medium, row.campaign, row.referrerDomain]),
      { ...row, source: row.source || "direct", orders: 0 },
    ]),
  );
  for (const row of purchaseSourceRows) {
    const key = JSON.stringify([row.source, row.medium, row.campaign, row.referrerDomain]);
    const existing = trafficSourceMap.get(key) || {
      source: row.source || "direct",
      medium: row.medium,
      campaign: row.campaign,
      referrerDomain: row.referrerDomain,
      sessions: 0,
      visitors: 0,
    };
    existing.orders = row.orders;
    trafficSourceMap.set(key, existing);
  }
  const purchaseCounts = new Map(
    purchaseProductRows.map(({ _id, purchases }) => [String(_id), purchases]),
  );
  const productIds = productRows.map(({ _id }) => _id).filter(Boolean);
  const products = productIds.length
    ? await Product.find({ _id: { $in: productIds } })
        .select("name thumbnail")
        .lean()
    : [];
  const productMap = new Map(products.map((product) => [String(product._id), product]));
  const productPerformance = productRows.map((row) => {
    const product = productMap.get(String(row._id));
    return {
      productId: row._id,
      name: product?.name || row.name || "Unavailable product",
      image: product?.thumbnail?.url || null,
      views: row.views,
      addToCart: row.addToCart,
      purchases: purchaseCounts.get(String(row._id)) || 0,
    };
  });

  return {
    range: { from: start, to: end },
    totals: {
      totalVisitors,
      activeVisitors: activeVisitorIds.length,
      activeSessions: activeSessionCount,
      todayVisitors,
      newVisitors,
      returningVisitors,
      totalPageViews: pageViews,
      totalSessions: sessions[0]?.totalSessions || 0,
      averageSessionDurationSeconds: Math.round(sessions[0]?.averageDurationSeconds || 0),
      bounceRate: bounceStats[0]?.sessionsWithPageViews
        ? Math.round((bounceStats[0].singlePageSessions / bounceStats[0].sessionsWithPageViews) * 10000) / 100
        : 0,
    },
    engagement: {
      productViews: eventCountMap.product_view?.count || 0,
      addToCart: eventCountMap.add_to_cart?.count || 0,
      checkouts: eventCountMap.begin_checkout?.count || 0,
      orders: orderTotals[0]?.orders || 0,
      revenue: Math.round((orderTotals[0]?.revenue || 0) * 100) / 100,
      addToCartRate: eventCountMap.product_view?.visitors
        ? Math.round(((eventCountMap.add_to_cart?.visitors || 0) / eventCountMap.product_view.visitors) * 10000) / 100
        : 0,
      checkoutConversionRate: eventCountMap.begin_checkout?.sessions
        ? Math.round(((eventCountMap.purchase?.sessions || 0) / eventCountMap.begin_checkout.sessions) * 10000) / 100
        : 0,
      visitorToOrderConversionRate: totalVisitors
        ? Math.round(((eventCountMap.purchase?.visitors || 0) / totalVisitors) * 10000) / 100
        : 0,
      purchaseConversionRate: sessions[0]?.totalSessions
        ? Math.round(((eventCountMap.purchase?.sessions || 0) / sessions[0].totalSessions) * 10000) / 100
        : 0,
    },
    charts: {
      visitorsOverTime: visitorSeries.map(({ _id, value }) => ({ date: _id, visitors: value })),
      pageViewsOverTime: pageViewSeries.map(({ _id, value }) => ({ date: _id, pageViews: value })),
      visitorsVsOrders: orderSeries.map(({ _id, value }) => ({ date: _id, orders: value })),
      newVsReturning: [
        { name: "New", value: newVisitors },
        { name: "Returning", value: returningVisitors },
      ],
      trafficSources: [...trafficSourceMap.values()].sort((a, b) => b.sessions - a.sessions).slice(0, 10),
      devices: deviceRows.map(({ _id, sessions: count }) => ({ device: _id, sessions: count })),
      browsers: browserRows.map(({ _id, sessions: count }) => ({ browser: _id, sessions: count })),
      operatingSystems: operatingSystemRows.map(({ _id, sessions: count }) => ({ operatingSystem: _id, sessions: count })),
    },
    topPages: pageRows.map(({ _id, ...row }) => ({ path: _id, ...row })),
    landingPages: landingRows,
    exitPages: exitRows,
    topProducts: productPerformance,
    liveVisitors: activeSessions.map((session) => ({
      visitorId: session.visitorId,
      sessionId: session.sessionId,
      currentPath: session.currentPath,
      device: session.device,
      country: session.country,
      lastActiveAt: session.lastActiveAt,
    })),
  };
};

export const getAnalyticsRealtime = async ({ page = 1, limit = 50 } = {}) => {
  const cutoff = new Date();
  const skip = (page - 1) * limit;
  const [sessions, activeSessions, activeVisitorIds] = await Promise.all([
    AnalyticsSession.find({ activeUntil: { $gt: cutoff } })
      .select("visitorId sessionId currentPath device country lastActiveAt")
      .sort({ lastActiveAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AnalyticsSession.countDocuments({ activeUntil: { $gt: cutoff } }),
    AnalyticsSession.distinct("visitorId", { activeUntil: { $gt: cutoff } }),
  ]);
  return {
    activeSessions,
    activeVisitors: activeVisitorIds.length,
    pagination: {
      page,
      limit,
      total: activeSessions,
      totalPages: Math.ceil(activeSessions / limit),
    },
    visitors: sessions.map((session) => ({
      visitorId: session.visitorId,
      sessionId: session.sessionId,
      currentPath: session.currentPath,
      device: session.device,
      country: session.country,
      lastActiveAt: session.lastActiveAt,
    })),
  };
};
