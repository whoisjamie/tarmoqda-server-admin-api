import { model, Schema, Types } from "mongoose";

const StaffSchema = new Schema({
  BID: { type: Types.ObjectId, ref: "Business" }, // business id
  email: { type: String, unique: true, required: true }, // we use email instead of phone number
  name: String, // full name or just a name can be put here.
  img: String, // profile img link
  bg: String, // bg img link
  bio: String,
  code: { type: String, required: true }, // password
  role: Number, // 1- owner, 2- admin, 3 - recruiter, 4 - analyst, 5 - viewer.
  lastLogin: Number, // unix timestamp
  permissions: {
    jobs: { type: Boolean, default: false },
    staff: { type: Boolean, default: false },
    applicants: { type: Boolean, default: false },
    analytics: { type: Boolean, default: false },
    billing: { type: Boolean, default: false },
  },
  verified: { type: Boolean, default: false },
  verifiedAt: Number,
  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: { type: Number }, // unix timestamp
});

StaffSchema.index({ email: 1 }, { unique: true }); // Login lookup
StaffSchema.index({ BID: 1, role: 1 }); // Get staff by company and role

export const Staff = model("Staff", StaffSchema);
