import {
  Admin,
  AdminInvite,
  AuditLog,
  Termination,
  PromoCode,
  PromoUsage,
  Report,
  Announcement,
} from "../models/Admin";
import { Client, Resume } from "../models/Client";
import { Business, Post, Wallet, Transaction } from "../models/Business";
import { logger } from "../utils";
import type { SR } from "../types";

/**
 * Get all admins (excluding passwords)
 */
export async function getAdmins(): Promise<SR<any>> {
  try {
    const admins = await Admin.find()
      .select("-password -twoFactor.secret -twoFactor.backupCodes")
      .sort({ createdAt: -1 });

    return { status: true, data: admins };
  } catch (error) {
    logger.error("Get admins error:", error);
    return { status: false, error: "Error fetching admins" };
  }
}

/**
 * Get single admin details
 */
export async function getAdmin(adminId: string): Promise<SR<any>> {
  try {
    const admin = await Admin.findById(adminId).select(
      "-password -twoFactor.secret -twoFactor.backupCodes"
    );

    if (!admin) return { status: false, error: "Admin not found" };

    return { status: true, data: admin };
  } catch (error) {
    logger.error("Get admin error:", error);
    return { status: false, error: "Error fetching admin" };
  }
}

/**
 * Invite new admin (creates invite link)
 */
export async function inviteAdmin(
  email: string,
  role: number,
  permissions: any,
  inviterId: string
): Promise<SR<any>> {
  try {
    // Check if email already exists
    const existingAdmin = await Admin.exists({ email });
    if (existingAdmin) {
      return { status: false, error: "Email already registered" };
    }

    // Check if pending invite exists
    const existingInvite = await AdminInvite.findOne({
      email,
      status: 1, // Pending
    });

    if (existingInvite) {
      return { status: false, error: "Invite already sent to this email" };
    }

    // Generate unique token
    const token = crypto.randomUUID();

    // Create invite
    const invite = await AdminInvite.create({
      invitedBy: inviterId,
      email,
      role,
      permissions,
      token,
    });

    // Log action
    await AuditLog.create({
      actor: inviterId,
      action: 1, // Create
      actionLabel: `invited admin: ${email}`,
      TT: 5, // Admin type
      TID: invite._id,
      targetLabel: email,
    });

    return { status: true, data: invite };
  } catch (error) {
    logger.error("Invite admin error:", error);
    return { status: false, error: "Error inviting admin" };
  }
}

/**
 * Get all pending invites
 */
export async function getInvites(): Promise<SR<any>> {
  try {
    const invites = await AdminInvite.find({ status: 1 })
      .populate("invitedBy", "name email")
      .sort({ createdAt: -1 });

    return { status: true, data: invites };
  } catch (error) {
    logger.error("Get invites error:", error);
    return { status: false, error: "Error fetching invites" };
  }
}

/**
 * Cancel admin invite
 */
export async function cancelInvite(
  inviteId: string,
  adminId: string
): Promise<SR<void>> {
  try {
    const invite = await AdminInvite.findById(inviteId);
    if (!invite) return { status: false, error: "Invite not found" };

    // Update status to cancelled
    invite.status = 4; // Cancelled
    invite.cancelledAt = Date.now();
    invite.cancelledBy = adminId as any;
    await invite.save();

    // Log action
    await AuditLog.create({
      actor: adminId,
      action: 3, // Delete/Cancel
      actionLabel: `cancelled invite for: ${invite.email}`,
      TT: 5, // Admin type
      TID: invite._id,
      targetLabel: invite.email,
    });

    return { status: true };
  } catch (error) {
    logger.error("Cancel invite error:", error);
    return { status: false, error: "Error cancelling invite" };
  }
}

/**
 * Update admin profile
 */
export async function updateAdmin(
  adminId: string,
  updates: { name?: string; bio?: string; avatar?: string; bg?: string },
  actorId: string
): Promise<SR<any>> {
  try {
    const admin = await Admin.findById(adminId);
    if (!admin) return { status: false, error: "Admin not found" };

    // Track changes for audit log
    const changes: any = {};

    if (updates.name && updates.name !== admin.name) {
      changes.name = { old: admin.name, new: updates.name };
      admin.name = updates.name;
    }

    if (updates.bio !== undefined && updates.bio !== admin.bio) {
      changes.bio = { old: admin.bio, new: updates.bio };
      admin.bio = updates.bio;
    }

    if (updates.avatar && updates.avatar !== admin.avatar) {
      changes.avatar = { old: admin.avatar, new: updates.avatar };
      admin.avatar = updates.avatar;
    }

    if (updates.bg && updates.bg !== admin.bg) {
      changes.bg = { old: admin.bg, new: updates.bg };
      admin.bg = updates.bg;
    }

    admin.updatedAt = Date.now();
    await admin.save();

    // Log action
    await AuditLog.create({
      actor: actorId,
      action: 2, // Update
      actionLabel: `updated admin profile`,
      TT: 5, // Admin type
      TID: adminId,
      targetLabel: `${admin.name} (${admin.email})`,
      changes,
    });

    return { status: true, data: admin };
  } catch (error) {
    logger.error("Update admin error:", error);
    return { status: false, error: "Error updating admin" };
  }
}

