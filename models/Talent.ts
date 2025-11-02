import { model, Schema, Types } from "mongoose";

// ============================================
// 1. CANDIDATE POOL / TALENT NETWORK
// ============================================
// Companies save interesting candidates for future opportunities
const talentPool = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },
  CID: { type: Types.ObjectId, ref: "Resume", required: true },

  // Why saved
  source: String, // "previous_applicant", "proactive_search", "referral"
  originalPostId: { type: Types.ObjectId, ref: "Post" }, // job they originally applied to (if any)

  // Categorization
  tags: [String], // "senior_dev", "marketing_expert", "potential_manager"
  rating: { type: Number, min: 1, max: 100 }, // company's internal rating

  // Notes from recruiters
  notes: [
    {
      text: String,
      addedBy: { type: Types.ObjectId, ref: "Staff" },
      addedAt: { type: Number, default: () => Date.now() },
    },
  ],

  // Interest tracking
  interestedIn: [String], // job fields they're interested in
  availability: {
    type: String,
    enum: ["immediate", "1_month", "3_months", "passive"],
    default: "passive",
  },

  // Engagement
  lastContacted: Number, // when company last reached out
  responded: Boolean, // did they respond to last outreach

  addedBy: { type: Types.ObjectId, ref: "Staff" },
  addedAt: { type: Number, default: () => Date.now() },
});

export const TalentPool = model("TalentPool", talentPool);
