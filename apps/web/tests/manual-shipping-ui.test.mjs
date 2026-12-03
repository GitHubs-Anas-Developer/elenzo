import test from "node:test";
import assert from "node:assert/strict";

import {
  getNextShipmentStatuses,
  getValidAwb,
  hasShipmentSummary,
  hasTrackingInfo,
  resolveShipmentTrackingUrl,
} from "../src/components/orders/shipmentTrackingUtils.js";
import { resolveOrderTimeline } from "../src/components/orders/orderTimelineUtils.js";
import orderService from "../src/services/orderService.js";
import { store } from "../src/store/store.js";
import {
  clearTracking,
  selectOrderTracking,
  selectTrackingError,
  selectTrackingLoading,
  selectTrackingSuccess,
} from "../src/store/slices/trackingSlice.js";
import { fetchOrderTracking } from "../src/store/thunks/trackingThunks.js";

test("manual shipment helpers validate links and expose entered shipping details", () => {
  assert.equal(getValidAwb("  AWB12345  "), "AWB12345");
  assert.equal(getValidAwb("AWB-12345"), "AWB-12345");
  assert.equal(getValidAwb("not a valid awb"), "");
  assert.equal(getValidAwb("N/A"), "");
  assert.equal(getValidAwb("-"), "");

  assert.equal(
    resolveShipmentTrackingUrl({
      trackingUrl: "https://courier.example.test/track/AWB9988",
    }),
    "https://courier.example.test/track/AWB9988",
  );
  assert.equal(
    resolveShipmentTrackingUrl({ trackingUrl: "javascript:alert(1)" }),
    "",
  );
  assert.equal(resolveShipmentTrackingUrl({ awbCode: "AWB9988" }), "");

  assert.equal(hasTrackingInfo({ awbCode: "AWB9988" }), true);
  assert.equal(hasTrackingInfo({ courierName: "Delhivery" }), true);
  assert.equal(hasTrackingInfo({ currentStatus: "PENDING" }), false);
  assert.equal(
    hasTrackingInfo({
      provider: "SHIPROCKET",
      shiprocketOrderId: "SR-12345",
      shipmentId: "SH-67890",
    }),
    false,
  );
  assert.equal(
    hasShipmentSummary({ courierName: "Delhivery", currentStatus: "PENDING" }),
    true,
  );
  assert.equal(hasShipmentSummary({ currentStatus: "PENDING" }), false);

  assert.deepEqual(
    getNextShipmentStatuses("PENDING").map((status) => status.value),
    [
      "NEW",
      "PICKUP SCHEDULED",
      "PICKED UP",
      "IN TRANSIT",
      "OUT FOR DELIVERY",
      "DELIVERED",
    ],
  );
  assert.deepEqual(
    getNextShipmentStatuses("PICKUP SCHEDULED").map((status) => status.value),
    ["PICKED UP", "IN TRANSIT", "OUT FOR DELIVERY", "DELIVERED"],
  );
  assert.deepEqual(getNextShipmentStatuses("DELIVERED"), []);
});

test("customer order timeline shows manual status evidence in order", () => {
  const timeline = resolveOrderTimeline({
    orderStatus: "Shipped",
    orderStatusHistory: [
      { status: "Pending", timestamp: "2026-12-01T10:00:00Z" },
      { status: "Confirmed", timestamp: "2026-12-01T11:00:00Z" },
      { status: "Processing", timestamp: "2026-12-01T12:00:00Z" },
      { status: "Packed", timestamp: "2026-12-01T13:00:00Z" },
      { status: "Ready to Ship", timestamp: "2026-12-01T14:00:00Z" },
      { status: "Shipped", timestamp: "2026-12-01T15:00:00Z" },
    ],
    createdAt: "2026-12-01T10:00:00Z",
    shipment: {
      awbCode: "AWB9988",
      courierName: "Delhivery",
      currentStatus: "OUT FOR DELIVERY",
      trackingHistory: [
        { status: "NEW", timestamp: "2026-12-01T15:30:00Z" },
        { status: "PICKUP SCHEDULED", timestamp: "2026-12-01T16:00:00Z" },
        { status: "IN TRANSIT", timestamp: "2026-12-01T18:00:00Z", location: "Hub" },
        { status: "OUT FOR DELIVERY", timestamp: "2026-12-02T08:00:00Z", location: "Kochi" },
      ],
    },
  });

  assert.equal(timeline.activeStageIndex, 8);
  assert.equal(timeline.stages[8].isCurrent, true);
  assert.equal(timeline.stages[8].location, "Kochi");
  assert.equal(timeline.stages[9].completed, false);
});

test("tracking thunk stores manually entered customer tracking data", async () => {
  const originalGetOrderTracking = orderService.getOrderTracking;
  store.dispatch(clearTracking());

  try {
    orderService.getOrderTracking = async () => ({
      success: true,
      data: {
        orderNumber: "EL-UI-TRACK-1",
        orderStatus: "Shipped",
        shipment: {
          awbCode: "AWB9988",
          courierName: "Delhivery",
          trackingUrl: "https://courier.example.test/track/AWB9988",
          currentStatus: "IN TRANSIT",
          estimatedDeliveryDate: "2026-12-08T00:00:00.000Z",
          shippedAt: "2026-12-02T00:00:00.000Z",
          trackingHistory: [],
        },
      },
    });

    await store.dispatch(fetchOrderTracking("ord_track_1"));
    const state = store.getState();
    assert.equal(selectTrackingLoading(state), false);
    assert.equal(selectTrackingSuccess(state), true);
    assert.equal(selectTrackingError(state), null);
    assert.equal(selectOrderTracking(state)?.shipment?.awbCode, "AWB9988");
    assert.equal(
      resolveShipmentTrackingUrl(selectOrderTracking(state)?.shipment),
      "https://courier.example.test/track/AWB9988",
    );

    store.dispatch(clearTracking());
    assert.equal(selectOrderTracking(store.getState()), null);
  } finally {
    orderService.getOrderTracking = originalGetOrderTracking;
    store.dispatch(clearTracking());
  }
});