/**
 * Update admin permissions
 */
export async function updatePermissions(
  adminId: string,
  permissions: any,
  actorId: string
): Promise<SR<any>> {
  try {
    const admin = await Admin.findById(adminId);
    if (!admin) return { status: false, error: "Admin not found" };

    // Store old permissions for audit
    const oldPermissions = { ...admin.permissions };

    admin.permissions = permissions;
    admin.updatedAt = Date.now();
    await admin.save();

    // Log action
    await AuditLog.create({
      actor: actorId,
      action: 2, // Update
      actionLabel: `updated permissions for admin`,
      TT: 5, // Admin type
      TID: adminId,
      targetLabel: `${admin.name} (${admin.email})`,
      changes: { permissions: { old: oldPermissions, new: permissions } },
    });

    return { status: true, data: admin };
  } catch (error) {
    logger.error("Update permissions error:", error);
    return { status: false, error: "Error updating permissions" };
  }
}

/**
 * Suspend/unsuspend admin
 */
export async function suspendAdmin(
  adminId: string,
  reason: string,
  actorId: string
): Promise<SR<any>> {
  try {
    const admin = await Admin.findById(adminId);
    if (!admin) return { status: false, error: "Admin not found" };

    // Toggle suspension
    const newStatus = admin.status === 2 ? 1 : 2; // 1=active, 2=suspended
    const action = newStatus === 2 ? "suspended" : "unsuspended";

    admin.status = newStatus;

    if (newStatus === 2) {
      admin.suspendedBy = actorId as any;
      admin.suspendedAt = Date.now();
      admin.suspendedReason = reason;
    }

    admin.updatedAt = Date.now();
    await admin.save();

    // Log action
    await AuditLog.create({
      actor: actorId,
      action: newStatus === 2 ? 4 : 5, // 4=suspend, 5=unsuspend
      actionLabel: `${action} admin`,
      TT: 5, // Admin type
      TID: adminId,
      targetLabel: `${admin.name} (${admin.email})`,
      reason,
    });

    return { status: true, data: admin };
  } catch (error) {
    logger.error("Suspend admin error:", error);
    return { status: false, error: "Error suspending admin" };
  }
}

/**
 * Delete admin (soft delete - status = 3)
 */
export async function deleteAdmin(
  adminId: string,
  actorId: string
): Promise<SR<void>> {
  try {
    const admin = await Admin.findById(adminId);
    if (!admin) return { status: false, error: "Admin not found" };

    // Check if trying to delete yourself
    if (adminId === actorId) {
      return { status: false, error: "Cannot delete your own account" };
    }

    // Soft delete
    admin.status = 3; // Deleted
    admin.updatedAt = Date.now();
    await admin.save();

    // Log action
    await AuditLog.create({
      actor: actorId,
      action: 3, // Delete
      actionLabel: `deleted admin`,
      TT: 5, // Admin type
      TID: adminId,
      targetLabel: `${admin.name} (${admin.email})`,
    });

    return { status: true };
  } catch (error) {
    logger.error("Delete admin error:", error);
    return { status: false, error: "Error deleting admin" };
  }
}

// ============================================
// CLIENT MANAGEMENT SERVICES
// ============================================

/**
 * Get all clients with pagination and filters
 */
