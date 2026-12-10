import nodemailer from "nodemailer";
import { logSafeError } from "../utils/safe-log.js";

const requiredEnv = [
  "EMAIL_HOST",
  "EMAIL_PORT",
  "EMAIL_USER",
  "EMAIL_PASS",
  "EMAIL_FROM_NAME",
  "EMAIL_FROM_ADDRESS",
];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`Missing email configuration: ${key}`);
  }
}

const port = Number(process.env.EMAIL_PORT);
const secure =
  port === 465
    ? true
    : port === 587
      ? false
      : process.env.EMAIL_SECURE === "true";

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port,
  secure,
  requireTLS: port === 587,

  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },

  pool: true,
  maxConnections: 5,
  maxMessages: 100,

  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 20000,
});

export const verifyMailer = async () => {
  try {
    await transporter.verify();
    console.log("Email SMTP connection established.");
    return true;
  } catch (error) {
    logSafeError("Email SMTP connection failed", error);
    throw error;
  }
};

export default transporter;
