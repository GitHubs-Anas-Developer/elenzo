import mongoose from "mongoose";

const sourceSchema = new mongoose.Schema(
  {
    source: { type: String, default: "direct", maxlength: 80 },
    medium: { type: String, default: null, maxlength: 80 },
    campaign: { type: String, default: null, maxlength: 120 },
    referrerDomain: { type: String, default: null, maxlength: 120 },
  },
  { _id: false },
);

const visitorSchema = new mongoose.Schema(
  {
    visitorId: { type: String, required: true, unique: true, maxlength: 64 },
    firstSeenAt: { type: Date, required: true },
    lastSeenAt: { type: Date, required: true },
    source: { type: sourceSchema, default: () => ({}) },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

visitorSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
visitorSchema.index({ lastSeenAt: -1 });
visitorSchema.index({ firstSeenAt: 1 });

const sessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, maxlength: 64 },
    visitorId: { type: String, required: true, index: true, maxlength: 64 },
    startedAt: { type: Date, required: true },
    lastActiveAt: { type: Date, required: true },
    activeUntil: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    currentPath: { type: String, default: "/", maxlength: 300 },
    entryPath: { type: String, default: "/", maxlength: 300 },
    exitPath: { type: String, default: "/", maxlength: 300 },
    pageStartedAt: { type: Date, default: null },
    source: { type: sourceSchema, default: () => ({}) },
    device: { type: String, enum: ["mobile", "desktop", "tablet"], default: "desktop" },
    browser: { type: String, enum: ["Chrome", "Firefox", "Safari", "Edge", "Other"], default: "Other" },
    operatingSystem: { type: String, enum: ["Android", "iOS", "Windows", "macOS", "Linux", "Other"], default: "Other" },
    country: { type: String, default: null, maxlength: 2 },
  },
  { timestamps: true },
);

sessionSchema.index({ activeUntil: 1 });
sessionSchema.index({ startedAt: -1 });
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const eventSchema = new mongoose.Schema(
  {
    eventId: { type: String, required: true, unique: true, maxlength: 100 },
    visitorId: { type: String, required: true, index: true, maxlength: 64 },
    sessionId: { type: String, required: true, index: true, maxlength: 64 },
    type: {
      type: String,
      required: true,
      enum: [
        "page_view",
        "product_view",
        "category_view",
        "search",
        "add_to_cart",
        "remove_from_cart",
        "begin_checkout",
        "purchase",
        "sign_up",
        "login",
      ],
    },
    path: { type: String, default: "/", maxlength: 300 },
    title: { type: String, default: "", maxlength: 180 },
    productId: { type: mongoose.Schema.Types.ObjectId, default: null },
    productName: { type: String, default: "", maxlength: 120 },
    category: { type: String, default: "", maxlength: 120 },
    orderId: { type: mongoose.Schema.Types.ObjectId, default: undefined },
    durationSeconds: { type: Number, default: null, min: 0 },
    occurredAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

eventSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
eventSchema.index({ type: 1, occurredAt: -1 });
eventSchema.index({ sessionId: 1, type: 1, path: 1, occurredAt: -1 });
eventSchema.index({ type: 1, productId: 1, occurredAt: -1 });
eventSchema.index(
  { orderId: 1 },
  { unique: true, sparse: true, name: "unique_analytics_purchase_order" },
);

export const AnalyticsVisitor =
  mongoose.models.AnalyticsVisitor ||
  mongoose.model("AnalyticsVisitor", visitorSchema);
export const AnalyticsSession =
  mongoose.models.AnalyticsSession ||
  mongoose.model("AnalyticsSession", sessionSchema);
export const AnalyticsEvent =
  mongoose.models.AnalyticsEvent ||
  mongoose.model("AnalyticsEvent", eventSchema);
