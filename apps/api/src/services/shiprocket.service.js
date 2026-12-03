import Order from "../models/order.model.js";
import User from "../models/user.model.js";
import { getShiprocketConfig } from "../config/shiprocket.config.js";
import { createError } from "../utils/createError.js";
import { updateShipmentTracking } from "./order.service.js";
import { shiprocketClient } from "./shiprocket.client.js";

const normalizeCourier = (courier) => ({
  courierId: String(courier.courier_company_id ?? courier.courier_id ?? ""),
  courierName: String(courier.courier_name ?? "").slice(0, 120),
  rate: Number(courier.rate ?? courier.freight_charge ?? 0),
  estimatedDays: String(courier.etd ?? courier.estimated_delivery_days ?? ""),
  rating: Number(courier.rating ?? 0),
});

const getCouriers = (response) => {
  const couriers = response?.data?.available_courier_companies;
  return Array.isArray(couriers)
    ? couriers.map(normalizeCourier).filter((courier) => courier.courierId)
    : [];
};

const normalizePackage = ({ weight, length, breadth, height }) => {
  const values = { weight, length, breadth, height };
  for (const [name, value] of Object.entries(values)) {
    if (!Number.isFinite(Number(value)) || Number(value) <= 0) {
      throw createError(`Package ${name} must be greater than zero`, 400);
    }
  }
  return Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, Number(value)]),
  );
};

const getOrderForShipping = async (orderId) => {
  const order = await Order.findById(orderId);
  if (!order) throw createError("Order not found", 404);
  if (order.orderStatus !== "Ready to Ship") {
    throw createError("Order must be Ready to Ship before booking a courier", 409);
  }
  if (order.paymentMethod === "Online" && order.paymentStatus !== "Paid") {
    throw createError("Online orders must be paid before booking a courier", 409);
  }
  return order;
};

const getServiceability = async (order, packageInfo, courierId, client) => {
  const config = getShiprocketConfig();
  if (!config.pickupPostcode) {
    throw createError("SHIPROCKET_PICKUP_POSTCODE is required", 503);
  }

  const query = new URLSearchParams({
    pickup_postcode: config.pickupPostcode,
    delivery_postcode: order.shippingAddress.pincode,
    weight: String(packageInfo.weight),
    cod: order.paymentMethod === "COD" ? "1" : "0",
    declared_value: String(Math.max(0, Number(order.totalAmount || 0))),
  });
  const response = await client.get(`/courier/serviceability/?${query}`);
  const couriers = getCouriers(response);
  if (couriers.length === 0) {
    throw createError("No Shiprocket couriers are available for this address", 422);
  }

  const selectedCourier = courierId
    ? couriers.find((courier) => courier.courierId === String(courierId))
    : [...couriers].sort((a, b) => a.rate - b.rate)[0];
  if (!selectedCourier) {
    throw createError("Selected courier is not available for this address", 422);
  }
  return { couriers, selectedCourier };
};

export const checkShiprocketServiceability = async (
  orderId,
  packageInput,
  client = shiprocketClient,
) => {
  const order = await getOrderForShipping(orderId);
  const packageInfo = normalizePackage(packageInput);
  const { couriers } = await getServiceability(order, packageInfo, null, client);
  return { couriers };
};

