import axiosInstance from "@/lib/axios";

const readSettings = (response) => response?.data?.data || response?.data || {};

const storeSettingsService = {
  getPublicWhatsappSettings: async () => {
    const response = await axiosInstance.get("/settings/whatsapp");
    return readSettings(response);
  },

  getAdminWhatsappSettings: async () => {
    const response = await axiosInstance.get("/admin/settings/whatsapp");
    return readSettings(response);
  },

  updateAdminWhatsappSettings: async (settings) => {
    const response = await axiosInstance.patch(
      "/admin/settings/whatsapp",
      settings,
    );
    return readSettings(response);
  },
};

export default storeSettingsService;
