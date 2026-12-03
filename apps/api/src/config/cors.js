import cors from "cors";

const normalizeOrigin = (value) => {
  const url = new URL(value);

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("CLIENT_URL entries must use HTTP or HTTPS");
  }

  return url.origin;
};

export const createCorsMiddleware = (
  clientUrls = process.env.CLIENT_URL || "",
) => {
  const allowedOrigins = new Set(
    clientUrls
      .split(",")
      .map((url) => url.trim())
      .filter(Boolean)
      .map(normalizeOrigin),
  );

  return cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  });
};
