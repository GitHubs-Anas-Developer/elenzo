import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import Order from "../src/models/order.model.js";
import User from "../src/models/user.model.js";
import Notification from "../src/models/notification.model.js";
import transporter from "../src/config/mailer.js";
import { updateShipmentTrackingSchema } from "../src/validators/order.validator.js";
import {
  getUserOrderTracking,
  isOrderCancellable,
  updateOrderStatus,
  updateShipmentTracking,
} from "../src/services/order.service.js";

const makeOid = () => new mongoose.Types.ObjectId();

const clone = (value) => {
  if (value === null || value === undefined || typeof value !== "object") {
    return value;
  }
  if (value instanceof mongoose.Types.ObjectId) {
    return new mongoose.Types.ObjectId(value.toString());
  }
  if (value instanceof Date) return new Date(value.getTime());
  if (Array.isArray(value)) return value.map(clone);
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clone(item)]));
};

const toComparable = (value) =>
  value instanceof mongoose.Types.ObjectId ? value.toString() : String(value);

const makeQuery = (resolver) => {
  const query = {
    select: () => query,
    populate: () => query,
    lean: () => query,
    then(onFulfilled, onRejected) {
      return Promise.resolve().then(() => resolver()).then(onFulfilled, onRejected);
    },
  };
  return query;
};

const createHarness = () => {
  const orders = new Map();
  const notifications = [];
  const emails = [];
  const restore = [];

  const stub = (object, key, implementation) => {
    const original = object[key];
    object[key] = implementation;
    restore.push(() => {
      object[key] = original;
    });
  };

  const wrap = (order) => {
    const document = clone(order);
    Object.defineProperty(document, "save", {
      enumerable: false,
      value: async () => {
        document.updatedAt = new Date();
        orders.set(document._id.toString(), clone(document));
        return document;
      },
    });
    return document;
  };

  stub(Order, "findById", (id) =>
    makeQuery(() => {
      const order = orders.get(toComparable(id));
      return order ? wrap(order) : null;
    }),
  );
  stub(Order, "findOne", (filter) =>
    makeQuery(() => {
      for (const order of orders.values()) {
        if (
          (!filter._id || toComparable(order._id) === toComparable(filter._id)) &&
          (!filter.user || toComparable(order.user) === toComparable(filter.user))
        ) {
          return wrap(order);
        }
      }
      return null;
    }),
  );
  stub(User, "findById", (id) =>
    makeQuery(() => ({ _id: id, name: "Test Customer", email: "customer@example.com" })),
  );
  stub(Notification, "create", async (payload) => {
    const notification = { _id: makeOid(), ...payload };
    notifications.push(notification);
    return notification;
  });
  stub(transporter, "sendMail", async (email) => {
    emails.push(email);
    return { messageId: `mail-${emails.length}` };
  });

  return {
    notifications,
    emails,
    seedOrder(overrides = {}) {
      const id = overrides._id || makeOid();
      const userId = overrides.user || makeOid();
      const order = {
        _id: id,
        orderNumber: `EL-${Date.now()}`,
        user: userId,
        items: [
          {
            product: makeOid(),
            productName: "ELENZO Pro Earbuds",
            slug: "elenzo-pro-earbuds",
            thumbnail: { url: "https://cdn.example.test/earbuds.jpg", publicId: "p1" },
            variantId: makeOid(),
            sku: "ELZ-EAR-01",
            quantity: 1,
            mrp: 2999,
            sellingPrice: 1999,
            subtotal: 1999,
          },
        ],
        shippingAddress: {
          fullName: "Aarav Nair",
          phone: "9876543210",
          addressLine1: "42 MG Road",
          city: "Kochi",
          state: "Kerala",
          pincode: "682001",
          country: "India",
        },
        subtotal: 1999,
        shippingFee: 0,
        discount: 0,
        totalAmount: 1999,
        paymentMethod: "COD",
        paymentStatus: "Pending",
        orderStatus: "Pending",
        orderStatusHistory: [],
        shipment: {
          courierName: null,
          awbCode: null,
          trackingUrl: null,
          currentStatus: "PENDING",
          estimatedDeliveryDate: null,
          shippedAt: null,
          deliveredAt: null,
          lastLocation: null,
          trackingHistory: [],
        },
        deliveredAt: null,
        createdAt: new Date(),
        ...overrides,
      };
      orders.set(id.toString(), order);
      return order;
    },
    restore() {
      while (restore.length) restore.pop()();
    },
  };
};

