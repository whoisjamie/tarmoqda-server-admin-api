// ============================================
// 6. INTERVIEW SCHEDULING (simplified from before)

import { model, Schema, Types } from "mongoose";

// ============================================
const interview = new Schema({
  AID: { type: Types.ObjectId, ref: "Applicant", required: true }, // applicant id
  PID: { type: Types.ObjectId, ref: "Post", required: true }, // job post id.
  BID: { type: Types.ObjectId, ref: "Business", required: true }, // company id.

  title: String,
  IT: Number, // interview type: 1 - phone, 2 - video, 3 - inperson, 4 - group.
  scheduledAt: Number, // timestamp.
  duration: Number, // minutes
  location: String, // address or meeting link

  // Who's interviewing
  interviewers: [{ type: Types.ObjectId, ref: "Staff" }],

  status: {
    type: String,
    enum: ["scheduled", "completed", "cancelled", "no_show"],
    default: "scheduled",
  },

  // Post-interview feedback
  feedback: [
    {
      by: { type: Types.ObjectId, ref: "Staff" },
      rating: { type: Number, min: 1, max: 100 },
      notes: String,
      recommend: Boolean, // hire or not
      At: Number, // timestamp
    },
  ],
  createdAt: { type: Number, default: () => Date.now() },
});

interview.index({ AID: 1 });
interview.index({ PID: 1, scheduledAt: 1 });
interview.index({ BID: 1, scheduledAt: 1 });
interview.index({ interviewers: 1, scheduledAt: 1 });

export const Interview = model("Interview", interview);
