const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });

const statusMessages = {
  Confirmed: {
    title: "Your order is confirmed!",
    message: "We have confirmed your order and will prepare it soon.",
  },
  Processing: {
    title: "Your order is being processed!",
    message: "We are preparing your products for shipment.",
  },
  Packed: {
    title: "Your order has been packed!",
    message: "Your products are packed and being prepared for dispatch.",
  },
  "Ready to Ship": {
    title: "Your order is ready to ship!",
    message: "Your packed order is ready for dispatch.",
  },
  Shipped: {
    title: "Your order has been shipped!",
    message: "Your order is on its way to you.",
  },
  Delivered: {
    title: "Your order has been delivered!",
    message:
      "Your order has been successfully delivered. Thank you for shopping with ELENZO!",
  },
};

const orderStatusTemplate = (order) => {
  const status = statusMessages[order.orderStatus];
  const brandSiteUrl = (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, "");
  const brandLogoUrl = `${brandSiteUrl}/brand/elenzo-logo.png`;

  if (!status) {
    throw new Error("Unsupported order status email");
  }

  return `
    <div style="font-family:Arial,sans-serif;color:#101828;max-width:600px;margin:auto;padding:20px">
      <div style="margin-bottom:16px;">
        <img src="${brandLogoUrl}" alt="ELENZO" width="160" style="display:block;max-width:160px;width:100%;height:auto;border:0;" />
      </div>

      <h3>${escapeHtml(status.title)}</h3>

      <p>Hello ${escapeHtml(order.shippingAddress.fullName)},</p>

      <p>${escapeHtml(status.message)}</p>

      <div style="background:#f8fafc;padding:16px;border-radius:8px">
        <p><strong>Order Number:</strong> ${escapeHtml(order.orderNumber)}</p>
        <p><strong>Order Status:</strong> ${escapeHtml(order.orderStatus)}</p>
        <p><strong>Total Amount:</strong> ₹${Number(order.totalAmount).toFixed(2)}</p>
        ${
          order.shipment?.courierName
            ? `<p><strong>Courier:</strong> ${escapeHtml(order.shipment.courierName)}</p>`
            : ""
        }
        ${
          order.shipment?.awbCode
            ? `<p><strong>AWB Number:</strong> ${escapeHtml(order.shipment.awbCode)}</p>`
            : ""
        }
      </div>

      <p>Thank you for choosing ELENZO!</p>
    </div>
  `;
};

export default orderStatusTemplate;
