const isLocalhostHost = (hostname = "") => {
  const host = String(hostname || "").toLowerCase();
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "[::1]" ||
    host.endsWith(".localhost")
  );
};

const createConfigError = (message) => {
  const err = new Error(message);
  err.statusCode = 503;
  err.code = "SERVICE_CONFIG_ERROR";
  return err;
};

export const getPrimaryFrontendUrl = () => {
  const isProduction = process.env.NODE_ENV === "production";
  const raw = String(process.env.CLIENT_URL || "").trim();

  if (!raw) {
    if (isProduction) {
      console.error("Auth URL config error: CLIENT_URL is missing in production");
      throw createConfigError("Service configuration error. Please contact support.");
    }
    return new URL("http://localhost:3000");
  }

  const parsedUrls = raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      try {
        const parsed = new URL(entry);
        if (!["http:", "https:"].includes(parsed.protocol)) {
          return null;
        }
        return parsed;
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  if (parsedUrls.length === 0) {
    console.error("Auth URL config error: CLIENT_URL contains no valid HTTP(S) URLs");
    throw createConfigError("Service configuration error. Please contact support.");
  }

  const eligibleUrls = isProduction
    ? parsedUrls.filter((u) => !isLocalhostHost(u.hostname))
    : parsedUrls;

  if (eligibleUrls.length === 0) {
    console.error(
      "Auth URL config error: CLIENT_URL only contains localhost URLs in production",
    );
    throw createConfigError("Service configuration error. Please contact support.");
  }

  // Prefer canonical apex domain (non-www) over www when both are present
  const preferred =
    eligibleUrls.find((u) => !u.hostname.startsWith("www.")) || eligibleUrls[0];

  return new URL(preferred.origin);
};

export const buildFrontendUrl = (pathname = "/", queryParams = {}) => {
  const url = getPrimaryFrontendUrl();
  url.pathname = pathname;
  url.search = "";

  for (const [key, value] of Object.entries(queryParams)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
};

export const getBrandLogoUrl = () =>
  `${getPrimaryFrontendUrl().origin}/brand/elenzo-logo.png`;
