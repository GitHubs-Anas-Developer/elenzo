const normalizeAttributes = (attributes) => {
  if (attributes instanceof Map) return Array.from(attributes.entries());
  if (Array.isArray(attributes)) {
    return attributes
      .map((attribute) => {
        if (Array.isArray(attribute)) return attribute;
        if (attribute && typeof attribute === "object") {
          return [attribute.key || attribute.name, attribute.value];
        }
        return [];
      })
      .filter(([key, value]) => key && value != null && String(value).trim());
  }
  if (attributes && typeof attributes === "object") {
    return Object.entries(attributes).filter(
      ([key, value]) => key && value != null && String(value).trim(),
    );
  }
  return [];
};

export const normalizeWhatsAppPhoneNumber = (value) =>
  String(value || "").replace(/\D/g, "");

export const isValidWhatsAppPhoneNumber = (value) =>
  /^\d{8,15}$/.test(normalizeWhatsAppPhoneNumber(value));

export const getWhatsAppVariantLabel = (variant) => {
  if (!variant) return "";
  const attributes = normalizeAttributes(variant.attributes);
  if (attributes.length) {
    return attributes
      .map(([key, value]) => `${String(key).trim()}: ${String(value).trim()}`)
      .join(", ");
  }
  return variant.sku ? `SKU ${variant.sku}` : "Selected option";
};

const formatPrice = (price) => {
  const amount = Number(price);
  if (!Number.isFinite(amount)) return "Price unavailable";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
};

export const buildWhatsAppProductMessage = ({
  productName,
  price,
  variant,
  productUrl,
}) => {
  const lines = [
    "Hello, I would like to enquire about this product.",
    `Product: ${productName || "Product"}`,
    `Price: ${formatPrice(price)}`,
  ];
  const variantLabel = getWhatsAppVariantLabel(variant);

  if (variantLabel) lines.push(`Selected variant: ${variantLabel}`);
  if (variant?.sku) lines.push(`SKU: ${variant.sku}`);
  if (productUrl) lines.push(`Product URL: ${productUrl}`);

  return lines.join("\n");
};

export const createWhatsAppEnquiryUrl = (phoneNumber, message) => {
  const number = normalizeWhatsAppPhoneNumber(phoneNumber);
  if (!isValidWhatsAppPhoneNumber(number)) return "";
  return `https://wa.me/${number}?text=${encodeURIComponent(message || "")}`;
};
