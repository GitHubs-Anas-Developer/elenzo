
import {
  createOrder,
  getUserOrders,
  getOrderById,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
  updatePaymentStatus,
  getAdminOrderById,
  getUserOrderTracking,
  updateShipmentTracking,
} from "../services/order.service.js";
import { logSafeError } from "../utils/safe-log.js";
import {
  checkShiprocketServiceability,
  createShiprocketShipment,
  synchronizeShiprocketTracking,
} from "../services/shiprocket.service.js";

export const placeOrder = async (req, res, next) => {
  try {
    const order = await createOrder(req.user._id, req.validatedData.body);

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

export const fetchUserOrders = async (req, res, next) => {
  try {
    const result = await getUserOrders(
      req.user._id,
      req.validatedData.query,
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const fetchOrderById = async (req, res, next) => {
  try {
    const order = await getOrderById(
      req.validatedData.params.orderId,
      req.user._id,
    );

    return res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelUserOrder = async (req, res, next) => {
  try {
    const { reason, comment } = req.validatedData.body;

    const order = await cancelOrder(
      req.validatedData.params.orderId,
      req.user._id,
      { reason, comment },
      { isAdmin: false, actorId: req.user._id },
    );

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelAdminOrder = async (req, res, next) => {
  try {
    const { reason, comment } = req.validatedData.body;

    const order = await cancelOrder(
      req.validatedData.params.orderId,
      req.user._id,
      { reason, comment },
      { isAdmin: true, actorId: req.user._id },
    );

    return res.status(200).json({
      success: true,
      message: "Order cancelled by admin successfully",
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};

export const fetchAllOrders = async (req, res, next) => {
  try {
    const result = await getAllOrders(req.validatedData.query);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const changeOrderStatus = async (req, res, next) => {
  try {

    const order = await updateOrderStatus(
      req.validatedData.params.orderId,
      req.validatedData.body.orderStatus,
      req.user._id,
    );

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      data: order,
    });
  } catch (error) {
    logSafeError("Order status update failed", error);
    next(error);
  }
};

export const changePaymentStatus = async (req, res, next) => {
  try {
    const order = await updatePaymentStatus(
      req.validatedData.params.orderId,
      req.validatedData.body.paymentStatus,
      req.user._id,
    );

    return res.status(200).json({
      success: true,
      message: "Payment status updated successfully",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

export const fetchAdminOrderById = async (req, res, next) => {
  try {
    const { orderId } = req.validatedData.params;

    const order = await getAdminOrderById(orderId);

    return res.status(200).json({
      success: true,
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};

export const fetchUserOrderTracking = async (req, res, next) => {
  try {

    const tracking = await getUserOrderTracking(
      req.validatedData.params.orderId,
      req.user._id,
    );

    return res.status(200).json({
      success: true,
      message: "Order tracking fetched successfully",
      data: tracking,
    });
  } catch (error) {
    logSafeError("Order tracking lookup failed", error);
    next(error);
  }
};

export const changeShipmentTracking = async (req, res, next) => {
  try {
    const { orderId } = req.validatedData.params;
    const trackingData = req.validatedData.body;

    const order = await updateShipmentTracking(
      orderId,
      trackingData,
      req.user._id,
    );

    return res.status(200).json({
      success: true,
      message: "Shipment tracking updated successfully",
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};

export const checkShippingServiceability = async (req, res, next) => {
  try {
    const { orderId } = req.validatedData.params;
    const result = await checkShiprocketServiceability(
      orderId,
      req.validatedData.body,
    );
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const bookShiprocketShipment = async (req, res, next) => {
  try {
    const { orderId } = req.validatedData.params;
    const result = await createShiprocketShipment(
      orderId,
      req.validatedData.body,
      req.user._id,
    );
    return res.status(201).json({
      success: true,
      message: "Shiprocket shipment booked successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const syncShiprocketTracking = async (req, res, next) => {
  try {
    const { orderId } = req.validatedData.params;
    const result = await synchronizeShiprocketTracking(orderId, req.user._id);
    return res.status(200).json({
      success: true,
      message: "Shipment tracking synchronized successfully",
      data: { order: result },
    });
  } catch (error) {
    next(error);
  }
};
