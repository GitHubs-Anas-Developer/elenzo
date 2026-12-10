export const getProductPaymentAvailability = (product) => ({
  // Existing products without this field keep the historic both-enabled behavior.
  cod: product?.paymentMethods?.cod !== false,
  online: product?.paymentMethods?.online !== false,
});

export const getCommonPaymentAvailability = (items = []) => {
  if (!items.length) return { cod: false, online: false };

  return items.reduce(
    (availability, item) => {
      const methods = getProductPaymentAvailability(item?.product);
      return {
        cod: availability.cod && methods.cod,
        online: availability.online && methods.online,
      };
    },
    { cod: true, online: true },
  );
};
