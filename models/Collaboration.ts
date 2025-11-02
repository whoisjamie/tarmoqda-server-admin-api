// ============================================
// 4. TEAM COLLABORATION (internal notes on candidates)
// ============================================

import { model, Schema, Types } from "mongoose";

// Staff members can @mention each other in notes about candidates
const collaboration = new Schema({
  targetType: {
    type: String,
    enum: ["applicant", "job", "talent_pool"],
    required: true,
  },
  targetId: { type: Types.ObjectId, required: true },
  BID: { type: Types.ObjectId, ref: "Business", required: true },

  // Who's involved
  author: { type: Types.ObjectId, ref: "Staff", required: true },
  mentions: [{ type: Types.ObjectId, ref: "Staff" }], // @mentioned people

  // Content
  note: String,

  // Thread/replies
  replyTo: { type: Types.ObjectId, ref: "Collaboration" }, // if reply to another note

  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: Number,
});

collaboration.index({ targetType: 1, targetId: 1, createdAt: -1 });
collaboration.index({ BID: 1, mentions: 1 }); // get mentions for user
collaboration.index({ author: 1, createdAt: -1 });

export const Collaboration = model("Collaboration", collaboration);
