import { z } from "zod";

const identifier = z.string().regex(/^[A-Za-z0-9_-]{16,64}$/);

export const analyticsEventSchema = z.object({
  visitorId: identifier,
  sessionId: identifier,
  eventId: z.string().regex(/^[A-Za-z0-9:_-]{16,100}$/),
  type: z.enum([
    "page_view",
    "product_view",
    "category_view",
    "search",
    "add_to_cart",
    "remove_from_cart",
    "begin_checkout",
    "sign_up",
    "login",
  ]),
  path: z.string().regex(/^\/[^?#\u0000-\u001f]*$/).max(300).default("/"),
  title: z.string().trim().max(180).optional().default(""),
  productId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  productName: z.string().trim().max(120).optional().default(""),
  category: z.string().trim().max(120).optional().default(""),
  attribution: z
    .object({
      utmSource: z.string().trim().max(80).optional(),
      utmMedium: z.string().trim().max(80).optional(),
      utmCampaign: z.string().trim().max(120).optional(),
      referrerDomain: z.string().trim().max(120).optional(),
    })
    .optional(),
});

export const analyticsHeartbeatSchema = z.object({
  visitorId: identifier,
  sessionId: identifier,
  path: z.string().regex(/^\/[^?#\u0000-\u001f]*$/).max(300).default("/"),
});

export const analyticsPurchaseSchema = z.object({
  visitorId: identifier,
  sessionId: identifier,
  orderId: z.string().regex(/^[a-f\d]{24}$/i),
});

export const analyticsRangeSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
}).refine(
  ({ from, to }) => !from || !to || from <= to,
  { message: "The start date must be before the end date" },
);

export const analyticsRealtimeQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const normalizeAnalyticsSource = (attribution = {}) => {
  const clean = (value) =>
    String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, "")
      .slice(0, 120) || null;
  const utmSource = clean(attribution.utmSource);
  const referrer = clean(attribution.referrerDomain);
  let source = "direct";

  if (utmSource) {
    source = utmSource;
  } else if (referrer) {
    if (/(^|\.)google\./.test(referrer)) source = "google";
    else if (/(^|\.)instagram\.com$/.test(referrer)) source = "instagram";
    else if (/(^|\.)facebook\.com$/.test(referrer) || /(^|\.)fb\.com$/.test(referrer)) source = "facebook";
    else if (/(^|\.)whatsapp\.com$/.test(referrer) || /(^|\.)wa\.me$/.test(referrer)) source = "whatsapp";
    else source = "referral";
  }

  return {
    source,
    medium: clean(attribution.utmMedium),
    campaign: clean(attribution.utmCampaign),
    referrerDomain: referrer,
  };
};

export const normalizeAnalyticsPath = (path = "/") => {
  const safePath = String(path || "/").split(/[?#]/, 1)[0].slice(0, 300) || "/";
  if (/^\/order-success\/[^/]+$/.test(safePath)) {
    return "/order-success/[orderId]";
  }
  const orderDetail = safePath.match(/^\/account\/orders\/[^/]+(\/tracking)?$/);
  if (orderDetail) {
    return `/account/orders/[orderId]${orderDetail[1] || ""}`;
  }
  return safePath;
};

export const classifyUserAgent = (userAgent = "") => {
  const ua = String(userAgent).toLowerCase();
  const device = /ipad|tablet|kindle|playbook/.test(ua)
    ? "tablet"
    : /mobile|iphone|ipod|android/.test(ua)
      ? "mobile"
      : "desktop";
  const browser = /edg\//.test(ua)
    ? "Edge"
    : /firefox\//.test(ua)
      ? "Firefox"
      : /chrome\//.test(ua) && !/edg\//.test(ua)
        ? "Chrome"
        : /safari\//.test(ua) && !/chrome\//.test(ua)
          ? "Safari"
          : "Other";
  const operatingSystem = /android/.test(ua)
    ? "Android"
    : /iphone|ipad|ipod/.test(ua)
      ? "iOS"
      : /windows/.test(ua)
        ? "Windows"
        : /mac os|macintosh/.test(ua)
          ? "macOS"
          : /linux/.test(ua)
            ? "Linux"
            : "Other";

  return { device, browser, operatingSystem };
};
