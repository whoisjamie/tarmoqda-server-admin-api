// ============================================
// 3. BULK ACTIONS / BATCH OPERATIONS
// ============================================

import { model, Schema, Types } from "mongoose";

// Track bulk operations on applicants (mass reject, mass move stage, etc)
const bulkAction = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },
  staffId: { type: Types.ObjectId, ref: "Staff", required: true },

  action: {
    type: String,
    enum: ["stage_change", "reject", "tag", "archive", "send_notification"],
    required: true,
  },

  // Which applicants affected
  targetApplicants: [{ type: Types.ObjectId, ref: "Applicant" }],
  targetCount: Number,

  // Action details
  details: Schema.Types.Mixed, // { newStage: 2 } or { tags: ["reviewed"] }

  // Execution
  status: {
    type: String,
    enum: ["queued", "processing", "completed", "failed"],
    default: "queued",
  },
  processedCount: { type: Number, default: 0 },
  failedCount: { type: Number, default: 0 },
  errors: [String],

  createdAt: { type: Number, default: () => Date.now() },
  completedAt: Number,
});

bulkAction.index({ BID: 1, createdAt: -1 });
bulkAction.index({ status: 1 }); // processing queue

export const BulkAction = model("BulkAction", bulkAction);
