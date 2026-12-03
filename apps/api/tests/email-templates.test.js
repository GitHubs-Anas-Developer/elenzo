import assert from "node:assert/strict";
import test from "node:test";

import { BRAND_SUPPORT_EMAIL } from "../src/config/brand.js";
import orderConfirmationTemplate from "../src/templates/emails/order-confirmation.template.js";
import orderStatusTemplate from "../src/templates/emails/order-status.template.js";
import passwordResetTemplate from "../src/templates/emails/password-reset.template.js";
import emailVerificationTemplate from "../src/templates/emails/email-verification.template.js";
import transporter from "../src/config/mailer.js";
import { sendEmail } from "../src/services/email.service.js";

const sampleOrder = {
  orderNumber: "ELZ-TEST-001",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  items: [{ productName: "Test phone", sku: "PHONE-1", quantity: 1, sellingPrice: 1200, subtotal: 1200 }],
  shippingAddress: {
    fullName: "Test Customer",
    phone: "9999999999",
    addressLine1: "1 Test Street",
    addressLine2: "",
    city: "Test City",
    state: "Test State",
    pincode: "123456",
    country: "India",
  },
  subtotal: 1200,
  shippingFee: 0,
  discount: 0,
  totalAmount: 1200,
  paymentMethod: "Online",
  paymentStatus: "Paid",
  orderStatus: "Shipped",
  shipment: { courierName: "Test Courier", awbCode: "TEST-AWB-1" },
};

test("customer-facing email templates render order, shipping, password reset, and verification content", () => {
  const confirmation = orderConfirmationTemplate(sampleOrder);
  const shipping = orderStatusTemplate(sampleOrder);
  const passwordReset = passwordResetTemplate({
    name: "Test Customer",
    resetUrl: "https://example.invalid/reset/token",
  });
  const verification = emailVerificationTemplate({
    name: "Test Customer",
    verificationUrl: "https://example.invalid/verify/token",
  });

  assert.match(confirmation, /ELZ-TEST-001/);
  assert.match(shipping, /TEST-AWB-1/);
  assert.match(passwordReset.html, /Reset Password/);
  assert.match(passwordReset.text, /example\.invalid\/reset/);
  assert.match(verification.html, /Verify Email Address/);
  assert.match(verification.text, /example\.invalid\/verify/);
  assert.equal(BRAND_SUPPORT_EMAIL, "elenzo.support@gmail.com");
});

test("outbound email replies are directed to the customer support address", async () => {
  const originalSendMail = transporter.sendMail;
  let options;
  transporter.sendMail = async (message) => {
    options = message;
    return { messageId: "mock-email-message" };
  };

  try {
    await sendEmail({
      to: "approved-test-recipient@example.invalid",
      subject: "Template test",
      html: "<p>Mocked email</p>",
    });
    assert.equal(options.replyTo, "elenzo.support@gmail.com");
  } finally {
    transporter.sendMail = originalSendMail;
  }
});
