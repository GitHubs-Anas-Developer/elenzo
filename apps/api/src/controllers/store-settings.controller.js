import {
  getAdminWhatsappSettings as getAdminWhatsappSettingsService,
  getPublicWhatsappSettings as getPublicWhatsappSettingsService,
  updateAdminWhatsappSettings as updateAdminWhatsappSettingsService,
} from "../services/store-settings.service.js";

export const getPublicWhatsappSettings = async (req, res, next) => {
  try {
    const settings = await getPublicWhatsappSettingsService();
    return res.status(200).json({ success: true, data: settings });
  } catch (error) {
    return next(error);
  }
};

export const getAdminWhatsappSettings = async (req, res, next) => {
  try {
    const settings = await getAdminWhatsappSettingsService();
    return res.status(200).json({ success: true, data: settings });
  } catch (error) {
    return next(error);
  }
};

export const updateAdminWhatsappSettings = async (req, res, next) => {
  try {
    const settings = await updateAdminWhatsappSettingsService(
      req.validatedData.body,
    );
    return res.status(200).json({
      success: true,
      message: "WhatsApp enquiry settings saved.",
      data: settings,
    });
  } catch (error) {
    return next(error);
  }
};
