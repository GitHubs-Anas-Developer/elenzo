import axiosInstance from "@/lib/axios";

const adminReturnService = {
  getReturns: async (params = {}) => {
    const response = await axiosInstance.get("/returns/admin", { params });
    return response.data;
  },

  getReturn: async (returnId) => {
    const response = await axiosInstance.get(`/returns/admin/${returnId}`);
    return response.data;
  },

  reviewReturn: async (
    returnId,
    { decision, status, adminNote = "", returnInstructions = "" },
  ) => {
    const response = await axiosInstance.patch(
      `/returns/admin/${returnId}/review`,
      { status: status || decision, adminNote, returnInstructions },
    );
    return response.data;
  },

  markReceived: async (returnId, parcelNote = "") => {
    const response = await axiosInstance.patch(`/returns/admin/${returnId}/received`, {
      parcelNote,
    });
    return response.data;
  },

  inspectReturn: async (
    returnId,
    { inspectionStatus, status, adminNote = "", restockEligible = false },
  ) => {
    const response = await axiosInstance.patch(
      `/returns/admin/${returnId}/inspect`,
      {
        status: status || (inspectionStatus === "Passed" ? "InspectionPassed" : inspectionStatus === "Failed" ? "InspectionFailed" : inspectionStatus),
        adminNote,
        restockEligible,
      },
    );
    return response.data;
  },

  restoreStock: async (returnId) => {
    const response = await axiosInstance.patch(
      `/returns/admin/${returnId}/restore-stock`,
    );
    return response.data;
  },

  processReturnRefund: async (returnId, payload = {}) => {
    const response = await axiosInstance.post(
      `/returns/admin/${returnId}/refund`,
      payload,
    );
    return response.data;
  },

  syncRefund: async (returnId) => {
    const response = await axiosInstance.post("/payments/admin/return-refund/sync", {
      returnId,
    });
    return response.data;
  },
};

export default adminReturnService;

