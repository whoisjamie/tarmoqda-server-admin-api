import { model, Schema, Types } from "mongoose";

// ============================================
// 9. ANALYTICS SNAPSHOT (aggregated metrics)
// ============================================

// may need some changes for our use

const analyticsSnapshot = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },
  period: {
    type: String,
    enum: ["daily", "weekly", "monthly"],
    required: true,
  },
  date: Number, // start of period

  jobs: {
    active: Number,
    new: Number,
    closed: Number,
    totalViews: Number,
  },

  applications: {
    total: Number,
    new: Number,
    screened: Number,
    interviewed: Number,
    offered: Number,
    hired: Number,
    rejected: Number,
  },

  timeToHire: {
    avgDays: Number,
    medianDays: Number,
  },

  // Which stages take longest (bottlenecks)
  stageMetrics: [
    {
      stage: Number,
      avgDays: Number,
      count: Number, // how many applicants in this stage
    },
  ],

  createdAt: { type: Number, default: () => Date.now() },
});

analyticsSnapshot.index({ BID: 1, period: 1, date: -1 });

export const AnalyticsSnapshot = model("AnalyticsSnapshot", analyticsSnapshot);
