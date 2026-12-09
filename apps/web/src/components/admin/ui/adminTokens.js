export const ADMIN_TOKENS = {
  colors: {
    primary: "#0755E9",
    primaryHover: "#0645C4",
    primaryActive: "#0539A3",
    primaryLight: "#EFF6FF",
    primarySoft: "#DBEAFE",
    darkBlue: "#082B70",
    white: "#FFFFFF",
    pageBg: "#F8FAFC",
    surfaceSubtle: "#F8FAFC",
    surfaceMuted: "#F1F5F9",
    textPrimary: "#101828",
    textSecondary: "#64748B",
    textMuted: "#94A3B8",
    border: "#E2E8F0",
    borderHover: "#CBD5E1",
    success: "#16A34A",
    successLight: "#F0FDF4",
    warning: "#D97706",
    warningLight: "#FFFBEB",
    danger: "#DC2626",
    dangerLight: "#FEF2F2",
    info: "#0284C7",
    infoLight: "#F0F9FF",
  },
  layout: {
    sidebarWidth: 256,
    sidebarCollapsedWidth: 76,
    headerHeight: 64,
    contentMaxWidth: "100%",
    cardRadius: 14,
    controlRadius: 10,
    controlHeight: 48,
  },
  shadows: {
    card: "0 1px 3px rgba(16, 24, 40, 0.045), 0 1px 2px rgba(16, 24, 40, 0.025)",
    cardHover: "0 8px 20px rgba(8, 43, 112, 0.07)",
    focus: "0 0 0 3px rgba(7, 85, 233, 0.16)",
    modal: "0 20px 44px rgba(16, 24, 40, 0.14)",
  },
};

export const ORDER_STATUS_COLORS = {
  Pending: "gold",
  Confirmed: "blue",
  Processing: "geekblue",
  Packed: "cyan",
  "Ready to Ship": "orange",
  Shipped: "purple",
  Delivered: "green",
  Cancelled: "red",
};

export const PAYMENT_STATUS_COLORS = {
  Created: "gold",
  Pending: "gold",
  Paid: "green",
  Failed: "red",
  RefundPending: "orange",
  PartiallyRefunded: "orange",
  Refunded: "default",
};

export const RETURN_STATUS_COLORS = {
  Requested: "gold",
  Approved: "blue",
  Rejected: "red",
  ProductReceived: "cyan",
  InspectionPassed: "geekblue",
  InspectionFailed: "volcano",
  RefundProcessing: "purple",
  Refunded: "green",
};

export const REFUND_STATUS_COLORS = {
  Processed: "green",
  SUCCESS: "green",
  Processing: "blue",
  PROCESSING: "blue",
  Pending: "gold",
  PENDING: "gold",
  Failed: "red",
  FAILED: "red",
  RECONCILIATION_REQUIRED: "orange",
  NOT_REQUIRED: "default",
};

export const SHIPMENT_STATUS_COLORS = {
  PENDING: "gold",
  NEW: "blue",
  "PICKUP SCHEDULED": "cyan",
  "PICKED UP": "geekblue",
  "IN TRANSIT": "purple",
  "OUT FOR DELIVERY": "orange",
  DELIVERED: "green",
};

export const formatAdminCurrency = (amount = 0, decimals = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: decimals,
  }).format(Number(amount || 0));

export const formatAdminDate = (date, includeTime = false) => {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
};

export const formatStatusLabel = (value) => {
  if (!value) return "—";
  return String(value)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ");
};
