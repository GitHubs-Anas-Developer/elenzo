const paymentMethodKeys = Object.freeze({
  COD: "cod",
  Online: "online",
});

export const getProductPaymentMethods = (product) => ({
  // Products created before paymentMethods existed support both methods.
  cod: product?.paymentMethods?.cod !== false,
  online: product?.paymentMethods?.online !== false,
});

export const getPaymentMethodKey = (paymentMethod) =>
  paymentMethodKeys[paymentMethod] || null;

export const productSupportsPaymentMethod = (product, paymentMethod) => {
  const key = getPaymentMethodKey(paymentMethod);
  return Boolean(key && getProductPaymentMethods(product)[key]);
};

export const getCommonPaymentMethods = (products = []) => ({
  cod:
    products.length > 0 &&
    products.every((product) => productSupportsPaymentMethod(product, "COD")),
  online:
    products.length > 0 &&
    products.every((product) => productSupportsPaymentMethod(product, "Online")),
});
