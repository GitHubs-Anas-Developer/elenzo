import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/user.model.js";
import { logSafeError } from "../utils/safe-log.js";

const createAdmin = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing in .env");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password || password.length < 12) {
      throw new Error(
        "Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters before seeding",
      );
    }

    const existingAdmin = await User.findOne({ email });

    if (existingAdmin) {
      if (existingAdmin.role !== "admin") {
        throw new Error("This email belongs to a customer account");
      }

      existingAdmin.password = password;
      existingAdmin.isActive = true;
      existingAdmin.isEmailVerified = true;

      await existingAdmin.save();

      console.log("Admin password reset successfully");
    } else {
      await User.create({
        name: process.env.ADMIN_NAME?.trim() || "ELENZO Admin",
        email,
        password,
        phone: process.env.ADMIN_PHONE?.trim() || undefined,
        role: "admin",
        isActive: true,
        isEmailVerified: true,
      });

      console.log("Admin created successfully");
    }

  } catch (error) {
    logSafeError("Admin seed failed", error);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

createAdmin();
