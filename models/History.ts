import { model, Schema, Types } from "mongoose";

// Separate history tracking - don't bloat Applicant docs
const applicantHistory = new Schema(
  {
    applicantId: { type: Types.ObjectId, ref: "Applicant", required: true },
    action: {
      type: String,
      enum: ["stage_change", "note_added", "tag_added", "rating_changed"],
      required: true,
    },
    by: { type: Types.ObjectId, ref: "Staff", required: true },

    // Old and new values for tracking changes
    oldValue: Schema.Types.Mixed,
    newValue: Schema.Types.Mixed,

    at: { type: Number, default: () => Date.now() },
  },
  { versionKey: false }
);

applicantHistory.index({ applicantId: 1, at: -1 }); // for timeline view

export const ApplicantHistory = model("ApplicantHistory", applicantHistory);

// ============================================
//  APPLICANT JOURNEY (for funnel analysis) may not even use this

// ============================================
const applicantJourney = new Schema({
  applicantId: { type: Types.ObjectId, ref: "Applicant", required: true },
  postId: { type: Types.ObjectId, ref: "Post", required: true },
  BID: { type: Types.ObjectId, ref: "Business", required: true },

  // Timeline
  stages: [
    {
      stage: Number,
      enteredAt: Number,
      exitedAt: Number,
      durationDays: Number,
    },
  ],

  outcome: {
    type: String,
    enum: ["hired", "rejected", "withdrawn", "in_progress"],
    default: "in_progress",
  },
  outcomeDate: Number,
  totalDays: Number,

  createdAt: { type: Number, default: () => Date.now() },
});

applicantJourney.index({ applicantId: 1 }, { unique: true });
applicantJourney.index({ BID: 1, outcome: 1 });
applicantJourney.index({ postId: 1 });

export const ApplicantJourney = model("ApplicantJourney", applicantJourney);
