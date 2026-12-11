import StoreSettings from "../models/store-settings.model.js";

const SETTINGS_ID = "store";

const toWhatsappSettings = (settings) => ({
  enabled: settings?.whatsapp?.enabled === true,
  phoneNumber: settings?.whatsapp?.phoneNumber || "",
});

export const getAdminWhatsappSettings = async () => {
  const settings = await StoreSettings.findById(SETTINGS_ID).lean();
  return toWhatsappSettings(settings);
};

export const getPublicWhatsappSettings = async () => {
  const settings = toWhatsappSettings(
    await StoreSettings.findById(SETTINGS_ID).lean(),
  );
  const enabled = settings.enabled && Boolean(settings.phoneNumber);

  return {
    enabled,
    phoneNumber: enabled ? settings.phoneNumber : "",
  };
};

export const updateAdminWhatsappSettings = async (settings) => {
  const saved = await StoreSettings.findOneAndUpdate(
    { _id: SETTINGS_ID },
    {
      $set: {
        whatsapp: {
          enabled: settings.enabled,
          phoneNumber: settings.phoneNumber,
        },
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );

  return toWhatsappSettings(saved);
};
