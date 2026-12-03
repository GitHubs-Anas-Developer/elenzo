import { createError } from "../utils/createError.js";

const PRODUCTION_HOST = "apiv2.shiprocket.in";

export const getShiprocketConfig = () => {
  const mode = String(process.env.SHIPROCKET_MODE || "disabled")
    .trim()
    .toLowerCase();

  if (!["disabled", "sandbox", "live"].includes(mode)) {
    throw createError("SHIPROCKET_MODE must be disabled, sandbox, or live", 503);
  }

  if (mode === "disabled") {
    throw createError("Shiprocket integration is disabled", 503);
  }

  const email = process.env.SHIPROCKET_EMAIL?.trim();
  const password = process.env.SHIPROCKET_PASSWORD;
  const baseURL = process.env.SHIPROCKET_BASE_URL?.trim();
  const pickupPostcode = process.env.SHIPROCKET_PICKUP_POSTCODE?.trim();
  const pickupLocation = process.env.SHIPROCKET_PICKUP_LOCATION?.trim();

  if (!email || !password || !baseURL) {
    throw createError(
      "Shiprocket requires SHIPROCKET_EMAIL, SHIPROCKET_PASSWORD, and SHIPROCKET_BASE_URL",
      503,
    );
  }

  let parsedBaseURL;
  try {
    parsedBaseURL = new URL(baseURL);
  } catch {
    throw createError("SHIPROCKET_BASE_URL must be a valid HTTPS URL", 503);
  }

  const hostname = parsedBaseURL.hostname.toLowerCase().replace(/\.$/, "");
  const localHost = ["localhost", "127.0.0.1"].includes(hostname);
  if (parsedBaseURL.protocol !== "https:" && !localHost) {
    throw createError("SHIPROCKET_BASE_URL must use HTTPS", 503);
  }

  if (mode === "sandbox" && (hostname === PRODUCTION_HOST || hostname.endsWith(".shiprocket.in"))) {
    throw createError(
      "Sandbox mode cannot use Shiprocket's production API host",
      503,
    );
  }

  if (mode === "live" && hostname !== PRODUCTION_HOST) {
    throw createError("Live mode must use Shiprocket's official API host", 503);
  }

  if (!pickupPostcode || !pickupLocation) {
    throw createError(
      "SHIPROCKET_PICKUP_POSTCODE and SHIPROCKET_PICKUP_LOCATION are required",
      503,
    );
  }

  return {
    mode,
    baseURL: parsedBaseURL.toString().replace(/\/$/, ""),
    email,
    password,
    pickupPostcode,
    pickupLocation,
  };
};

export default getShiprocketConfig;
