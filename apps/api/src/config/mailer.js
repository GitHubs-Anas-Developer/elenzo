import { Resend } from "resend";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const extractEmailAddress = (rawValue = "") => {
  const trimmed = String(rawValue || "").trim();
  if (!trimmed) return "";

  const angleMatch = trimmed.match(/<([^>]+)>/);
  if (angleMatch?.[1]) {
    return angleMatch[1].trim();
  }

  const parts = trimmed.split(/\s+/);
  const emailCandidate = parts.find((part) => EMAIL_PATTERN.test(part));
  return emailCandidate || trimmed;
};

export const getSenderAddress = () => {
  const fromName = String(process.env.EMAIL_FROM_NAME || "ELENZO").trim();
  const rawAddress = process.env.EMAIL_FROM_ADDRESS || "anasfsdeveloper@gmail.com";
  const fromAddress = extractEmailAddress(rawAddress);

  if (!EMAIL_PATTERN.test(fromAddress)) {
    const err = new Error("Invalid EMAIL_FROM_ADDRESS configuration");
    err.statusCode = 503;
    err.code = "SERVICE_CONFIG_ERROR";
    throw err;
  }

  return `${fromName} <${fromAddress}>`;
};

export const getResendClient = () => {
  const apiKey = String(process.env.RESEND_API_KEY || "").trim();
  if (!apiKey) {
    const err = new Error(
      "RESEND_API_KEY is not configured on the server.",
    );
    err.statusCode = 503;
    err.code = "SERVICE_CONFIG_ERROR";
    throw err;
  }

  return new Resend(apiKey);
};

export const verifyMailer = async () => {
  getResendClient();
  const sender = getSenderAddress();
  console.log("Resend email configuration verified.", { sender });
  return true;
};

export default {
  getResendClient,
  getSenderAddress,
  verifyMailer,
};