test("Order model and validator accept manual shipping fields and reject invalid URLs", async () => {
  const document = new Order({
    orderNumber: "EL-MANUAL-1",
    user: makeOid(),
    items: [
      {
        product: makeOid(),
        productName: "Watch",
        slug: "watch",
        variantId: makeOid(),
        sku: "W-1",
        quantity: 1,
        mrp: 1000,
        sellingPrice: 800,
        subtotal: 800,
      },
    ],
    shippingAddress: {
      fullName: "Test Customer",
      phone: "9999999999",
      addressLine1: "Line 1",
      city: "Kochi",
      state: "Kerala",
      pincode: "682001",
      country: "India",
    },
    subtotal: 800,
    totalAmount: 800,
    paymentMethod: "COD",
    shipment: {
      provider: "SHIPROCKET",
      shiprocketOrderId: "SR-12345",
      shipmentId: "SH-67890",
      awbCode: "AWB-12345",
      courierName: "Delhivery",
      adminNotes: "Handle with care",
      trackingUrl: "https://courier.example.test/track/AWB-12345",
      estimatedDeliveryDate: new Date("2026-12-08T00:00:00.000Z"),
    },
  });

  document.shipment.trackingHistory.push({ status: "NEW" });

  assert.equal(await document.validate(), undefined);
  assert.equal(document.shipment.provider, "SHIPROCKET");
  assert.equal(document.shipment.shiprocketOrderId, "SR-12345");
  assert.equal(document.shipment.shipmentId, "SH-67890");
  assert.equal(document.shipment.adminNotes, "Handle with care");
  assert.equal(document.shipment.awbCode, "AWB-12345");
  assert.equal(document.shipment.currentStatus, "PENDING");
  assert.equal(document.shipment.trackingHistory[0].source, "ADMIN");

  const valid = updateShipmentTrackingSchema.safeParse({
    provider: "SHIPROCKET",
    shiprocketOrderId: "SR-12345",
    shipmentId: "SH-67890",
    awbCode: "AWB-12345",
    courierName: "Delhivery",
    adminNotes: "Handle with care",
    trackingUrl: "https://courier.example.test/track/AWB-12345",
    estimatedDeliveryDate: "2026-12-08T00:00:00.000Z",
    shippedAt: "2026-12-02T00:00:00.000Z",
    status: "NEW",
    location: "Kochi",
  });
  assert.equal(valid.success, true);

  assert.equal(
    updateShipmentTrackingSchema.safeParse({ awbCode: "fake awb" }).success,
    false,
  );
  assert.equal(
    updateShipmentTrackingSchema.safeParse({ shipmentId: "bad/id" }).success,
    false,
  );

  assert.equal(
    updateShipmentTrackingSchema.safeParse({ trackingUrl: "not a URL" }).success,
    false,
  );
  assert.equal(
    updateShipmentTrackingSchema.safeParse({ trackingUrl: "javascript:alert(1)" }).success,
    false,
  );
});

