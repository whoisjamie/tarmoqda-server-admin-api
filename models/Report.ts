import { Schema, model, Types } from "mongoose";

const rs = new Schema({
  TID: {
    type: Types.ObjectId, // target id.
    required: true,
  },
  TT: {
    type: String, // target types
    enum: ["user", "business", "job", "application", "message"],
    required: true,
  },
  reporter: {
    type: Types.ObjectId, // reporter id
    required: true,
  },
  reviewer: {
    type: Types.ObjectId, // reviewer id.
    ref: "Admin",
  },
  // Severity
  severity: {
    type: Number,
    enum: [1, 2, 3], // 1-low, 2-medium, 3-high
    default: 2,
  },
  reason: { type: String, required: true }, // short reason
  details: String, // longer message from reporter
  status: Number, // 1- pending, 2-reviewed, 3-resolved, 4-dismissed.
  action: String, // e.g. "warned user", "removed job post"
  createdAt: { type: Number, default: () => Date.now() }, // unix timestamp
  updatedAt: { type: Number },
});
rs.index({ status: 1, severity: -1 }); // for admin dashboard
rs.index({ TT: 1, TID: 1 }); // check existing flags on target

export const Report = model("Report", rs);
