import { createError } from "./createError.js";

const DEFAULT_RAZORPAY_TIMEOUT_MS = 15000;

export const getRazorpayMode = () => {
  const configuredMode = String(process.env.RAZORPAY_MODE || "")
    .trim()
    .toLowerCase();
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const inferredMode = keyId.startsWith("rzp_live_") ? "live" : "test";
  const mode = configuredMode || inferredMode;
  if (!["test", "live"].includes(mode)) {
    throw createError("RAZORPAY_MODE must be either test or live", 503);
  }
  return mode;
};

export const assertRazorpayMode = () => {
  const mode = getRazorpayMode();
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const keyMode = keyId.startsWith("rzp_test_")
    ? "test"
    : keyId.startsWith("rzp_live_")
      ? "live"
      : null;

  if (!keyMode) {
    throw createError("RAZORPAY_KEY_ID must use the rzp_test_ or rzp_live_ prefix", 503);
  }

  if (keyMode !== mode) {
    throw createError(`Razorpay ${mode.toUpperCase()} mode does not match the configured key`, 503);
  }

  return mode;
};

export const toPaise = (amount) => {
  const value = Number(amount || 0);
  if (!Number.isFinite(value)) return 0;

  const negative = value < 0;
  const [coefficient, exponentText = "0"] = Math.abs(value).toString().split("e");
  const exponent = Number(exponentText);
  const [whole, fraction = ""] = coefficient.split(".");
  const coefficientDigits = BigInt(`${whole}${fraction}` || "0");
  const paisePower = exponent - fraction.length + 2;

  let paise;
  if (paisePower >= 0) {
    paise = coefficientDigits * 10n ** BigInt(paisePower);
  } else {
    const divisor = 10n ** BigInt(-paisePower);
    const quotient = coefficientDigits / divisor;
    const remainder = coefficientDigits % divisor;
    paise = quotient + (remainder * 2n >= divisor ? 1n : 0n);
  }

  return Number(negative ? -paise : paise);
};

export const fromPaise = (paise) =>
  Number((Number(paise || 0) / 100).toFixed(2));

export const getRazorpayTimeoutMs = () => {
  const configured = Number(process.env.RAZORPAY_REQUEST_TIMEOUT_MS);
  return Number.isFinite(configured) && configured > 0 && configured <= 120_000
    ? configured
    : DEFAULT_RAZORPAY_TIMEOUT_MS;
};

export const getRazorpayAuthHeader = () => {
  assertRazorpayMode();
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw createError("Payment gateway credentials are not configured", 500);
  }

  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
};

const createGatewayError = (message, statusCode, { isUncertain = false, code = null } = {}) => {
  const error = createError(message, statusCode);
  error.isUncertain = isUncertain;
  error.gatewayCode = code;
  return error;
};

