// ============================================
// 2. SAVED SEARCHES (for recruiters)
// ============================================

import { model, Schema, Types } from "mongoose";

// Recruiters save their search criteria to quickly find candidates
const savedSearch = new Schema({
  staffId: { type: Types.ObjectId, ref: "Staff", required: true },
  BID: { type: Types.ObjectId, ref: "Business", required: true },

  name: String, // "Senior React Developers in Tashkent"

  // Search criteria (mirrors Resume search filters)
  criteria: {
    region: [String],
    skills: [String],
    experience: { min: Number, max: Number }, // years
    education: [String],
    jobType: [Number],
    availability: String,
  },

  // Alert settings
  alertEnabled: { type: Boolean, default: false }, // notify when new matches appear
  alertFrequency: {
    type: String,
    enum: ["instant", "daily", "weekly"],
    default: "daily",
  },

  lastRun: Number, // last time this search was executed
  matchCount: Number, // how many matches last time

  createdAt: { type: Number, default: () => Date.now() },
});

savedSearch.index({ staffId: 1 });
savedSearch.index({ BID: 1, alertEnabled: 1 }); // for running alerts

export const SavedSearch = model("SavedSearch", savedSearch);
