import { Schema, model, Types } from "mongoose";

const message = new Schema(
  {
    CID: { type: Types.ObjectId, ref: "Conversation", required: true }, // Conversation id
    sender: { type: Types.ObjectId, required: true }, // Sender ID (can be Client or Staff - no need to specify type)
    text: String, // Message content
    attachments: [
      {
        url: String,
        fileName: String,
        fileSize: Number, // in bytes
        type: {
          type: String,
          enum: ["image", "pdf", "doc", "video", "audio", "other"],
        },
      },
    ],
    // Read receipts - array of user IDs who read this
    readBy: [
      {
        userId: Types.ObjectId,
        readAt: Number,
      },
    ],

    // Message status for sender's view
    status: {
      type: String,
      enum: ["sent", "delivered", "read"],
      default: "sent",
    },
    replyTo: { type: Types.ObjectId, ref: "Message" }, // Reply reference (for threading)
    deleted: { type: Boolean, default: false }, // Soft delete
    deletedAt: Number,
    createdAt: { type: Number, default: () => Date.now() },
    updatedAt: { type: Number },
  },
  { versionKey: false }
);

// Critical indexes for performance
message.index({ CID: 1, createdAt: -1 }); // Main query: get messages in conversation (paginated)
message.index({ sender: 1, createdAt: -1 }); // Get messages sent by user
message.index({ "readBy.id": 1 }); // Check read status
message.index({ CID: 1, createdAt: 1 }); // Ascending order (older messages first)
export const Message = model("Message", message);
