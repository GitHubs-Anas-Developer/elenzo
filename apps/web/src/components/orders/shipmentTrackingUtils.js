const INVALID_AWB_VALUES = new Set(["-", "n/a", "na", "null", "undefined"]);

export const SHIPMENT_WORKFLOW_STEPS = [
  { value: "NEW", label: "Details Recorded" },
  { value: "PICKUP SCHEDULED", label: "Pickup Scheduled" },
  { value: "PICKED UP", label: "Picked Up" },
  { value: "IN TRANSIT", label: "In Transit" },
  { value: "OUT FOR DELIVERY", label: "Out for Delivery" },
  { value: "DELIVERED", label: "Delivered" },
];

export const getValidAwb = (value) => {
  if (typeof value !== "string" && typeof value !== "number") return "";

  const awb = String(value).trim();
  return awb &&
    !INVALID_AWB_VALUES.has(awb.toLowerCase()) &&
    /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(awb) &&
    awb.replaceAll("-", "").length >= 3
    ? awb
    : "";
};

export const hasTrackingInfo = (shipment = {}) => {
  if (!shipment || typeof shipment !== "object") return false;
  const status = String(shipment.currentStatus || "PENDING")
    .trim()
    .toUpperCase();

  return Boolean(
    getValidAwb(shipment.awbCode) ||
      String(shipment.courierName || "").trim() ||
      resolveShipmentTrackingUrl(shipment) ||
      shipment.estimatedDeliveryDate ||
      shipment.shippedAt ||
      (status && status !== "PENDING") ||
      (Array.isArray(shipment.trackingHistory) && shipment.trackingHistory.length),
  );
};

export const hasShipmentSummary = (shipment = {}) => hasTrackingInfo(shipment);

export const resolveShipmentTrackingUrl = (shipment = {}) => {
  if (!shipment || typeof shipment !== "object") return "";

  const value = String(shipment.trackingUrl || "").trim();
  if (!value) return "";

  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && url.hostname
      ? url.href
      : "";
  } catch {
    return "";
  }
};

export const getNextShipmentStatuses = (currentStatus = "PENDING") => {
  const normalized = String(currentStatus || "PENDING")
    .trim()
    .toUpperCase();

  if (normalized === "DELIVERED") return [];

  const currentIdx = SHIPMENT_WORKFLOW_STEPS.findIndex(
    (step) => step.value === normalized,
  );

  return SHIPMENT_WORKFLOW_STEPS.filter((_, index) => index > currentIdx);
};
