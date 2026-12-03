import {
  requestReturn,
  getAdminReturns,
  reviewReturnRequest,
  markReturnProductReceived,
  inspectReturnProduct,
  restoreReturnStock,
  processReturnRefund,
  getAdminReturnById,
  getCustomerReturns,
  getCustomerReturnById,
  addReturnImages,
  updateReturnShipment,
} from "../services/return.service.js";

export const createReturnRequest = async (req, res, next) => {
  try {
    const newReturn = await requestReturn(req.user._id, req.body);

    return res.status(201).json({
      success: true,
      message: "Return request submitted successfully",
      data: {
        return: newReturn,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminReturnsList = async (req, res, next) => {
  try {
    const result = await getAdminReturns(req.query);

    return res.status(200).json({
      success: true,
      message: "Return requests fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminReturnDetails = async (req, res, next) => {
  try {
    const returnRequest = await getAdminReturnById(req.params.id);
    return res.status(200).json({
      success: true,
      message: "Return details fetched successfully",
      data: { return: returnRequest },
    });
  } catch (error) {
    next(error);
  }
};

export const getCustomerReturnsList = async (req, res, next) => {
  try {
    const result = await getCustomerReturns(req.user._id, req.query);
    return res.status(200).json({
      success: true,
      message: "Your return requests fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getCustomerReturnDetails = async (req, res, next) => {
  try {
    const returnRequest = await getCustomerReturnById(req.user._id, req.params.id);
    return res.status(200).json({
      success: true,
      message: "Return details fetched successfully",
      data: { return: returnRequest },
    });
  } catch (error) {
    next(error);
  }
};

export const addCustomerReturnImages = async (req, res, next) => {
  try {
    const returnRequest = await addReturnImages(
      req.user._id,
      req.params.id,
      req.files || [],
    );
    return res.status(200).json({
      success: true,
      message: "Return images uploaded successfully",
      data: { return: returnRequest },
    });
  } catch (error) {
    next(error);
  }
};

export const updateCustomerReturnShipment = async (req, res, next) => {
  try {
    const returnRequest = await updateReturnShipment(
      req.user._id,
      req.params.id,
      req.body,
    );
    return res.status(200).json({
      success: true,
      message: "Return shipment details saved successfully",
      data: { return: returnRequest },
    });
  } catch (error) {
    next(error);
  }
};

export const reviewReturnRequestController = async (req, res, next) => {
  try {
    const updatedReturn = await reviewReturnRequest(
      req.params.id,
      req.user._id,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: `Return request ${updatedReturn.status.toLowerCase()} successfully`,
      data: {
        return: updatedReturn,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const markReturnProductReceivedController = async (req, res, next) => {
  try {
    const updatedReturn = await markReturnProductReceived(
      req.params.id,
      req.user._id,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: "Return product marked as received successfully",
      data: {
        return: updatedReturn,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const inspectReturnProductController = async (req, res, next) => {
  try {
    const updatedReturn = await inspectReturnProduct(
      req.params.id,
      req.user._id,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: `Return product inspection ${updatedReturn.status === "InspectionPassed" ? "passed" : "failed"} successfully`,
      data: {
        return: updatedReturn,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const restoreReturnStockController = async (req, res, next) => {
  try {
    const updatedReturn = await restoreReturnStock(req.params.id, req.user._id);

    return res.status(200).json({
      success: true,
      message: "Return product stock restored successfully",
      data: {
        return: updatedReturn,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const processReturnRefundController = async (req, res, next) => {
  try {
    const updatedReturn = await processReturnRefund(
      req.params.id,
      req.user._id,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: "Return refund processing initiated successfully",
      data: {
        return: updatedReturn,
      },
    });
  } catch (error) {
    next(error);
  }
};