test("Admin manages a manual shipping workflow and customers see only their own updates", async () => {
  const harness = createHarness();
  const adminId = makeOid();

  try {
    const unpaidOnline = harness.seedOrder({
      paymentMethod: "Online",
      paymentStatus: "Pending",
      orderStatus: "Confirmed",
    });
    await assert.rejects(
      () => updateShipmentTracking(unpaidOnline._id, { status: "NEW" }, adminId),
      /unpaid Online/i,
    );

    const order = harness.seedOrder();
    await assert.rejects(
      () => updateShipmentTracking(order._id, { status: "NEW" }, adminId),
      /confirmed by admin/i,
    );
    await assert.rejects(
      () => getUserOrderTracking(order._id, order.user),
      /not available yet/i,
    );

    const legacyMock = harness.seedOrder({
      orderStatus: "Confirmed",
      shipment: {
        provider: "SHIPROCKET",
        mode: "MOCK",
        shiprocketOrderId: "MOCK-ORDER",
        shipmentId: "MOCK-SHIPMENT",
        awbCode: "MOCK1234",
        courierName: "Demo Courier",
        trackingUrl: "https://example.test/fake-tracking",
        currentStatus: "DELIVERED",
        deliveredAt: new Date(),
        trackingHistory: [
          { source: "SYSTEM", status: "DELIVERED", timestamp: new Date() },
        ],
      },
    });
    await assert.rejects(
      () => getUserOrderTracking(legacyMock._id, legacyMock.user),
      /not available yet/i,
    );
    const cleanedLegacy = await updateShipmentTracking(
      legacyMock._id,
      {
        shiprocketOrderId: "SR-MANUAL-1",
        shipmentId: "SH-MANUAL-1",
        awbCode: "AWB-MANUAL-1",
        courierName: "Delhivery",
        trackingUrl: "https://courier.example.test/track/AWB-MANUAL-1",
      },
      adminId,
    );
    assert.equal(cleanedLegacy.shipment.currentStatus, "PENDING");
    assert.equal(cleanedLegacy.shipment.deliveredAt, null);
    assert.equal(cleanedLegacy.shipment.trackingHistory.length, 0);
    const reenteredLegacy = await getUserOrderTracking(
      legacyMock._id,
      legacyMock.user,
    );
    assert.equal(reenteredLegacy.shipment.awbCode, "AWB-MANUAL-1");
    assert.equal(reenteredLegacy.shipment.currentStatus, "PENDING");

    await updateOrderStatus(order._id, "Confirmed", adminId);
    await updateOrderStatus(order._id, "Processing", adminId);
    await updateOrderStatus(order._id, "Packed", adminId);
    const ready = await updateOrderStatus(order._id, "Ready to Ship", adminId);
    assert.equal(ready.orderStatus, "Ready to Ship");
    assert.equal(isOrderCancellable(ready).cancellable, false);

    const shippingDate = new Date("2026-12-02T00:00:00.000Z");
    const eta = new Date("2026-12-08T00:00:00.000Z");
    const detailsSaved = await updateShipmentTracking(
      order._id,
      {
        shiprocketOrderId: "SR-12345",
        shipmentId: "SH-67890",
        courierName: "Delhivery Surface",
        awbCode: "DLV-9988",
        adminNotes: "Customer asked for evening delivery.",
        trackingUrl: "https://courier.example.test/track/DLV-9988",
        shippedAt: shippingDate,
        estimatedDeliveryDate: eta,
      },
      adminId,
    );
    assert.equal(detailsSaved.orderStatus, "Ready to Ship");
    assert.equal(detailsSaved.shipment.currentStatus, "PENDING");
    assert.equal(detailsSaved.shipment.trackingHistory.length, 0);

    const created = await updateShipmentTracking(
      order._id,
      {
        status: "NEW",
        description: "Shipping details reviewed",
        location: "Kochi",
      },
      adminId,
    );
    assert.equal(created.shipment.trackingHistory.length, 1);
    assert.equal(created.shipment.trackingHistory[0].status, "NEW");
    assert.equal(created.shipment.trackingHistory[0].source, "ADMIN");
    assert.equal(toComparable(created.shipment.trackingHistory[0].updatedBy), toComparable(adminId));
    assert.ok(created.shipment.trackingHistory[0].timestamp instanceof Date);

    const tracking = await getUserOrderTracking(order._id, order.user);
    assert.equal(tracking.shipment.awbCode, "DLV-9988");
    assert.equal(tracking.shipment.courierName, "Delhivery Surface");
    assert.equal(tracking.shipment.trackingUrl, "https://courier.example.test/track/DLV-9988");
    assert.equal(tracking.shipment.trackingHistory.length, 1);
    assert.equal(tracking.shipment.provider, "SHIPROCKET");
    assert.equal(tracking.shipment.shiprocketOrderId, undefined);
    assert.equal(tracking.shipment.shipmentId, undefined);
    assert.equal(tracking.shipment.adminNotes, undefined);
    assert.equal(tracking.shipment.trackingHistory[0].source, "ADMIN");

    await assert.rejects(
      () => getUserOrderTracking(order._id, makeOid()),
      /Order not found/i,
    );
    await assert.rejects(
      () => updateShipmentTracking(order._id, { status: "NEW" }, adminId),
      /advance beyond NEW/i,
    );

    const shipmentWithoutAwb = harness.seedOrder({ orderStatus: "Ready to Ship" });
    await assert.rejects(
      () => updateShipmentTracking(shipmentWithoutAwb._id, { status: "PICKED UP" }, adminId),
      /courier name and AWB/i,
    );

    const pickupScheduled = await updateShipmentTracking(
      order._id,
      { status: "PICKUP SCHEDULED", location: "Kochi" },
      adminId,
    );
    assert.equal(pickupScheduled.orderStatus, "Ready to Ship");

    const pickedUp = await updateShipmentTracking(
      order._id,
      { status: "PICKED UP", location: "Kochi Hub" },
      adminId,
    );
    assert.equal(pickedUp.orderStatus, "Shipped");
    assert.ok(pickedUp.shipment.shippedAt instanceof Date);

    const shipped = await updateShipmentTracking(
      order._id,
      { status: "IN TRANSIT", location: "Bengaluru Hub" },
      adminId,
    );
    assert.equal(shipped.orderStatus, "Shipped");
    assert.equal(shipped.shipment.currentStatus, "IN TRANSIT");
    assert.equal(shipped.shipment.shippedAt.toISOString(), shippingDate.toISOString());

    const outForDelivery = await updateShipmentTracking(
      order._id,
      { status: "OUT FOR DELIVERY", location: "Kochi" },
      adminId,
    );
    assert.equal(outForDelivery.orderStatus, "Shipped");

    const delivered = await updateShipmentTracking(
      order._id,
      { status: "DELIVERED", location: "Kochi" },
      adminId,
    );
    assert.equal(delivered.orderStatus, "Delivered");
    assert.ok(delivered.deliveredAt instanceof Date);
    assert.ok(delivered.shipment.deliveredAt instanceof Date);
    assert.equal(delivered.shipment.trackingHistory.at(-1).status, "DELIVERED");

    await assert.rejects(
      () => updateShipmentTracking(order._id, { status: "DELIVERED" }, adminId),
      /already delivered/i,
    );
    assert.ok(harness.notifications.length > 0);
    assert.ok(harness.emails.length > 0);
  } finally {
    harness.restore();
  }
});
