import { model, Schema, Types } from "mongoose";
// ============================================
// 7. PROMO CODES (discounts for businesses)
// ============================================

const promoCode = new Schema({
  code: { type: String, unique: true, required: true }, // "LAUNCH2025"
  DV: Number, // discount value  like for example: 50000 UZS off
  minPurchase: Number, // minimum amount to use code
  // Usage limits
  maxUses: Number, // total uses allowed (null = unlimited)
  usesPerBusiness: { type: Number, default: 1 }, // times each business can use
  currentUses: { type: Number, default: 0 },
  validFrom: Number, // Validity period
  VU: Number, // Valid Untill : timestamp
  active: { type: Boolean, default: true }, // Status
  createdBy: { type: Types.ObjectId, ref: "Admin" },
  createdAt: { type: Number, default: () => Date.now() },
});
export const PromoCode = model("PromoCode", promoCode);

// ============================================
// 8. PROMO USAGE (track who used which codes)
// ============================================
const promoUsage = new Schema({
  promoId: { type: Types.ObjectId, ref: "PromoCode", required: true },
  BID: { type: Types.ObjectId, ref: "Business", required: true },

  orderId: Types.ObjectId, // JobOrder or Payment ID
  discountAmount: Number, // how much they saved

  usedAt: { type: Number, default: () => Date.now() },
});

export const PromoUsage = model("PromoUsage", promoUsage);
