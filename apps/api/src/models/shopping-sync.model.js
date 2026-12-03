import mongoose from "mongoose";

const shoppingSyncSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    syncId: {
      type: String,
      required: true,
      maxlength: 64,
    },
  },
  { timestamps: true },
);

shoppingSyncSchema.index({ user: 1, syncId: 1 }, { unique: true });
shoppingSyncSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 365 * 24 * 60 * 60 },
);

const ShoppingSync = mongoose.model("ShoppingSync", shoppingSyncSchema);

export default ShoppingSync;
