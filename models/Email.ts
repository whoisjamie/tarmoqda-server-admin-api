// ============================================
// 7. EMAIL TEMPLATES (per business)

import { model, Schema, Types } from "mongoose";

// ============================================
const emailTemplate = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },

  name: String,
  type: {
    type: String,
    enum: [
      "application_received",
      "application_rejected",
      "interview_invite",
      "offer_letter",
      "custom",
    ],
    required: true,
  },

  subject: String,
  body: String, // supports variables like {{candidate_name}}, {{job_title}}

  active: { type: Boolean, default: true },
  isDefault: { type: Boolean, default: false },

  createdBy: { type: Types.ObjectId, ref: "Staff" },
  createdAt: { type: Number, default: () => Date.now() },
});

emailTemplate.index({ BID: 1, type: 1 });

export const EmailTemplate = model("EmailTemplate", emailTemplate);

// ============================================
// 8. EMAIL QUEUE (for sending)
// ============================================
const emailQueue = new Schema({
  to: { type: String, required: true },
  subject: String,
  body: String,

  relatedTo: {
    type: String,
    enum: ["applicant", "interview", "job"],
  },
  relatedId: Types.ObjectId,

  status: {
    type: String,
    enum: ["queued", "sent", "failed"],
    default: "queued",
  },

  attempts: { type: Number, default: 0 },
  error: String,

  sendAt: { type: Number, default: () => Date.now() },
  sentAt: Number,

  createdAt: { type: Number, default: () => Date.now() },
});

emailQueue.index({ status: 1, sendAt: 1 });

export const EmailQueue = model("EmailQueue", emailQueue);
