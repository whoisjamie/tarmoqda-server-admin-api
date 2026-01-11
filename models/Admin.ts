import { model, Schema, Types } from "mongoose";

// Main admin schema with enhanced security and permissions
const adminSchema = new Schema({
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true }, // bcrypt hashed
  name: String,
  bio: String,
  avatar: String, // profile image URL
  bg: String, // background image URL

  // Role-based access control
  // 1: Super Admin (full access), 2: Admin (moderate + manage), 3: Moderator (content moderation), 4: Analyst (read-only analytics), 5: Support (customer support)
  role: { type: Number, required: true, min: 1, max: 5 },

  // Granular permissions - override role defaults if needed
  permissions: {
    // User management
    clients: {
      view: { type: Boolean, default: false },
      edit: { type: Boolean, default: false },
      suspend: { type: Boolean, default: false },
      delete: { type: Boolean, default: false },
    },
    businesses: {
      view: { type: Boolean, default: false },
      edit: { type: Boolean, default: false },
      verify: { type: Boolean, default: false },
      suspend: { type: Boolean, default: false },
      delete: { type: Boolean, default: false },
    },
    jobs: {
      view: { type: Boolean, default: true }, // Most roles can at least view
      edit: { type: Boolean, default: false },
      approve: { type: Boolean, default: false },
      reject: { type: Boolean, default: false },
      delete: { type: Boolean, default: false },
    },
    reports: {
      view: { type: Boolean, default: true },
      process: { type: Boolean, default: false },
      resolve: { type: Boolean, default: false },
      dismiss: { type: Boolean, default: false },
    },
    analytics: {
      view: { type: Boolean, default: false },
      export: { type: Boolean, default: false },
    },
    // System operations
    system: {
      promoCodes: { type: Boolean, default: false },
      advertisements: { type: Boolean, default: false },
      announcements: { type: Boolean, default: false },
      settings: { type: Boolean, default: false },
    },
    // Admin management (only super admins)
    admins: {
      invite: { type: Boolean, default: false },
      edit: { type: Boolean, default: false },
      suspend: { type: Boolean, default: false },
      delete: { type: Boolean, default: false },
    },
  },

  // Multi-device session tracking
  devices: [
    {
      DT: String, // Device type: mobile, desktop, tablet
      os: String, // Operating system
      did: String, // Device ID (unique identifier)
      lastActive: Number, // Unix timestamp
    },
  ],

  // Two-factor authentication
  twoFactor: {
    enabled: { type: Boolean, default: false },
    secret: String, // TOTP secret (encrypted)
    backupCodes: [String], // Encrypted backup codes
  },

  // Activity tracking
  lastLogin: Number, // Unix timestamp
  lastPasswordChange: Number, // Track password age

  // Status: 1-active, 2-suspended, 3-deleted
  status: { type: Number, default: 1 },

  // Who created/suspended this admin
  createdBy: { type: Types.ObjectId, ref: "Admin" },
  suspendedBy: { type: Types.ObjectId, ref: "Admin" },
  suspendedAt: Number,
  suspendedReason: String,

  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: Number,
});

// Indexes for faster queries
adminSchema.index({ email: 1 });
adminSchema.index({ role: 1, status: 1 });
adminSchema.index({ status: 1 });

// Admin invite schema - enhanced with expiration and tracking
const inviteSchema = new Schema({
  invitedBy: { type: Types.ObjectId, ref: "Admin", required: true }, // Who sent the invite
  email: { type: String, required: true },
  role: { type: Number, required: true, min: 1, max: 5 },
  token: { type: String, unique: true, required: true }, // Unique invite token

  // Custom permissions (if different from role defaults)
  permissions: {
    clients: {
      view: { type: Boolean, default: false },
      edit: { type: Boolean, default: false },
      suspend: { type: Boolean, default: false },
      delete: { type: Boolean, default: false },
    },
    businesses: {
      view: { type: Boolean, default: false },
      edit: { type: Boolean, default: false },
      verify: { type: Boolean, default: false },
      suspend: { type: Boolean, default: false },
      delete: { type: Boolean, default: false },
    },
    jobs: {
      view: { type: Boolean, default: true },
      edit: { type: Boolean, default: false },
      approve: { type: Boolean, default: false },
      reject: { type: Boolean, default: false },
      delete: { type: Boolean, default: false },
    },
    reports: {
      view: { type: Boolean, default: true },
      process: { type: Boolean, default: false },
      resolve: { type: Boolean, default: false },
      dismiss: { type: Boolean, default: false },
    },
    analytics: {
      view: { type: Boolean, default: false },
      export: { type: Boolean, default: false },
    },
    system: {
      promoCodes: { type: Boolean, default: false },
      advertisements: { type: Boolean, default: false },
      announcements: { type: Boolean, default: false },
      settings: { type: Boolean, default: false },
    },
    admins: {
      invite: { type: Boolean, default: false },
      edit: { type: Boolean, default: false },
      suspend: { type: Boolean, default: false },
      delete: { type: Boolean, default: false },
    },
  },

  // Status: 1-pending, 2-accepted, 3-expired, 4-cancelled
  status: { type: Number, default: 1 },

  createdAt: { type: Number, default: () => Date.now() },
  expiresAt: {
    type: Number,
    default: () => Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
  },
  acceptedAt: Number,
  cancelledAt: Number,
  cancelledBy: { type: Types.ObjectId, ref: "Admin" },
});

