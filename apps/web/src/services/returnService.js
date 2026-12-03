import axiosInstance from "@/lib/axios";

const returnService = {
  getReturns: async (params = {}) => {
    const response = await axiosInstance.get("/returns/my", { params });
    return response.data;
  },
  getReturn: async (returnId) => {
    const response = await axiosInstance.get(`/returns/my/${returnId}`);
    return response.data;
  },
  uploadImages: async (returnId, files) => {
    const formData = new FormData();
    files.forEach((file) => formData.append("images", file));
    const response = await axiosInstance.post(
      `/returns/my/${returnId}/images`,
      formData,
    );
    return response.data;
  },
  updateShipment: async (returnId, details) => {
    const response = await axiosInstance.patch(
      `/returns/my/${returnId}/shipment`,
      details,
    );
    return response.data;
  },
};

export default returnService;