const buildOrderPayload = (order, packageInfo, config, customerEmail) => {
  if (!config.pickupLocation) {
    throw createError("SHIPROCKET_PICKUP_LOCATION is required", 503);
  }
  const address = order.shippingAddress;
  const fullAddress = [
    address.addressLine1,
    address.addressLine2,
    address.landmark,
  ].filter(Boolean).join(", ").slice(0, 500);
  const items = (order.items || []).map((item) => ({
    name: String(item.productName).slice(0, 200),
    sku: String(item.sku || item.product).slice(0, 100),
    units: Number(item.quantity),
    selling_price: Number(item.sellingPrice),
    discount: 0,
    tax: 0,
  }));
  if (!items.length || items.some((item) => !item.sku || item.units < 1)) {
    throw createError("Order items are missing valid Shiprocket SKU or quantity data", 422);
  }

  return {
    order_id: String(order.orderNumber).slice(0, 50),
    order_date: new Date(order.createdAt || Date.now())
      .toISOString().slice(0, 16).replace("T", " "),
    pickup_location: config.pickupLocation,
    channel_id: "",
    comment: `ELENZO order ${order.orderNumber}`.slice(0, 200),
    billing_customer_name: String(address.fullName).slice(0, 100),
    billing_last_name: "",
    billing_address: fullAddress,
    billing_address_2: "",
    billing_city: String(address.city).slice(0, 100),
    billing_pincode: String(address.pincode),
    billing_state: String(address.state).slice(0, 100),
    billing_country: String(address.country).slice(0, 100),
    billing_email: String(customerEmail).slice(0, 100),
    billing_phone: String(address.phone).slice(0, 15),
    shipping_is_billing: true,
    shipping_customer_name: String(address.fullName).slice(0, 100),
    shipping_last_name: "",
    shipping_address: fullAddress,
    shipping_address_2: "",
    shipping_city: String(address.city).slice(0, 100),
    shipping_pincode: String(address.pincode),
    shipping_state: String(address.state).slice(0, 100),
    shipping_country: String(address.country).slice(0, 100),
    shipping_email: String(customerEmail).slice(0, 100),
    shipping_phone: String(address.phone).slice(0, 15),
    order_items: items,
    payment_method: order.paymentMethod === "COD" ? "COD" : "Prepaid",
    shipping_charges: Number(order.shippingFee || 0),
    giftwrap_charges: 0,
    transaction_charges: 0,
    total_discount: Number(order.discount || 0),
    sub_total: Math.max(0, Number(order.subtotal || 0)),
    length: packageInfo.length,
    breadth: packageInfo.breadth,
    height: packageInfo.height,
    weight: packageInfo.weight,
  };
};

const providerIdsFromCreateResponse = (response) => ({
  shiprocketOrderId: response?.order_id ?? response?.orderId ?? response?.data?.order_id,
  shipmentId: response?.shipment_id ?? response?.shipmentId ?? response?.data?.shipment_id,
});

const awbFromResponse = (response) => {
  const data = response?.response?.data ?? response?.data ?? response;
  return {
    awbCode: data?.awb_code ?? data?.awbCode,
    courierName: data?.courier_name ?? data?.courierName,
    trackingUrl: data?.tracking_url ?? data?.trackingUrl,
  };
};

const setBookingState = (orderId, bookingState) =>
  Order.updateOne({ _id: orderId }, { $set: { "shipment.bookingState": bookingState } });