inviteSchema.index({ token: 1 });
inviteSchema.index({ email: 1, status: 1 });
inviteSchema.index({ status: 1, expiresAt: 1 });

// Enhanced audit log schema - comprehensive action tracking
const auditSchema = new Schema({
  actor: { type: Types.ObjectId, ref: "Admin", required: true }, // Who did it
  actorEmail: String, // Cache for faster queries
  actorRole: Number, // Role at time of action

  // Action type: 1-create, 2-update, 3-delete, 4-suspend, 5-unsuspend, 6-verify, 7-reject, 8-approve
  action: { type: Number, required: true },
  actionLabel: String, // Human-readable: "suspended user", "deleted job post"

  // Target information
  // Target type: 1-client, 2-business, 3-job, 4-applicant, 5-admin, 6-report, 7-promo, 8-system
  TT: { type: Number, required: true },
  TID: Types.ObjectId, // Target ID
  targetLabel: String, // e.g., "John Doe (client)", "Acme Corp (business)"

  // Change details (what exactly changed)
  changes: Schema.Types.Mixed, // { field: { old: x, new: y } }

  // Context
  reason: String, // Why this action was taken
  notes: String, // Additional context

  // Request metadata
  ip: String, // IP address of admin
  userAgent: String, // Browser/device info

  createdAt: { type: Number, default: () => Date.now() },
});

// Indexes for audit log queries
auditSchema.index({ actor: 1, createdAt: -1 });
auditSchema.index({ TT: 1, TID: 1, createdAt: -1 });
auditSchema.index({ action: 1, createdAt: -1 });
auditSchema.index({ createdAt: -1 }); // Most recent first

// Termination request schema - user deletion workflow
const terminationSchema = new Schema({
  // User requesting deletion (can be self-requested or admin-initiated)
  userId: { type: Types.ObjectId, required: true },
  // User type: 1-client, 2-business, 3-admin
  userType: { type: Number, required: true },

  // Deletion details
  reason: { type: String, required: true },

  // Additional evidence/context
  evidence: [
    {
      type: String, // "screenshot", "report_id", "violation"
      url: String, // Link to evidence file
      description: String,
    },
  ],

  // Who requested (if admin-initiated)
  requestedBy: { type: Types.ObjectId, ref: "Admin" },

  // Workflow status: 1-pending, 2-under_review, 3-approved, 4-rejected, 5-completed
  status: { type: Number, default: 1 },

  // Processing info
  processedBy: { type: Types.ObjectId, ref: "Admin" },
  processedAt: Number,
  processingNotes: String,
  rejectionReason: String, // If status = 4

  // Data retention period (days before actual deletion)
  retentionDays: { type: Number, default: 30 },
  scheduledDeletion: Number, // Timestamp when actual deletion will occur

  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: Number,
});

terminationSchema.index({ userId: 1, userType: 1 });
terminationSchema.index({ status: 1, createdAt: -1 });
terminationSchema.index({ scheduledDeletion: 1 }); // For cleanup jobs

// Promo code schema - marketing campaigns
const promoSchema = new Schema({
  code: { type: String, unique: true, required: true, uppercase: true },
  description: String, // Internal note about promo purpose

  // Discount details
  DV: { type: Number, required: true }, // Discount value in UZS
  discountType: { type: Number, default: 1 }, // 1-fixed amount, 2-percentage

  // Usage limits
  maxUses: Number, // Total times this code can be used (null = unlimited)
  usesPerBusiness: { type: Number, default: 1 }, // How many times one business can use it
  currentUses: { type: Number, default: 0 },

  // Validity period
  validFrom: { type: Number, required: true },
  VU: { type: Number, required: true }, // Valid until timestamp

  // Targeting (optional - restrict to specific businesses/industries)
  targetIndustries: [Number], // Only for specific industries
  targetRegions: [Number], // Only for specific regions
  minPurchase: Number, // Minimum purchase amount to apply

  // Status
  active: { type: Boolean, default: true },

  // Tracking
  createdBy: { type: Types.ObjectId, ref: "Admin", required: true },
  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: Number,
  deactivatedAt: Number,
  deactivatedBy: { type: Types.ObjectId, ref: "Admin" },
});

