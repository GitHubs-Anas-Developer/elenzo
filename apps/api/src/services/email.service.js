import { getResendClient, getSenderAddress } from "../config/mailer.js";
import passwordResetTemplate from "../templates/emails/password-reset.template.js";
import passwordResetConfirmationTemplate from "../templates/emails/password-reset-confirmation.template.js";
import emailVerificationTemplate from "../templates/emails/email-verification.template.js";
import { logSafeError } from "../utils/safe-log.js";
import { BRAND_SUPPORT_EMAIL } from "../config/brand.js";

export const sendEmail = async ({ to, subject, html, text }) => {
  if (!to || !subject || !html) {
    throw new Error("Missing required email fields");
  }

  try {
    const resend = getResendClient();
    const from = getSenderAddress();

    const { data, error } = await resend.emails.send({
      from,
      to: Array.isArray(to) ? to : [to],
      replyTo: BRAND_SUPPORT_EMAIL,
      subject,
      html,
      text: text || "",
    });

    if (error) {
      console.error("Resend API error:", {
        name: error.name || "ResendError",
        statusCode: error.statusCode || null,
        message: error.message || "Resend API rejected email request",
      });

      const deliveryError = new Error(
        "Email service is temporarily unavailable. Please try again in a few minutes.",
      );
      deliveryError.statusCode = error.statusCode === 429 ? 429 : 503;
      deliveryError.code = "EMAIL_DELIVERY_FAILED";
      throw deliveryError;
    }

    console.log("Email delivered via Resend", { messageId: data?.id || null });

    return {
      success: true,
      messageId: data?.id || null,
    };
  } catch (error) {
    if (error?.code === "SERVICE_CONFIG_ERROR" || error?.code === "EMAIL_DELIVERY_FAILED") {
      throw error;
    }

    logSafeError("Email delivery failed", error);

    const deliveryError = new Error(
      "Email service is temporarily unavailable. Please try again in a few minutes.",
    );
    deliveryError.statusCode = 503;
    deliveryError.code = "EMAIL_DELIVERY_FAILED";
    throw deliveryError;
  }
};

export const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  const template = passwordResetTemplate({
    name,
    resetUrl,
  });

  return sendEmail({
    to,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
};

export const sendPasswordResetConfirmationEmail = async ({ to, name }) => {
  const template = passwordResetConfirmationTemplate({
    name,
  });

  return sendEmail({
    to,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
};

export const sendEmailVerificationEmail = async ({
  to,
  name,
  verificationUrl,
}) => {
  const template = emailVerificationTemplate({
    name,
    verificationUrl,
  });

  return sendEmail({
    to,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
};

export default { sendEmail };
