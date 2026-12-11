import mongoose from "mongoose";

const whatsappSettingsSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: false },
    phoneNumber: { type: String, trim: true, default: "" },
  },
  { _id: false },
);

const storeSettingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: "store" },
    whatsapp: { type: whatsappSettingsSchema, default: () => ({}) },
  },
  { timestamps: true, versionKey: false },
);

const StoreSettings = mongoose.model("StoreSettings", storeSettingsSchema);

export default StoreSettings;