promoSchema.index({ code: 1 });
promoSchema.index({ active: 1, VU: 1 }); // Find active non-expired codes
promoSchema.index({ createdBy: 1 });

// Promo usage tracking
const promoUsageSchema = new Schema({
  promoId: { type: Types.ObjectId, ref: "PromoCode", required: true },
  BID: { type: Types.ObjectId, ref: "Business", required: true },

  // What was purchased
  transactionId: { type: Types.ObjectId, ref: "Transaction" },
  originalAmount: Number, // Price before discount
  discountAmount: Number, // Amount saved
  finalAmount: Number, // Price after discount

  usedAt: { type: Number, default: () => Date.now() },
});

promoUsageSchema.index({ promoId: 1, usedAt: -1 });
promoUsageSchema.index({ BID: 1, promoId: 1 }); // Check if business already used this code

// Report/complaint schema - enhanced content moderation
const reportSchema = new Schema({
  // What's being reported
  TID: { type: Types.ObjectId, required: true }, // Target ID
  // Target type: 1-message, 2-job_post, 3-client_profile, 4-business_profile, 5-resume
  TT: { type: Number, required: true },

  // Who reported it
  reporter: { type: Types.ObjectId, required: true }, // Can be Client or Business
  reporterType: { type: Number, required: true }, // 1-client, 2-business, 3-admin

  // Report details
  category: { type: Number, required: true }, // 1-spam, 2-harassment, 3-inappropriate, 4-fraud, 5-other
  reason: { type: String, required: true }, // User's explanation
  evidence: [String], // URLs to screenshots/proof

  // Severity (can be auto-assigned or admin-reviewed)
  // 1-low (minor violation), 2-medium (needs review), 3-high (urgent), 4-critical (immediate action)
  severity: { type: Number, default: 2 },

  // Moderation workflow
  // Status: 1-pending, 2-under_review, 3-resolved, 4-dismissed, 5-escalated
  status: { type: Number, default: 1 },

  // Review details
  reviewer: { type: Types.ObjectId, ref: "Admin" },
  reviewedAt: Number,
  reviewNotes: String, // Admin's internal notes

  // Action taken
  // 1-no_action, 2-warned_user, 3-removed_content, 4-suspended_user, 5-banned_user
  action: Number,
  actionDetails: String, // What exactly was done

  // Notifications sent
  reporterNotified: Boolean, // Did we tell the reporter what happened?
  targetNotified: Boolean, // Did we notify the person being reported?

  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: Number,
});

reportSchema.index({ TT: 1, TID: 1 });
reportSchema.index({ status: 1, severity: -1, createdAt: -1 }); // Priority queue
reportSchema.index({ reviewer: 1, status: 1 });

// System announcements - for platform-wide messages
const announcementSchema = new Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },

  // Announcement type: 1-info, 2-warning, 3-maintenance, 4-feature, 5-urgent
  type: { type: Number, default: 1 },

  // Targeting
  // Target: 1-all, 2-clients_only, 3-businesses_only, 4-specific_regions
  target: { type: Number, default: 1 },
  targetRegions: [Number], // If target = 4

  // Scheduling
  publishAt: Number, // When to show it
  expiresAt: Number, // When to hide it

  // Display settings
  priority: { type: Number, default: 2 }, // 1-low, 2-normal, 3-high
  dismissible: { type: Boolean, default: true }, // Can users close it?

  // Status: 1-draft, 2-scheduled, 3-active, 4-expired, 5-cancelled
  status: { type: Number, default: 1 },

  createdBy: { type: Types.ObjectId, ref: "Admin", required: true },
  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: Number,
});

announcementSchema.index({ status: 1, publishAt: 1 });
announcementSchema.index({ target: 1, status: 1 });

export const Admin = model("Admin", adminSchema);
export const AdminInvite = model("AdminInvite", inviteSchema);
export const AuditLog = model("AuditLog", auditSchema);
export const Termination = model("Termination", terminationSchema);
export const PromoCode = model("PromoCode", promoSchema);
export const PromoUsage = model("PromoUsage", promoUsageSchema);
export const Report = model("Report", reportSchema);
export const Announcement = model("Announcement", announcementSchema);
