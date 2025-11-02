// ============================================
// 14. GDPR COMPLIANCE (simplified)

import { model, Schema, Types } from "mongoose";

// ============================================
const deletionRequest = new Schema({
  userId: { type: Types.ObjectId, required: true },
  userType: { type: String, enum: ["Client", "Staff"], required: true },

  reason: String,

  status: {
    type: String,
    enum: ["pending", "processing", "completed", "rejected"],
    default: "pending",
  },

  processedBy: { type: Types.ObjectId, ref: "Admin" },
  processedAt: Number,

  createdAt: { type: Number, default: () => Date.now() },
});

deletionRequest.index({ userId: 1, status: 1 });
deletionRequest.index({ status: 1, createdAt: 1 });

export const DeletionRequest = model("DeletionRequest", deletionRequest);
