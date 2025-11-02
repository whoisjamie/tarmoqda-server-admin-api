import { model, Schema, Types } from "mongoose";

const post = new Schema({
  BID: { type: Types.ObjectId, ref: "Business" }, // business id
  SID: { type: Types.ObjectId, ref: "Staff" }, // staff id

  title: String,
  desc: String, // full job description
  requirements: String, // skills / qualifications
  benefits: String, // company perks
  whyUs: String, // company pitch or culture intro

  type: Number, // 1 fulltime, 2 part time, 3 contract, 4 internship
  place: Number, // 1 on site, 2 hybrid, 3 remote
  salary: {
    min: Number,
    max: Number,
  },
  field: [String], // IT, Marketing, etc.
  industry: String, // optional
  experienceLevel: Number, // 1 junior, 2 mid, 3 senior, 4 exec
  educationLevel: String, // bachelor, master, etc.
  gender: String, // optional
  ageRange: String, // optional text "20–35"
  region: String, // for filters (city or province)
  locationFull: String, // address text or lat/lng
  deadline: Number, // unix timestamp for end date
  appLimit: Number, // optional cap on applicant count
  applyType: { type: Number, default: 1 }, // 1 internal, 2 external
  externalLink: String,

  companyName: String,
  companyLogo: String,
  companyDescShort: String,

  tags: [String],
  images: [String],
  video: String,

  extra: [
    {
      label: String,
      tur: Number,
      options: [String],
      kerak: { type: Boolean, default: false },
    },
  ],

  stageCounts: {
    applied: { type: Number, default: 0 },
    screened: { type: Number, default: 0 },
    offered: { type: Number, default: 0 },
    hired: { type: Number, default: 0 },
    rejected: { type: Number, default: 0 },
    interviews: [{ stage: Number, count: Number }],
  },

  clicks: { type: Number, default: 0 },
  saves: { type: Number, default: 0 },
  applies: { type: Number, default: 0 },
  views: { type: Number, default: 0 },

  source: String, // organic, ad, referral
  visibility: Number, // 1 internal, 2 standard, 3 boosted, 5 featured, 6 urgent
  boostExpiresAt: Number,

  status: Number, // 1 open, 2 filled, 3 closed, 4 cancelled, 5 suspended

  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: Number,
  closedAt: Number,
});

post.index({ BID: 1, status: 1 });
post.index({ visibility: 1 });
post.index({ field: 1, type: 1, place: 1 });
post.index({ createdAt: -1 });
post.index({ deadline: 1 });

export const Post = model("Post", post);
