import axiosInstance from "@/lib/axios";

const shoppingService = {
  validateGuestShopping: async ({ cart = [], wishlist = [] } = {}) => {
    const response = await axiosInstance.post("/shopping/validate-guest", {
      cart,
      wishlist,
    });
    return response.data?.data || {};
  },

  syncGuestShopping: async (shoppingData) => {
    const response = await axiosInstance.post(
      "/shopping/sync-guest",
      shoppingData,
    );
    return response.data;
  },
};

export default shoppingService;
