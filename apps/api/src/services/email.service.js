import transporter from "../config/mailer.js";
import passwordResetTemplate from "../templates/emails/password-reset.template.js";
import emailVerificationTemplate from "../templates/emails/email-verification.template.js";
import { logSafeError } from "../utils/safe-log.js";
import { BRAND_SUPPORT_EMAIL } from "../config/brand.js";

export const sendEmail = async ({ to, subject, html, text }) => {
  if (!to || !subject || !html) {
    throw new Error("Missing required email fields");
  }

  try {
    const info = await transporter.sendMail({
      from: {
        name: process.env.EMAIL_FROM_NAME,
        address: process.env.EMAIL_FROM_ADDRESS,
      },
      replyTo: BRAND_SUPPORT_EMAIL,
      to,
      subject,
      html,
      text: text || "",
    });

    console.log("Email delivered", { messageId: info.messageId });

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error) {
    logSafeError("Email delivery failed", error);

    throw error;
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


export default {sendEmail}
