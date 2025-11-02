import { Schema, model, Types } from "mongoose";

const conversation = new Schema({
  // Simple array of participant IDs - can be mix of Client and Staff
  participants: [{ type: Types.ObjectId, required: true }],

  // Conversation Type
  CT: { type: String, enum: ["applicant", "team"], default: "applicant" },

  // Job reference (null for team conversations)
  job: { type: Types.ObjectId, ref: "Post" },

  // Reference to last message for quick preview (no duplication)
  LMID: { type: Types.ObjectId, ref: "Message" }, // last message id,
  LMD: { type: Number, default: () => Date.now() }, // last message date which will automatically update.

  // Per-user unread tracking (much cleaner)
  unread: [
    {
      userId: { type: Types.ObjectId, required: true },
      count: { type: Number, default: 0 },
      lastRead: Number, // timestamp of last read message
    },
  ],
  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: { type: Number, default: () => Date.now() },
});

// Index for fast participant lookups
conversation.index({ participants: 1 });
conversation.index({ LMD: -1 });

export const Conversation = model("Conversation", conversation);
