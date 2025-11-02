import { model, Schema, Types } from "mongoose";

const InviteSchema = new Schema({
  BID: { type: Types.ObjectId, ref: "Business" }, // company id
  email: String, // invited email.
  role: String, // role assigned by the inviter.
  invitedBy: { type: Types.ObjectId, ref: "Staff" }, // inviter id
  token: String, // unique invite link
  status: { type: Number, default: 1 }, // 1 - pending, 2- accepted, 3- expired.
  createdAt: { type: Number, default: () => Date.now() },
  expiresAt: Number, // timestamp
});
InviteSchema.index({ token: 1 }, { unique: true }); // Token validation
InviteSchema.index({ BID: 1, status: 1 }); // Get pending invites for a business
InviteSchema.index({ email: 1, BID: 1 }); // Check if email already invited
InviteSchema.index({ invitedBy: 1 }); // Track who sent invites
InviteSchema.index({ expiresAt: 1 }); // TTL cleanup (expired invites)
InviteSchema.index({ status: 1, createdAt: -1 }); // Sort pending invites
export const Invite = model("Invite", InviteSchema);