export async function getClients(filters: {
  page: number;
  limit: number;
  status?: number;
  region?: number;
}): Promise<SR<any>> {
  try {
    const { page, limit, status, region } = filters;
    const skip = (page - 1) * limit;

    // Build query
    const query: any = {};
    if (status) query.status = status;

    // Get clients
    const clients = await Client.find(query)
      .select("-password")
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    // Get total count for pagination
    const total = await Client.countDocuments(query);

    // Get resumes for region filtering (if needed)
    let filteredClients = clients;
    if (region) {
      const clientIds = clients.map((c: any) => c._id);
      const resumes = await Resume.find({
        CID: { $in: clientIds },
        region,
      }).select("CID");

      const validClientIds = new Set(resumes.map((r: any) => r.CID.toString()));
      filteredClients = clients.filter((c: any) =>
        validClientIds.has(c._id.toString())
      );
    }

    return {
      status: true,
      data: {
        clients: filteredClients,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("Get clients error:", error);
    return { status: false, error: "Error fetching clients" };
  }
}

/**
 * Get single client details with resume
 */
export async function getClient(clientId: string): Promise<SR<any>> {
  try {
    const client = await Client.findById(clientId).select("-password");
    if (!client) return { status: false, error: "Client not found" };

    const resume = await Resume.findOne({ CID: clientId });

    return { status: true, data: { client, resume } };
  } catch (error) {
    logger.error("Get client error:", error);
    return { status: false, error: "Error fetching client" };
  }
}

/**
 * Suspend/unsuspend client account
 */
export async function suspendClient(
  clientId: string,
  reason: string,
  adminId: string
): Promise<SR<any>> {
  try {
    const client = await Client.findById(clientId);
    if (!client) return { status: false, error: "Client not found" };

    // Toggle suspension: 2=verified, 3=suspended
    const newStatus = client.status === 3 ? 2 : 3;
    const action = newStatus === 3 ? "suspended" : "unsuspended";

    client.status = newStatus;
    client.updatedAt = Date.now();
    await client.save();

    // Log action
    await AuditLog.create({
      actor: adminId,
      action: newStatus === 3 ? 4 : 5, // 4=suspend, 5=unsuspend
      actionLabel: `${action} client`,
      TT: 1, // Client type
      TID: clientId,
      targetLabel: `${client.username}`,
      reason,
    });

    return { status: true, data: client };
  } catch (error) {
    logger.error("Suspend client error:", error);
    return { status: false, error: "Error suspending client" };
  }
}

/**
 * Delete client account (creates termination request)
 */
export async function deleteClient(
  clientId: string,
  reason: string,
  adminId: string
): Promise<SR<void>> {
  try {
    const client = await Client.findById(clientId);
    if (!client) return { status: false, error: "Client not found" };

    // Create termination request
    const termination = await Termination.create({
      userId: clientId,
      userType: 1, // Client
      reason,
      requestedBy: adminId,
      status: 2, // Under review
      processedBy: adminId,
      processedAt: Date.now(),
      scheduledDeletion: Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days
    });

    // Soft delete immediately
    client.status = 4; // Deleted
    client.updatedAt = Date.now();
    await client.save();

    // Log action
    await AuditLog.create({
      actor: adminId,
      action: 3, // Delete
      actionLabel: `scheduled client deletion`,
      TT: 1, // Client type
      TID: clientId,
      targetLabel: `${client.username}`,
      reason,
    });

    return { status: true };
  } catch (error) {
    logger.error("Delete client error:", error);
    return { status: false, error: "Error deleting client" };
  }
}

/**
 * Get all businesses with pagination and filters
 */
export async function getBusinesses(filters: {
  page: number;
  limit: number;
  status?: number;
  region?: number;
  industry?: number;
}): Promise<SR<any>> {
  try {
    const { page, limit, status, region, industry } = filters;
    const skip = (page - 1) * limit;

    // Build query
    const query: any = {};
    if (status) query.status = status;
    if (region) query.region = region;
    if (industry) query.industry = industry;

    const businesses = await Business.find(query)
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await Business.countDocuments(query);

    return {
      status: true,
      data: {
        businesses,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("Get businesses error:", error);
    return { status: false, error: "Error fetching businesses" };
  }
}

/**
 * Get single business details
 */
export async function getBusiness(businessId: string): Promise<SR<any>> {
  try {
    const business = await Business.findById(businessId).populate(
      "owner",
      "name email"
    );

    if (!business) return { status: false, error: "Business not found" };

    // Get wallet info
    const wallet = await Wallet.findOne({ BID: businessId });

    return { status: true, data: { business, wallet } };
  } catch (error) {
    logger.error("Get business error:", error);
    return { status: false, error: "Error fetching business" };
  }
}

/**
 * Verify business (manual verification)
 */
export async function verifyBusiness(
  businessId: string,
  adminId: string
): Promise<SR<any>> {
  try {
    const business = await Business.findById(businessId);
    if (!business) return { status: false, error: "Business not found" };

    business.status = 2; // Verified
    business.verifiedVia = 3; // Manual validation
    business.updatedAt = Date.now();
    await business.save();

    // Log action
    await AuditLog.create({
      actor: adminId,
      action: 6, // Verify
      actionLabel: `verified business`,
      TT: 2, // Business type
      TID: businessId,
      targetLabel: `${business.name} (TIN: ${business.tin})`,
    });

    return { status: true, data: business };
  } catch (error) {
    logger.error("Verify business error:", error);
    return { status: false, error: "Error verifying business" };
  }
}

/**
 * Suspend/unsuspend business
 */
export async function suspendBusiness(
  businessId: string,
  reason: string,
  adminId: string
): Promise<SR<any>> {
  try {
    const business = await Business.findById(businessId);
    if (!business) return { status: false, error: "Business not found" };

    // Toggle: 2=verified, 3=suspended
    const newStatus = business.status === 3 ? 2 : 3;
    const action = newStatus === 3 ? "suspended" : "unsuspended";

    business.status = newStatus;
    business.updatedAt = Date.now();
    await business.save();

    // Log action
    await AuditLog.create({
      actor: adminId,
      action: newStatus === 3 ? 4 : 5,
      actionLabel: `${action} business`,
      TT: 2,
      TID: businessId,
      targetLabel: `${business.name} (TIN: ${business.tin})`,
      reason,
    });

    return { status: true, data: business };
  } catch (error) {
    logger.error("Suspend business error:", error);
    return { status: false, error: "Error suspending business" };
  }
}

/**
 * Delete business (creates termination request)
 */
export async function deleteBusiness(
  businessId: string,
  reason: string,
  adminId: string
): Promise<SR<void>> {
  try {
    const business = await Business.findById(businessId);
    if (!business) return { status: false, error: "Business not found" };

    // Create termination request
    await Termination.create({
      userId: businessId,
      userType: 2, // Business
      reason,
      requestedBy: adminId,
      status: 2,
      processedBy: adminId,
      processedAt: Date.now(),
      scheduledDeletion: Date.now() + 30 * 24 * 60 * 60 * 1000,
    });

    // Soft delete
    business.status = 4;
    business.updatedAt = Date.now();
    await business.save();

    // Log action
    await AuditLog.create({
      actor: adminId,
      action: 3,
      actionLabel: `scheduled business deletion`,
      TT: 2,
      TID: businessId,
      targetLabel: `${business.name} (TIN: ${business.tin})`,
      reason,
    });

    return { status: true };
  } catch (error) {
    logger.error("Delete business error:", error);
    return { status: false, error: "Error deleting business" };
  }
}
/**
 * Get all job posts with filters
 */
export async function getJobs(filters: {
  page: number;
  limit: number;
  status?: number;
  visibility?: number;
}): Promise<SR<any>> {
  try {
    const { page, limit, status, visibility } = filters;
    const skip = (page - 1) * limit;

    const query: any = {};
    if (status) query.status = status;
    if (visibility) query.visibility = visibility;

    const jobs = await Post.find(query)
      .populate("BID", "name tin")
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await Post.countDocuments(query);

    return {
      status: true,
      data: {
        jobs,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("Get jobs error:", error);
    return { status: false, error: "Error fetching jobs" };
  }
}

/**
 * Get single job post details
 */
export async function getJob(jobId: string): Promise<SR<any>> {
  try {
    const job = await Post.findById(jobId).populate("BID", "name tin logo");
    if (!job) return { status: false, error: "Job not found" };

    return { status: true, data: job };
  } catch (error) {
    logger.error("Get job error:", error);
    return { status: false, error: "Error fetching job" };
  }
}

/**
 * Approve job post (if requires manual approval)
 */
export async function approveJob(
  jobId: string,
  adminId: string
): Promise<SR<any>> {
  try {
    const job = await Post.findById(jobId);
    if (!job) return { status: false, error: "Job not found" };

    job.status = 2; // Open
    job.publishedAt = Date.now();
    job.updatedAt = Date.now();
    await job.save();

    // Log action
    await AuditLog.create({
      actor: adminId,
      action: 8, // Approve
      actionLabel: `approved job post`,
      TT: 3, // Job type
      TID: jobId,
      targetLabel: `${job.title}`,
    });

    return { status: true, data: job };
  } catch (error) {
    logger.error("Approve job error:", error);
    return { status: false, error: "Error approving job" };
  }
}

/**
 * Reject job post
 */
export async function rejectJob(
  jobId: string,
  reason: string,
  adminId: string
): Promise<SR<any>> {
  try {
    const job = await Post.findById(jobId);
    if (!job) return { status: false, error: "Job not found" };

    job.status = 3; // Closed/Rejected
    job.closedAt = Date.now();
    job.updatedAt = Date.now();
    await job.save();

    // Log action
    await AuditLog.create({
      actor: adminId,
      action: 7, // Reject
      actionLabel: `rejected job post`,
      TT: 3,
      TID: jobId,
      targetLabel: `${job.title}`,
      reason,
    });

    return { status: true, data: job };
  } catch (error) {
    logger.error("Reject job error:", error);
    return { status: false, error: "Error rejecting job" };
  }
}

/**
 * Delete job post
 */
export async function deleteJob(
  jobId: string,
  reason: string,
  adminId: string
): Promise<SR<void>> {
  try {
    const job = await Post.findByIdAndDelete(jobId);
    if (!job) return { status: false, error: "Job not found" };

    // Log action
    await AuditLog.create({
      actor: adminId,
      action: 3, // Delete
      actionLabel: `deleted job post`,
      TT: 3,
      TID: jobId,
      targetLabel: `${job.title}`,
      reason,
    });

    return { status: true };
  } catch (error) {
    logger.error("Delete job error:", error);
    return { status: false, error: "Error deleting job" };
  }
}

// ============================================
// REPORT MANAGEMENT SERVICES
// ============================================

/**
 * Get all reports with filters
 */
export async function getReports(filters: {
  page: number;
  limit: number;
  status?: number;
  severity?: number;
  type?: number;
}): Promise<SR<any>> {
  try {
    const { page, limit, status, severity, type } = filters;
    const skip = (page - 1) * limit;

    const query: any = {};
    if (status) query.status = status;
    if (severity) query.severity = severity;
    if (type) query.TT = type;

    const reports = await Report.find(query)
      .populate("reviewer", "name email")
      .skip(skip)
      .limit(limit)
      .sort({ severity: -1, createdAt: -1 }); // High severity first

    const total = await Report.countDocuments(query);

    return {
      status: true,
      data: {
        reports,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("Get reports error:", error);
    return { status: false, error: "Error fetching reports" };
  }
}

/**
 * Get single report details
 */
export async function getReport(reportId: string): Promise<SR<any>> {
  try {
    const report = await Report.findById(reportId).populate(
      "reviewer",
      "name email"
    );

    if (!report) return { status: false, error: "Report not found" };

    return { status: true, data: report };
  } catch (error) {
    logger.error("Get report error:", error);
    return { status: false, error: "Error fetching report" };
  }
}

/**
 * Process report (assign to admin for review)
 */
export async function processReport(
  reportId: string,
  adminId: string
): Promise<SR<any>> {
  try {
    const report = await Report.findById(reportId);
    if (!report) return { status: false, error: "Report not found" };

    report.status = 2; // Under review
    report.reviewer = adminId as any;
    report.reviewedAt = Date.now();
    report.updatedAt = Date.now();
    await report.save();

    // Log action
    await AuditLog.create({
      actor: adminId,
      action: 2, // Update
      actionLabel: `started reviewing report`,
      TT: 6, // Report type
      TID: reportId,
    });

    return { status: true, data: report };
  } catch (error) {
    logger.error("Process report error:", error);
    return { status: false, error: "Error processing report" };
  }
}

/**
 * Resolve report (take action)
 */
export async function resolveReport(
  reportId: string,
  action: number,
  actionDetails: string,
  reviewNotes: string,
  adminId: string
): Promise<SR<any>> {
  try {
    const report = await Report.findById(reportId);
    if (!report) return { status: false, error: "Report not found" };

    report.status = 3; // Resolved
    report.action = action;
    report.actionDetails = actionDetails;
    report.reviewNotes = reviewNotes;
    report.reviewer = adminId as any;
    report.reviewedAt = Date.now();
    report.updatedAt = Date.now();
    await report.save();

    // Log action
    await AuditLog.create({
      actor: adminId,
      action: 2, // Update
      actionLabel: `resolved report with action: ${actionDetails}`,
      TT: 6,
      TID: reportId,
      details: reviewNotes,
    });

    return { status: true, data: report };
  } catch (error) {
    logger.error("Resolve report error:", error);
    return { status: false, error: "Error resolving report" };
  }
}

/**
 * Dismiss report (no action needed)
 */
export async function dismissReport(
  reportId: string,
  reviewNotes: string,
  adminId: string
): Promise<SR<any>> {
  try {
    const report = await Report.findById(reportId);
    if (!report) return { status: false, error: "Report not found" };

    report.status = 4; // Dismissed
    report.action = 1; // No action
    report.reviewNotes = reviewNotes;
    report.reviewer = adminId as any;
    report.reviewedAt = Date.now();
    report.updatedAt = Date.now();
    await report.save();

    // Log action
    await AuditLog.create({
      actor: adminId,
      action: 2,
      actionLabel: `dismissed report`,
      TT: 6,
      TID: reportId,
      details: reviewNotes,
    });

    return { status: true, data: report };
  } catch (error) {
    logger.error("Dismiss report error:", error);
    return { status: false, error: "Error dismissing report" };
  }
}

// ============================================
// PROMO CODE SERVICES
// ============================================

/**
 * Create promo code
 */
export async function createPromo(payload: any): Promise<SR<any>> {
  try {
    const {
      code,
      description,
      DV,
      discountType,
      maxUses,
      usesPerBusiness,
      validFrom,
      VU,
      targetIndustries,
      targetRegions,
      minPurchase,
      createdBy,
    } = payload;

    // Check if code already exists
    const existing = await PromoCode.exists({ code: code.toUpperCase() });
    if (existing) {
      return { status: false, error: "Promo code already exists" };
    }

    const promo = await PromoCode.create({
      code: code.toUpperCase(),
      description,
      DV,
      discountType,
      maxUses,
      usesPerBusiness,
      validFrom,
      VU,
      targetIndustries,
      targetRegions,
      minPurchase,
      createdBy,
    });

    // Log action
    await AuditLog.create({
      actor: createdBy,
      action: 1, // Create
      actionLabel: `created promo code: ${code}`,
      TT: 7, // Promo type
      TID: promo._id,
      targetLabel: code.toUpperCase(),
    });

    return { status: true, data: promo };
  } catch (error) {
    logger.error("Create promo error:", error);
    return { status: false, error: "Error creating promo code" };
  }
}

/**
 * Get all promo codes
 */
export async function getPromos(activeOnly?: boolean): Promise<SR<any>> {
  try {
    const query: any = {};

    if (activeOnly !== undefined) {
      query.active = activeOnly;
      if (activeOnly) {
        query.VU = { $gt: Date.now() }; // Not expired
      }
    }

    const promos = await PromoCode.find(query)
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    return { status: true, data: promos };
  } catch (error) {
    logger.error("Get promos error:", error);
    return { status: false, error: "Error fetching promo codes" };
  }
}

/**
 * Update promo code
 */
export async function updatePromo(
  promoId: string,
  updates: any
): Promise<SR<any>> {
  try {
    const promo = await PromoCode.findByIdAndUpdate(
      promoId,
      { ...updates, updatedAt: Date.now() },
      { new: true }
    );

    if (!promo) return { status: false, error: "Promo code not found" };

    return { status: true, data: promo };
  } catch (error) {
    logger.error("Update promo error:", error);
    return { status: false, error: "Error updating promo code" };
  }
}

/**
 * Deactivate promo code
 */
export async function deactivatePromo(
  promoId: string,
  adminId: string
): Promise<SR<any>> {
  try {
    const promo = await PromoCode.findById(promoId);
    if (!promo) return { status: false, error: "Promo code not found" };

    promo.active = false;
    promo.deactivatedAt = Date.now();
    promo.deactivatedBy = adminId as any;
    promo.updatedAt = Date.now();
    await promo.save();

    // Log action
    await AuditLog.create({
      actor: adminId,
      action: 2, // Update
      actionLabel: `deactivated promo code: ${promo.code}`,
      TT: 7,
      TID: promoId,
      targetLabel: promo.code,
    });

    return { status: true, data: promo };
  } catch (error) {
    logger.error("Deactivate promo error:", error);
    return { status: false, error: "Error deactivating promo code" };
  }
}

/**
 * Get promo code usage stats
 */
export async function getPromoUsage(promoId: string): Promise<SR<any>> {
  try {
    const promo = await PromoCode.findById(promoId);
    if (!promo) return { status: false, error: "Promo code not found" };

    const usage = await PromoUsage.find({ promoId })
      .populate("BID", "name tin")
      .sort({ usedAt: -1 });

    // Calculate stats
    const totalSavings = usage.reduce(
      (sum, u) => sum + (u.discountAmount || 0),
      0
    );

    return {
      status: true,
      data: {
        promo,
        usage,
        stats: {
          totalUses: usage.length,
          totalSavings,
          uniqueBusinesses: new Set(usage.map((u) => u.BID.toString())).size,
        },
      },
    };
  } catch (error) {
    logger.error("Get promo usage error:", error);
    return { status: false, error: "Error fetching promo usage" };
  }
}

// ============================================
// TERMINATION REQUEST SERVICES
// ============================================

/**
 * Get all termination requests
 */
export async function getTerminations(status?: number): Promise<SR<any>> {
  try {
    const query: any = {};
    if (status) query.status = status;

    const terminations = await Termination.find(query)
      .populate("requestedBy", "name email")
      .populate("processedBy", "name email")
      .sort({ createdAt: -1 });

    return { status: true, data: terminations };
  } catch (error) {
    logger.error("Get terminations error:", error);
    return { status: false, error: "Error fetching termination requests" };
  }
}

/**
 * Process termination request (approve/reject)
 */
export async function processTermination(
  terminationId: string,
  approve: boolean,
  notes: string,
  adminId: string
): Promise<SR<any>> {
  try {
    const termination = await Termination.findById(terminationId);
    if (!termination) {
      return { status: false, error: "Termination request not found" };
    }

    if (approve) {
      termination.status = 3; // Approved
      termination.processedBy = adminId as any;
      termination.processedAt = Date.now();
      termination.processingNotes = notes;
      termination.scheduledDeletion = Date.now() + 30 * 24 * 60 * 60 * 1000;

      // Mark user as deleted in their respective collection
      if (termination.userType === 1) {
        await Client.findByIdAndUpdate(termination.userId, { status: 4 });
      } else if (termination.userType === 2) {
        await Business.findByIdAndUpdate(termination.userId, { status: 4 });
      }
    } else {
      termination.status = 4; // Rejected
      termination.processedBy = adminId as any;
      termination.processedAt = Date.now();
      termination.rejectionReason = notes;
    }

    termination.updatedAt = Date.now();
    await termination.save();

    // Log action
    await AuditLog.create({
      actor: adminId,
      action: approve ? 8 : 7, // Approve/Reject
      actionLabel: `${approve ? "approved" : "rejected"} termination request`,
      TT: 4, // Termination type
      TID: terminationId,
      details: notes,
    });

    return { status: true, data: termination };
  } catch (error) {
    logger.error("Process termination error:", error);
    return { status: false, error: "Error processing termination" };
  }
}

// ============================================
// ANALYTICS & DASHBOARD SERVICES
// ============================================

/**
 * Get admin dashboard overview
 */
export async function getDashboard(): Promise<SR<any>> {
  try {
    const now = Date.now();
    const monthAgo = now - 30 * 24 * 60 * 60 * 1000;

    // Quick stats
    const [
      totalClients,
      totalBusinesses,
      activeJobs,
      pendingReports,
      newClientsMonth,
      newBusinessesMonth,
    ] = await Promise.all([
      Client.countDocuments({ status: { $in: [1, 2] } }),
      Business.countDocuments({ status: { $in: [1, 2] } }),
      Post.countDocuments({ status: 2 }),
      Report.countDocuments({ status: 1 }),
      Client.countDocuments({ createdAt: { $gte: monthAgo } }),
      Business.countDocuments({ createdAt: { $gte: monthAgo } }),
    ]);

    return {
      status: true,
      data: {
        overview: {
          totalClients,
          totalBusinesses,
          activeJobs,
          pendingReports,
        },
        growth: {
          newClientsMonth,
          newBusinessesMonth,
        },
      },
    };
  } catch (error) {
    logger.error("Get dashboard error:", error);
    return { status: false, error: "Error fetching dashboard" };
  }
}

/**
 * Get system stats for a period
 */
export async function getSystemStats(days: number): Promise<SR<any>> {
  try {
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;

    const [activeUsers, activeBusinesses, jobPosts, transactions] =
      await Promise.all([
        Client.countDocuments({ lastLogin: { $gte: cutoff } }),
        Business.countDocuments({ updatedAt: { $gte: cutoff } }),
        Post.countDocuments({ createdAt: { $gte: cutoff } }),
        Transaction.find({ createdAt: { $gte: cutoff } }),
      ]);

    // Calculate revenue
    const revenue = transactions
      .filter((t: any) => t.status === 2) // Completed only
      .reduce((sum: number, t: any) => sum + t.amount, 0);

    return {
      status: true,
      data: {
        period: days,
        activeUsers,
        activeBusinesses,
        jobPosts,
        revenue,
      },
    };
  } catch (error) {
    logger.error("Get system stats error:", error);
    return { status: false, error: "Error fetching system stats" };
  }
}

/**
 * Get user growth stats
 */
export async function getUserStats(days: number): Promise<SR<any>> {
  try {
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;

    const [newClients, newBusinesses, suspendedClients, suspendedBusinesses] =
      await Promise.all([
        Client.countDocuments({ createdAt: { $gte: cutoff } }),
        Business.countDocuments({ createdAt: { $gte: cutoff } }),
        Client.countDocuments({ status: 3, updatedAt: { $gte: cutoff } }),
        Business.countDocuments({ status: 3, updatedAt: { $gte: cutoff } }),
      ]);

    return {
      status: true,
      data: {
        period: days,
        newClients,
        newBusinesses,
        suspendedClients,
        suspendedBusinesses,
      },
    };
  } catch (error) {
    logger.error("Get user stats error:", error);
    return { status: false, error: "Error fetching user stats" };
  }
}

/**
 * Get revenue stats
 */
export async function getRevenueStats(days: number): Promise<SR<any>> {
  try {
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;

    const transactions = await Transaction.find({
      createdAt: { $gte: cutoff },
      status: 2, // Completed
    });

    const revenue = transactions.reduce(
      (sum: number, t: any) => sum + t.amount,
      0
    );
    const subscriptionRevenue = transactions
      .filter((t: any) => t.ChargeType === 1)
      .reduce((sum: number, t: any) => sum + t.amount, 0);

    const adRevenue = transactions
      .filter((t: any) => t.ChargeType === 2)
      .reduce((sum: number, t: any) => sum + t.amount, 0);

    return {
      status: true,
      data: {
        period: days,
        totalRevenue: revenue,
        subscriptionRevenue,
        adRevenue,
        transactionCount: transactions.length,
      },
    };
  } catch (error) {
    logger.error("Get revenue stats error:", error);
    return { status: false, error: "Error fetching revenue stats" };
  }
}

// ============================================
// AUDIT LOG SERVICES
// ============================================

/**
 * Get audit logs with filters
 */
export async function getAuditLogs(filters: {
  page: number;
  limit: number;
  action?: number;
  targetType?: number;
  actorId?: string;
}): Promise<SR<any>> {
  try {
    const { page, limit, action, targetType, actorId } = filters;
    const skip = (page - 1) * limit;

    const query: any = {};
    if (action) query.action = action;
    if (targetType) query.TT = targetType;
    if (actorId) query.actor = actorId;

    const logs = await AuditLog.find(query)
      .populate("actor", "name email")
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await AuditLog.countDocuments(query);

    return {
      status: true,
      data: {
        logs,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("Get audit logs error:", error);
    return { status: false, error: "Error fetching audit logs" };
  }
}

/**
 * Get specific admin's activity
 */
export async function getAdminActivity(
  adminId: string,
  limit: number
): Promise<SR<any>> {
  try {
    const logs = await AuditLog.find({ actor: adminId })
      .limit(limit)
      .sort({ createdAt: -1 });

    return { status: true, data: logs };
  } catch (error) {
    logger.error("Get admin activity error:", error);
    return { status: false, error: "Error fetching admin activity" };
  }
}

// ============================================
// ANNOUNCEMENT SERVICES
// ============================================

/**
 * Create announcement
 */
export async function createAnnouncement(payload: any): Promise<SR<any>> {
  try {
    const announcement = await Announcement.create(payload);

    // Log action
    await AuditLog.create({
      actor: payload.createdBy,
      action: 1, // Create
      actionLabel: `created announcement: ${payload.title}`,
      TT: 8, // Announcement type (you may need to add this)
      TID: announcement._id,
      targetLabel: payload.title,
    });

    return { status: true, data: announcement };
  } catch (error) {
    logger.error("Create announcement error:", error);
    return { status: false, error: "Error creating announcement" };
  }
}

/**
 * Get all announcements
 */
export async function getAnnouncements(status?: number): Promise<SR<any>> {
  try {
    const query: any = {};
    if (status) query.status = status;

    const announcements = await Announcement.find(query)
      .populate("createdBy", "name email")
      .sort({ publishAt: -1 });

    return { status: true, data: announcements };
  } catch (error) {
    logger.error("Get announcements error:", error);
    return { status: false, error: "Error fetching announcements" };
  }
}

/**
 * Update announcement
 */
export async function updateAnnouncement(
  announcementId: string,
  updates: any
): Promise<SR<any>> {
  try {
    const announcement = await Announcement.findByIdAndUpdate(
      announcementId,
      { ...updates, updatedAt: Date.now() },
      { new: true }
    );

    if (!announcement) {
      return { status: false, error: "Announcement not found" };
    }

    return { status: true, data: announcement };
  } catch (error) {
    logger.error("Update announcement error:", error);
    return { status: false, error: "Error updating announcement" };
  }
}

/**
 * Delete announcement
 */
export async function deleteAnnouncement(
  announcementId: string
): Promise<SR<void>> {
  try {
    const announcement = await Announcement.findByIdAndDelete(announcementId);
    if (!announcement) {
      return { status: false, error: "Announcement not found" };
    }

    return { status: true };
  } catch (error) {
    logger.error("Delete announcement error:", error);
    return { status: false, error: "Error deleting announcement" };
  }
}
