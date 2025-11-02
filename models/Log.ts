import { model, Schema, Types } from "mongoose";

const audit = new Schema({
  actor: { type: Types.ObjectId }, // admin or system
  action: { type: String, required: true }, // "suspend_user", "delete_job", 'suspend_business' etc.
  TT: Number, // 1-client, 2-business, 3 - job, 4- applicant, 5-system.
  TID: { type: Types.ObjectId }, // target id,
  details: { type: String },
  ipAddress: { type: String }, // ip address of the target.
  createdAt: { type: Number, default: () => Date.now() },
});
audit.index({ actor: 1, createdAt: -1 }); // Get actions by specific admin
audit.index({ TT: 1, TID: 1, createdAt: -1 }); // Get audit trail for specific target
audit.index({ action: 1, createdAt: -1 }); // Filter by action type
audit.index({ createdAt: -1 }); // Sort by newest (main dashboard view)
audit.index({ ipAddress: 1 }); // Track actions from specific IP
export const AuditLog = model("AuditLog", audit);
