const CONSENT_KEY = "elenzo-analytics-consent";
const VISITOR_KEY = "elenzo-analytics-visitor";
const SESSION_KEY = "elenzo-analytics-session";
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;
const HEARTBEAT_INTERVAL_MS = Math.min(
  300_000,
  Math.max(
    10_000,
    Number(process.env.NEXT_PUBLIC_ANALYTICS_HEARTBEAT_INTERVAL_MS) || 30_000,
  ),
);
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
let documentReferrerCaptured = false;
let sessionConsentOverride = null;

const createId = () => {
  if (typeof crypto === "undefined") return null;
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  if (typeof crypto.getRandomValues !== "function") return null;

  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
};

const getIdentity = () => {
  if (typeof window === "undefined") return null;
  let visitorId = window.localStorage.getItem(VISITOR_KEY);
  if (!visitorId) {
    visitorId = createId();
    if (!visitorId) return null;
    window.localStorage.setItem(VISITOR_KEY, visitorId);
  }

  const now = Date.now();
  let session;
  try {
    session = JSON.parse(window.sessionStorage.getItem(SESSION_KEY) || "null");
  } catch {
    session = null;
  }
  if (!session?.sessionId || now - Number(session.lastActivityAt) > SESSION_TIMEOUT_MS) {
    session = { sessionId: createId(), lastActivityAt: now };
  } else {
    session.lastActivityAt = now;
  }
  window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));

  return { visitorId, sessionId: session.sessionId };
};

const getAttribution = () => {
  if (typeof window === "undefined") return undefined;
  const params = new URLSearchParams(window.location.search);
  let referrerDomain;
  try {
    if (document.referrer && !documentReferrerCaptured) {
      documentReferrerCaptured = true;
      const referrer = new URL(document.referrer);
      if (referrer.origin !== window.location.origin) {
        referrerDomain = referrer.hostname;
      }
    }
  } catch {
    referrerDomain = undefined;
  }

  const attribution = {
    utmSource: params.get("utm_source") || undefined,
    utmMedium: params.get("utm_medium") || undefined,
    utmCampaign: params.get("utm_campaign") || undefined,
    referrerDomain,
  };
  return Object.values(attribution).some(Boolean) ? attribution : undefined;
};

const normalizeConsentChoice = (value) =>
  value === "granted" || value === "denied" ? value : null;

export const hasAnalyticsConsent = () =>
  typeof window !== "undefined" &&
  (() => {
    if (sessionConsentOverride !== null) {
      return sessionConsentOverride === "granted";
    }
    try {
      return window.localStorage.getItem(CONSENT_KEY) === "granted";
    } catch (error) {
      console.warn("Analytics consent could not be read.", error);
      return false;
    }
  })();

export const getAnalyticsConsentChoice = () => {
  if (typeof window === "undefined") return null;
  if (sessionConsentOverride !== null) {
    return normalizeConsentChoice(sessionConsentOverride);
  }
  try {
    return normalizeConsentChoice(window.localStorage.getItem(CONSENT_KEY));
  } catch (error) {
    console.warn("Analytics consent could not be read.", error);
    return null;
  }
};

export const subscribeAnalyticsConsent = (callback) => {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (event) => {
    if (!event.key || event.key === CONSENT_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener("elenzo-analytics-consent-change", callback);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("elenzo-analytics-consent-change", callback);
  };
};

export const setAnalyticsConsent = (choice) => {
  if (typeof window === "undefined") return false;
  const normalized = normalizeConsentChoice(choice);
  if (!normalized) return false;
  sessionConsentOverride = normalized;
  try {
    window.localStorage.setItem(CONSENT_KEY, normalized);
    if (normalized === "denied") {
      window.localStorage.removeItem(VISITOR_KEY);
      window.sessionStorage.removeItem(SESSION_KEY);
      documentReferrerCaptured = false;
    }
    sessionConsentOverride = null;
    window.dispatchEvent(new Event("elenzo-analytics-consent-change"));
    return true;
  } catch (error) {
    console.warn("Analytics privacy choice could not be saved.", error);
    window.dispatchEvent(new Event("elenzo-analytics-consent-change"));
    return false;
  }
};

export const trackAnalyticsEvent = async (type, details = {}) => {
  if (!hasAnalyticsConsent()) return;
  let identity;
  try {
    identity = getIdentity();
  } catch (error) {
    console.warn("Anonymous analytics identifiers could not be stored.", error);
    return;
  }
  if (!identity) {
    console.warn("First-party analytics is unavailable in this browser.");
    return;
  }

  try {
    const response = await fetch(`${API_URL}/analytics/track`, {
      method: "POST",
      credentials: "include",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...identity,
        ...details,
        type,
        eventId: createId(),
        attribution: getAttribution(),
      }),
    });
    if (!response.ok) {
      console.warn("First-party analytics event was not accepted.", response.status);
    }
  } catch (error) {
    console.warn("First-party analytics request failed.", error);
  }
};

export const sendAnalyticsHeartbeat = async (path = "/") => {
  if (!hasAnalyticsConsent()) return;
  let identity;
  try {
    identity = getIdentity();
  } catch (error) {
    console.warn("Anonymous analytics identifiers could not be stored.", error);
    return;
  }
  if (!identity) return;

  try {
    const response = await fetch(`${API_URL}/analytics/heartbeat`, {
      method: "POST",
      credentials: "include",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...identity, path }),
    });
    if (!response.ok) {
      console.warn("First-party analytics heartbeat was not accepted.", response.status);
    }
  } catch (error) {
    console.warn("First-party analytics heartbeat failed.", error);
  }
};

export const trackAnalyticsPurchase = async (orderId) => {
  if (!hasAnalyticsConsent()) return;
  let identity;
  try {
    identity = getIdentity();
  } catch (error) {
    console.warn("Anonymous analytics identifiers could not be stored.", error);
    return;
  }
  if (!identity || !orderId) return;

  try {
    const response = await fetch(`${API_URL}/analytics/purchase`, {
      method: "POST",
      credentials: "include",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...identity, orderId }),
    });
    if (!response.ok) {
      console.warn("First-party purchase analytics was not accepted.", response.status);
    }
  } catch (error) {
    console.warn("First-party purchase analytics request failed.", error);
  }
};

export const getAnalyticsHeartbeatInterval = () => HEARTBEAT_INTERVAL_MS;