export const createShiprocketShipment = async (
  orderId,
  input,
  adminId,
  client = shiprocketClient,
) => {
  const order = await getOrderForShipping(orderId);
  const packageInfo = normalizePackage(input);
  const { selectedCourier } = await getServiceability(
    order,
    packageInfo,
    input.courierId,
    client,
  );

  const claimedOrder = await Order.findOneAndUpdate(
    {
      _id: orderId,
      orderStatus: "Ready to Ship",
      "shipment.bookingState": { $nin: ["BOOKING", "BOOKED", "UNKNOWN"] },
      "shipment.awbCode": { $in: [null, ""] },
      "shipment.shiprocketOrderId": { $in: [null, ""] },
    },
    {
      $set: {
        "shipment.bookingState": "BOOKING",
        "shipment.provider": "SHIPROCKET",
      },
    },
    { new: true },
  );
  if (!claimedOrder) {
    throw createError("Shipment is already booked or another booking is in progress", 409);
  }

  let providerOrderCreated = false;
  try {
    const config = getShiprocketConfig();
    const customer = await User.findById(claimedOrder.user).select("email");
    if (!customer?.email) {
      await setBookingState(orderId, "FAILED");
      throw createError("Customer email is required to create a Shiprocket order", 422);
    }
    const createResponse = await client.post(
      "/orders/create/adhoc",
      buildOrderPayload(claimedOrder, packageInfo, config, customer.email),
    );
    providerOrderCreated = true;
    const providerIds = providerIdsFromCreateResponse(createResponse);
    if (!providerIds.shipmentId || !providerIds.shiprocketOrderId) {
      await setBookingState(orderId, "UNKNOWN");
      throw createError(
        "Shiprocket accepted the order but returned incomplete shipment identifiers; reconcile in the Shiprocket dashboard",
        502,
      );
    }

    await Order.updateOne(
      { _id: orderId, "shipment.bookingState": "BOOKING" },
      {
        $set: {
          "shipment.shiprocketOrderId": String(providerIds.shiprocketOrderId),
          "shipment.shipmentId": String(providerIds.shipmentId),
        },
      },
    );

    const awbResponse = await client.post("/courier/assign/awb", {
      shipment_id: providerIds.shipmentId,
      courier_id: selectedCourier.courierId,
    });
    const awb = awbFromResponse(awbResponse);
    if (!awb.awbCode) {
      await setBookingState(orderId, "UNKNOWN");
      throw createError(
        "Shiprocket created the shipment but did not assign an AWB; reconcile in the Shiprocket dashboard",
        502,
      );
    }

    await updateShipmentTracking(orderId, {
      provider: "SHIPROCKET",
      shiprocketOrderId: String(providerIds.shiprocketOrderId),
      shipmentId: String(providerIds.shipmentId),
      awbCode: String(awb.awbCode),
      courierName: awb.courierName || selectedCourier.courierName,
      ...(awb.trackingUrl ? { trackingUrl: awb.trackingUrl } : {}),
      status: "NEW",
      description: "Shipment booked through Shiprocket",
      source: "SHIPROCKET",
    }, adminId);
    await setBookingState(orderId, "BOOKED");
    return {
      shiprocketOrderId: String(providerIds.shiprocketOrderId),
      shipmentId: String(providerIds.shipmentId),
      awbCode: String(awb.awbCode),
      courierName: awb.courierName || selectedCourier.courierName,
    };
  } catch (error) {
    const uncertain = providerOrderCreated || error.statusCode >= 500 || error.statusCode === 429;
    await setBookingState(orderId, uncertain ? "UNKNOWN" : "FAILED");
    throw error;
  }
};

const mapTrackingStatus = (value) => {
  const status = String(value || "").toUpperCase().replaceAll("_", " ").trim();
  if (status.includes("DELIVERED")) return "DELIVERED";
  if (status.includes("OUT FOR DELIVERY")) return "OUT FOR DELIVERY";
  if (status.includes("TRANSIT")) return "IN TRANSIT";
  if (status.includes("PICKED")) return "PICKED UP";
  if (status.includes("PICKUP SCHEDULED") || status.includes("PICKUP GENERATED")) {
    return "PICKUP SCHEDULED";
  }
  if (status.includes("NEW") || status.includes("BOOKED")) return "NEW";
  return null;
};

export const synchronizeShiprocketTracking = async (
  orderId,
  adminId,
  client = shiprocketClient,
) => {
  const order = await Order.findById(orderId);
  if (!order) throw createError("Order not found", 404);
  const awb = order.shipment?.awbCode;
  if (!awb) throw createError("Shipment has no AWB to track", 409);

  const response = await client.get(`/courier/track/awb/${encodeURIComponent(awb)}`);
  const trackingData = response?.tracking_data ?? response?.data?.tracking_data;
  const track = trackingData?.shipment_track?.[0];
  const activity = trackingData?.shipment_track_activities?.[0];
  const status = mapTrackingStatus(track?.current_status || activity?.status);
  if (!status) {
    throw createError("Shiprocket tracking response did not contain a supported status", 502);
  }

  const statuses = [
    "NEW",
    "PICKUP SCHEDULED",
    "PICKED UP",
    "IN TRANSIT",
    "OUT FOR DELIVERY",
    "DELIVERED",
  ];
  const currentStatus = String(order.shipment?.currentStatus || "PENDING")
    .toUpperCase();
  if (statuses.indexOf(status) <= statuses.indexOf(currentStatus)) {
    return order;
  }

  const eventTime = activity?.date ? new Date(activity.date) : undefined;
  const tracking = await updateShipmentTracking(orderId, {
    status,
    source: "SHIPROCKET",
    description: String(activity?.activity || track?.current_status || "Shiprocket tracking update").slice(0, 500),
    location: String(activity?.location || "").slice(0, 150),
    ...(eventTime && !Number.isNaN(eventTime.valueOf()) ? { shippedAt: status === "PICKED UP" ? eventTime : undefined } : {}),
  }, adminId);

  return tracking;
};

