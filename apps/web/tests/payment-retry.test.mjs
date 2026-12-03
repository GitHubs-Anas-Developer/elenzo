import assert from "node:assert/strict";
import test from "node:test";

import { canRetryOnlinePayment } from "../src/components/orders/paymentRetryUtils.mjs";

test("retry is shown for pending unpaid online orders", () => {
  assert.equal(
    canRetryOnlinePayment({
      orderStatus: "Pending",
      paymentStatus: "Pending",
      paymentMethod: "Online",
    }),
    true,
  );
  assert.equal(
    canRetryOnlinePayment({
      orderStatus: "pending",
      paymentStatus: "Failed",
      paymentMethod: "online",
    }),
    true,
  );
});

test("retry is hidden for COD, paid, cancelled, or non-pending orders", () => {
  const ineligibleOrders = [
    { orderStatus: "Pending", paymentStatus: "Pending", paymentMethod: "COD" },
    { orderStatus: "Pending", paymentStatus: "Paid", paymentMethod: "Online" },
    { orderStatus: "Cancelled", paymentStatus: "Failed", paymentMethod: "Online" },
    { orderStatus: "Delivered", paymentStatus: "Failed", paymentMethod: "Online" },
    { orderStatus: "Pending", paymentStatus: "Refunded", paymentMethod: "Online" },
  ];

  for (const order of ineligibleOrders) {
    assert.equal(canRetryOnlinePayment(order), false, JSON.stringify(order));
  }
});
