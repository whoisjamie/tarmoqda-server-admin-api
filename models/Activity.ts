import { model, Schema, Types } from "mongoose";

// ============================================
// 13. ACTIVITY FEED (for businesses to see what's happening)
// ============================================
// we may use it or not use it
const activity = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },
  actor: { type: Types.ObjectId, ref: "Staff" }, // who did it
  action: {
    type: String,
    enum: [
      "applicant_applied",
      "applicant_moved_stage",
      "interview_scheduled",
      "evaluation_submitted",
      "job_posted",
      "job_closed",
      "staff_joined",
      "note_added",
    ],
    required: true,
  },
  target: Number, // 1-applicant, 2-job, 3-interview, 4-staff.
  TID: Types.ObjectId, // target id
  metadata: Schema.Types.Mixed, // additional context
  createdAt: { type: Number, default: () => Date.now() },
});

activity.index({ BID: 1, createdAt: -1 }); // activity feed
activity.index({ TID: 1 }); // activity for specific entity

export const Activity = model("Activity", activity);
