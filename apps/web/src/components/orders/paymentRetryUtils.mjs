const RETRYABLE_PAYMENT_STATUSES = new Set(["pending", "failed"]);

export const canRetryOnlinePayment = (order) => {
  const orderStatus = String(order?.orderStatus || "").trim().toLowerCase();
  const paymentMethod = String(order?.paymentMethod || "").trim().toLowerCase();
  const paymentStatus = String(order?.paymentStatus || "pending")
    .trim()
    .toLowerCase();

  return (
    orderStatus === "pending" &&
    paymentMethod === "online" &&
    RETRYABLE_PAYMENT_STATUSES.has(paymentStatus)
  );
};