export const razorpayFetchJson = async (
  url,
  { method = "GET", headers = {}, body = undefined, timeoutMs = getRazorpayTimeoutMs() } = {},
) => {
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

  let response;

  try {
    response = await fetch(url, {
      method,
      headers: {
        Authorization: getRazorpayAuthHeader(),
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      ...(body !== undefined
        ? { body: typeof body === "string" ? body : JSON.stringify(body) }
        : {}),
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw createGatewayError(
        "Razorpay request timed out. Gateway state is uncertain — verify the gateway request status before retrying.",
        504,
        { isUncertain: true, code: "GATEWAY_TIMEOUT" },
      );
    }

    throw createGatewayError(
      "Unable to reach Razorpay payment gateway. Verify the gateway request status before retrying.",
      502,
      { isUncertain: true, code: "GATEWAY_NETWORK_ERROR" },
    );
  } finally {
    clearTimeout(timeoutHandle);
  }

  let data;

  try {
    data = await response.json();
  } catch {
    throw createGatewayError(
      "Invalid response received from Razorpay. Verify the gateway request status before retrying.",
      502,
      { isUncertain: true, code: "GATEWAY_INVALID_JSON" },
    );
  }

  if (!response.ok) {
    const gatewayDescription =
      data?.error?.description ||
      data?.message ||
      "Razorpay gateway request failed";
    const isServerError = response.status >= 500 || response.status === 429;
    const mappedStatus = isServerError
      ? 502
      : response.status === 404
        ? 404
        : 400;

    throw createGatewayError(gatewayDescription, mappedStatus, {
      isUncertain: isServerError,
      code: data?.error?.code || null,
    });
  }

  return data;
};

export const fetchRazorpayRefund = async (refundId, { timeoutMs } = {}) => {
  if (!refundId || typeof refundId !== "string") {
    throw createError("Razorpay refund ID is required", 400);
  }

  const refundData = await razorpayFetchJson(
    `https://api.razorpay.com/v1/refunds/${encodeURIComponent(refundId)}`,
    { method: "GET", timeoutMs },
  );

  if (
    !refundData?.id ||
    !["pending", "processed", "failed"].includes(refundData.status)
  ) {
    throw createGatewayError("Invalid Razorpay refund response", 502, {
      isUncertain: true,
    });
  }

  return refundData;
};

export const fetchRazorpayPaymentRefunds = async (
  razorpayPaymentId,
  { timeoutMs } = {},
) => {
  if (!razorpayPaymentId || typeof razorpayPaymentId !== "string") {
    throw createError("Razorpay payment ID is required", 400);
  }

  const data = await razorpayFetchJson(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpayPaymentId)}/refunds?count=25`,
    { method: "GET", timeoutMs },
  );

  return Array.isArray(data?.items) ? data.items : [];
};

export const createRazorpayOrder = async (payload, { timeoutMs } = {}) => {
  if (
    !Number.isInteger(payload?.amount) ||
    !Number.isSafeInteger(payload.amount) ||
    payload.amount <= 0 ||
    payload.currency !== "INR" ||
    typeof payload.receipt !== "string" ||
    payload.receipt.length < 1 ||
    payload.receipt.length > 40
  ) {
    throw createError("Invalid Razorpay order request", 400);
  }

  const order = await razorpayFetchJson("https://api.razorpay.com/v1/orders", {
    method: "POST",
    body: payload,
    timeoutMs,
  });

  if (
    typeof order?.id !== "string" ||
    !order.id ||
    order.amount !== payload.amount ||
    order.currency !== payload.currency
  ) {
    throw createGatewayError("Invalid order response received from Razorpay", 502, {
      isUncertain: true,
      code: "GATEWAY_INVALID_ORDER_RESPONSE",
    });
  }

  return order;
};

export const fetchRazorpayPayment = async (paymentId, { timeoutMs } = {}) => {
  if (!paymentId || typeof paymentId !== "string" || paymentId.length > 100) {
    throw createError("Razorpay payment ID is required", 400);
  }

  return razorpayFetchJson(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
    { method: "GET", timeoutMs },
  );
};

export const fetchRazorpayOrderPayments = async (orderId, { timeoutMs } = {}) => {
  if (!orderId || typeof orderId !== "string" || orderId.length > 100) {
    throw createError("Razorpay order ID is required", 400);
  }

  const data = await razorpayFetchJson(
    `https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}/payments?count=100`,
    { method: "GET", timeoutMs },
  );

  if (!Array.isArray(data?.items)) {
    throw createGatewayError("Invalid payment attempts response from Razorpay", 502, {
      isUncertain: true,
      code: "GATEWAY_INVALID_ORDER_PAYMENTS",
    });
  }

  return {
    items: data.items,
    hasMore: Boolean(data.has_more),
  };
};

export const createRazorpayRefund = async ({
  razorpayPaymentId,
  amountPaise,
  receipt,
  notes = {},
  idempotencyKey,
  timeoutMs,
}) => {
  if (!razorpayPaymentId || !Number.isInteger(amountPaise) || amountPaise <= 0) {
    throw createError("Invalid refund request parameters", 400);
  }

  const payload = {
    amount: amountPaise,
    notes,
  };

  if (receipt) {
    payload.receipt = String(receipt).slice(0, 40);
  }

  const refundData = await razorpayFetchJson(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpayPaymentId)}/refund`,
    {
      method: "POST",
      headers: idempotencyKey
        ? { "X-Refund-Idempotency": idempotencyKey }
        : {},
      body: payload,
      timeoutMs,
    },
  );

  if (!refundData?.id || !refundData?.status) {
    throw createGatewayError("Invalid refund response from Razorpay", 502, {
      isUncertain: true,
    });
  }

  return refundData;
};

