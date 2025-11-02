import { model, Schema, Types } from "mongoose";

// ============================================
// 4. ADVERTISEMENTS (businesses buy ad space)
// ============================================

const advertisement = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },
  // Ad content
  title: String,
  desc: String,
  image: String, // banner image URL
  link: String, // where ad clicks go

  // Ad placement
  placement: Number, // 1-homepage_banner, 2-search_sidebar, 3-job_page, 4-profile_page

  // Targeting (optional - show ads to specific audiences)
  targeting: {
    regions: [String], // show in specific regions
    jobFields: [String], // show to people interested in these fields
    experienceLevel: [String], // "entry", "mid", "senior"
  },

  // Pricing based on model:
  model: Number, // 1-cpm, 2-cpc, 3-flat fee
  price: Number, // price per impression/click or total cost
  budget: Number, // total budget
  spent: { type: Number, default: 0 },

  // Performance tracking
  impressions: { type: Number, default: 0 }, // times shown
  clicks: { type: Number, default: 0 }, // times clicked
  ctr: { type: Number, default: 0 }, // click-through rate (%)

  // Schedule
  startDate: Number,
  endDate: Number,

  // Status
  status: Number, // 1-draft, 2-pending, 3-active, 4-rejected, 5 - paused, 6-completed,
  rejectionReason: String, // if rejected then why.
  reviewedBy: { type: Types.ObjectId, ref: "Admin" }, // Admin review
  createdAt: { type: Number, default: () => Date.now() },
});

advertisement.index({ BID: 1, status: 1 });
advertisement.index({ status: 1, startDate: 1 }); // find active ads
advertisement.index({ placement: 1, status: 1 }); // get ads for specific placement
export const Advertisement = model("Advertisement", advertisement);

// ============================================
// 5. AD IMPRESSIONS (track ad views)
// ============================================

const adImpression = new Schema({
  adId: { type: Types.ObjectId, ref: "Advertisement", required: true },
  // User who saw the ad
  userId: { type: Types.ObjectId }, // null if not logged in
  userType: String, // "Client" or "Staff" or null

  // Context
  page: String, // which page they saw it on
  clicked: { type: Boolean, default: false },

  // Metadata
  ipAddress: String,
  userAgent: String,

  createdAt: { type: Number, default: () => Date.now() },
});

adImpression.index({ adId: 1, createdAt: -1 });
adImpression.index({ adId: 1, clicked: 1 }); // count clicks
export const AdImpression = model("AdImpression", adImpression);
