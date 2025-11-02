import { model, Schema, Types } from "mongoose";

const notification = new Schema(
  {
    receiver: { type: Types.ObjectId, required: true }, // receiver id,
    actor: { type: Types.ObjectId, required: true }, // subject triggered the notification.
    NT: { type: Number, required: true }, // notification type :
    // 1-"job_applied",
    // 2-"application_status",
    // 3-"connection_request",
    // 4-"connection_accept",
    // 5-"message",
    // 6-"system",
    // 7-"verification",
    // 8-"moderation",
    // 9-"insight". etc.

    title: String, // short text: "Application viewed"
    message: String, // detailed: "Tech Corp viewed your application"
    link: String, // front-end path: "/applications/abc123"
    read: { type: Boolean, default: false },
    seenAt: Number, // timestamp, i dont know if we need this saved or not,
    createdAt: { type: Number, default: () => Date.now() },
  },
  { versionKey: false }
);
notification.index({ receiver: 1, createdAt: -1 }); // Main query: user's notification feed
notification.index({ receiver: 1, read: 1, createdAt: -1 }); // Unread notifications
notification.index({ actor: 1 }); // Who triggered notification
notification.index({ NT: 1, receiver: 1 }); // Filter by notification type
notification.index({ read: 1, createdAt: -1 }); // All unread across system
export const Habar = model("Habar", notification);
