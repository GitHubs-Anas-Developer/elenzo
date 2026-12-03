import mongoose from "mongoose";
import { logSafeError } from "../utils/safe-log.js";

export const connectDB = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required");
  }

  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected; the driver will retry the connection.");
  });
  mongoose.connection.on("reconnected", () => {
    console.info("MongoDB reconnected.");
  });

  try {
    const connection = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 15_000,
      connectTimeoutMS: 10_000,
      autoIndex: process.env.NODE_ENV !== "production",
      autoCreate: process.env.NODE_ENV !== "production",
    });

    console.log("MongoDB connected.");
    return connection;
  } catch (error) {
    logSafeError("MongoDB connection failed", error);
    throw error;
  }
};
