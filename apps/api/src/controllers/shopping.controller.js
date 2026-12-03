import {
  mergeGuestShopping as mergeGuestShoppingService,
  validateGuestShopping as validateGuestShoppingService,
} from "../services/shopping.service.js";

export const validateGuestShopping = async (req, res, next) => {
  try {
    const data = await validateGuestShoppingService(req.validatedData.body);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

export const mergeGuestShopping = async (req, res, next) => {
  try {
    const result = await mergeGuestShoppingService(
      req.user._id,
      req.validatedData.body,
    );
    return res.status(200).json({
      success: true,
      message: result.alreadySynced
        ? "Guest shopping data was already synchronized"
        : "Guest shopping data synchronized",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
