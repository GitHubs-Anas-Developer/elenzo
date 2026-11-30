const INVALID_AWB_VALUES = new Set(["-", "n/a", "na", "null", "undefined"]);

export const SHIPROCKET_TRACKING_URL =
  "https://www.shiprocket.in/shipment-tracking/";

export const getValidAwb = (value) => {
  if (typeof value !== "string" && typeof value !== "number") return "";

  const awb = String(value).trim();
  return awb && !INVALID_AWB_VALUES.has(awb.toLowerCase()) ? awb : "";
};
