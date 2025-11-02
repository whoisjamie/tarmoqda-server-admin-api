import { model, Schema, Types } from "mongoose";

// ============================================
// 1. WALLET (renamed from your existing Wallet schema)
// ============================================
// Each business has a wallet with credits

const wallet = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },

  // Credits balance (1 credit = 1 UZS or whatever rate you set)
  balance: { type: Number, default: 0 },

  // Total spent and earned
  totalSpent: { type: Number, default: 0 },
  totalTopup: { type: Number, default: 0 },

  // Transaction history
  transactions: [
    {
      type: {
        type: String,
        enum: [
          "topup",
          "job_post",
          "job_boost",
          "ad_campaign",
          "subscription",
          "featured",
          "refund",
        ],
        required: true,
      },
      amount: Number, // in UZS
      credits: Number, // credits added or spent
      desc: String,
      relatedTo: Types.ObjectId, // job post ID if spent on post
      createdAt: { type: Number, default: () => Date.now() },
    },
  ],
  lastTransaction: Number, // timestamp
  createdAt: { type: Number, default: () => Date.now() },
});

wallet.index({ BID: 1 }, { unique: true });
wallet.index({ lastTransaction: -1 });

export const Wallet = model("Wallet", wallet);
