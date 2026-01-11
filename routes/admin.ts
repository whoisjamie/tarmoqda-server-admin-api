import { Router } from "express";
import {
  badRequest,
  check,
  serverError,
  success,
  type Auth,
} from "../middlewares";
import {
  // Admin IAM
  getAdmins,
  getAdmin,
  inviteAdmin,
  getInvites,
  cancelInvite,
  updateAdmin,
  updatePermissions,
  suspendAdmin,
  deleteAdmin,
  
  // User Management
  getClients,
  getClient,
  suspendClient,
  deleteClient,
  
  // Business Management
  getBusinesses,
  getBusiness,
  verifyBusiness,
  suspendBusiness,
  deleteBusiness,
  
  // Job Management
  getJobs,
  getJob,
  approveJob,
  rejectJob,
  deleteJob,
  
  // Report Management
  getReports,
  getReport,
  processReport,
  resolveReport,
  dismissReport,
  
  // Promo Management
  createPromo,
  getPromos,
  updatePromo,
  deactivatePromo,
  getPromoUsage,
  
  // Termination Requests
  getTerminations,
  processTermination,
  
  // Analytics
  getDashboard,
  getSystemStats,
  getUserStats,
  getRevenueStats,
  
  // Audit Logs
  getAuditLogs,
  getAdminActivity,
  
  // Announcements
  createAnnouncement,
  getAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
} from "../services/admin";

const router = Router();

// ============================================
// ADMIN IAM (Identity & Access Management)
// ============================================

// Get all admins (requires admin permission)
router.get("/admins", check, async (req: Auth, res) => {
  try {
    const result = await getAdmins();
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching admins", error);
  }
});

// Get single admin details
router.get("/admins/me", check, async (req: Auth, res) => {
  try {
    const adminId = req.user?.id;
    if (!adminId) return badRequest(res, "Admin ID missing");
    
    const result = await getAdmin(adminId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching admin", error);
  }
});

// Invite new admin (requires admin.invite permission)
router.post("/admins/invite", check, async (req: Auth, res) => {
  try {
    const { email, role, permissions } = req.body;
    const inviterId = req.user?.id;
    
    if (!email || !role || !inviterId) {
      return badRequest(res, "Missing required fields");
    }
    
    const result = await inviteAdmin(email, role, permissions, inviterId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error inviting admin", error);
  }
});

// Get all pending invites
router.get("/admins/invites", check, async (req: Auth, res) => {
  try {
    const result = await getInvites();
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching invites", error);
  }
});

// Cancel admin invite
router.delete("/admins/invite/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user?.id;
    
    if (!id || !adminId) return badRequest(res, "Missing required fields");
    
    const result = await cancelInvite(id, adminId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { message: "Invite cancelled" });
  } catch (error) {
    serverError(res, "Error cancelling invite", error);
  }
});

// Update admin profile
router.put("/admins/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const { name, bio, avatar, bg } = req.body;
    const actorId = req.user?.id;
    
    if (!id || !actorId) return badRequest(res, "Missing required fields");
    
    const result = await updateAdmin(id, { name, bio, avatar, bg }, actorId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error updating admin", error);
  }
});

// Update admin permissions
router.put("/admins/:id/permissions", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const { permissions } = req.body;
    const actorId = req.user?.id;
    
    if (!id || !permissions || !actorId) {
      return badRequest(res, "Missing required fields");
    }
    
    const result = await updatePermissions(id, permissions, actorId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error updating permissions", error);
  }
});

// Suspend/unsuspend admin
router.put("/admins/:id/suspend", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const actorId = req.user?.id;
    
    if (!id || !actorId) return badRequest(res, "Missing required fields");
    
    const result = await suspendAdmin(id, reason, actorId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error suspending admin", error);
  }
});

// Delete admin
router.delete("/admins/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const actorId = req.user?.id;
    
    if (!id || !actorId) return badRequest(res, "Missing required fields");
    
    const result = await deleteAdmin(id, actorId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { message: "Admin deleted" });
  } catch (error) {
    serverError(res, "Error deleting admin", error);
  }
});

// ============================================
// CLIENT MANAGEMENT
// ============================================

// Get all clients with filters
router.get("/clients", check, async (req: Auth, res) => {
  try {
    const { page = 1, limit = 20, status, region } = req.query;
    
    const result = await getClients({
      page: Number(page),
      limit: Number(limit),
      status: status ? Number(status) : undefined,
      region: region ? Number(region) : undefined,
    });
    
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching clients", error);
  }
});

// Get single client details
router.get("/clients/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    if (!id) return badRequest(res, "Client ID missing");
    
    const result = await getClient(id);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching client", error);
  }
});

// Suspend/unsuspend client
router.put("/clients/:id/suspend", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const adminId = req.user?.id;
    
    if (!id || !adminId) return badRequest(res, "Missing required fields");
    
    const result = await suspendClient(id, reason, adminId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error suspending client", error);
  }
});

// Delete client
router.delete("/clients/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const adminId = req.user?.id;
    
    if (!id || !adminId) return badRequest(res, "Missing required fields");
    
    const result = await deleteClient(id, reason, adminId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { message: "Client deletion scheduled" });
  } catch (error) {
    serverError(res, "Error deleting client", error);
  }
});

// ============================================
// BUSINESS MANAGEMENT
// ============================================

// Get all businesses with filters
router.get("/businesses", check, async (req: Auth, res) => {
  try {
    const { page = 1, limit = 20, status, region, industry } = req.query;
    
    const result = await getBusinesses({
      page: Number(page),
      limit: Number(limit),
      status: status ? Number(status) : undefined,
      region: region ? Number(region) : undefined,
      industry: industry ? Number(industry) : undefined,
    });
    
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching businesses", error);
  }
});

// Get single business details
router.get("/businesses/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    if (!id) return badRequest(res, "Business ID missing");
    
    const result = await getBusiness(id);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching business", error);
  }
});

// Verify business
router.put("/businesses/:id/verify", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user?.id;
    
    if (!id || !adminId) return badRequest(res, "Missing required fields");
    
    const result = await verifyBusiness(id, adminId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error verifying business", error);
  }
});

// Suspend/unsuspend business
router.put("/businesses/:id/suspend", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const adminId = req.user?.id;
    
    if (!id || !adminId) return badRequest(res, "Missing required fields");
    
    const result = await suspendBusiness(id, reason, adminId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error suspending business", error);
  }
});

// Delete business
router.delete("/businesses/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const adminId = req.user?.id;
    
    if (!id || !adminId) return badRequest(res, "Missing required fields");
    
    const result = await deleteBusiness(id, reason, adminId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { message: "Business deletion scheduled" });
  } catch (error) {
    serverError(res, "Error deleting business", error);
  }
});

// ============================================
// JOB POST MANAGEMENT
// ============================================

// Get all job posts with filters
router.get("/jobs", check, async (req: Auth, res) => {
  try {
    const { page = 1, limit = 20, status, visibility } = req.query;
    
    const result = await getJobs({
      page: Number(page),
      limit: Number(limit),
      status: status ? Number(status) : undefined,
      visibility: visibility ? Number(visibility) : undefined,
    });
    
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching jobs", error);
  }
});

// Get single job post details
router.get("/jobs/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    if (!id) return badRequest(res, "Job ID missing");
    
    const result = await getJob(id);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching job", error);
  }
});

// Approve job post
router.put("/jobs/:id/approve", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user?.id;
    
    if (!id || !adminId) return badRequest(res, "Missing required fields");
    
    const result = await approveJob(id, adminId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error approving job", error);
  }
});

// Reject job post
router.put("/jobs/:id/reject", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const adminId = req.user?.id;
    
    if (!id || !adminId) return badRequest(res, "Missing required fields");
    
    const result = await rejectJob(id, reason, adminId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error rejecting job", error);
  }
});

// Delete job post
router.delete("/jobs/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const adminId = req.user?.id;
    
    if (!id || !adminId) return badRequest(res, "Missing required fields");
    
    const result = await deleteJob(id, reason, adminId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { message: "Job post deleted" });
  } catch (error) {
    serverError(res, "Error deleting job", error);
  }
});

// ============================================
// REPORT MANAGEMENT
// ============================================

// Get all reports with filters
router.get("/reports", check, async (req: Auth, res) => {
  try {
    const { page = 1, limit = 20, status, severity, type } = req.query;
    
    const result = await getReports({
      page: Number(page),
      limit: Number(limit),
      status: status ? Number(status) : undefined,
      severity: severity ? Number(severity) : undefined,
      type: type ? Number(type) : undefined,
    });
    
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching reports", error);
  }
});

// Get single report details
router.get("/reports/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    if (!id) return badRequest(res, "Report ID missing");
    
    const result = await getReport(id);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching report", error);
  }
});

// Process report (assign to admin)
router.put("/reports/:id/process", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user?.id;
    
    if (!id || !adminId) return badRequest(res, "Missing required fields");
    
    const result = await processReport(id, adminId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error processing report", error);
  }
});

// Resolve report (take action)
router.put("/reports/:id/resolve", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const { action, actionDetails, reviewNotes } = req.body;
    const adminId = req.user?.id;
    
    if (!id || !action || !adminId) {
      return badRequest(res, "Missing required fields");
    }
    
    const result = await resolveReport(
      id,
      action,
      actionDetails,
      reviewNotes,
      adminId
    );
    
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error resolving report", error);
  }
});

// Dismiss report (no action needed)
router.put("/reports/:id/dismiss", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const { reviewNotes } = req.body;
    const adminId = req.user?.id;
    
    if (!id || !adminId) return badRequest(res, "Missing required fields");
    
    const result = await dismissReport(id, reviewNotes, adminId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error dismissing report", error);
  }
});

// ============================================
// PROMO CODE MANAGEMENT
// ============================================

// Create promo code
router.post("/promos", check, async (req: Auth, res) => {
  try {
    const payload = { ...req.body, createdBy: req.user?.id };
    
    const result = await createPromo(payload);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error creating promo code", error);
  }
});

// Get all promo codes
router.get("/promos", check, async (req: Auth, res) => {
  try {
    const { active } = req.query;
    
    const result = await getPromos(
      active !== undefined ? active === "true" : undefined
    );
    
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching promo codes", error);
  }
});

// Update promo code
router.put("/promos/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    if (!id) return badRequest(res, "Promo ID missing");
    
    const result = await updatePromo(id, updates);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error updating promo code", error);
  }
});

// Deactivate promo code
router.put("/promos/:id/deactivate", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user?.id;
    
    if (!id || !adminId) return badRequest(res, "Missing required fields");
    
    const result = await deactivatePromo(id, adminId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error deactivating promo code", error);
  }
});

// Get promo usage stats
router.get("/promos/:id/usage", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    if (!id) return badRequest(res, "Promo ID missing");
    
    const result = await getPromoUsage(id);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching promo usage", error);
  }
});

// ============================================
// TERMINATION REQUESTS
// ============================================

// Get all termination requests
router.get("/terminations", check, async (req: Auth, res) => {
  try {
    const { status } = req.query;
    
    const result = await getTerminations(
      status ? Number(status) : undefined
    );
    
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching terminations", error);
  }
});

// Process termination request (approve/reject)
router.put("/terminations/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const { approve, notes } = req.body;
    const adminId = req.user?.id;
    
    if (!id || approve === undefined || !adminId) {
      return badRequest(res, "Missing required fields");
    }
    
    const result = await processTermination(id, approve, notes, adminId);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error processing termination", error);
  }
});

// ============================================
// ANALYTICS & DASHBOARD
// ============================================

// Get admin dashboard overview
router.get("/dashboard", check, async (req: Auth, res) => {
  try {
    const result = await getDashboard();
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching dashboard", error);
  }
});

// Get system stats
router.get("/analytics/system", check, async (req: Auth, res) => {
  try {
    const { period = 30 } = req.query;
    
    const result = await getSystemStats(Number(period));
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching system stats", error);
  }
});

// Get user stats
router.get("/analytics/users", check, async (req: Auth, res) => {
  try {
    const { period = 30 } = req.query;
    
    const result = await getUserStats(Number(period));
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching user stats", error);
  }
});

// Get revenue stats
router.get("/analytics/revenue", check, async (req: Auth, res) => {
  try {
    const { period = 30 } = req.query;
    
    const result = await getRevenueStats(Number(period));
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching revenue stats", error);
  }
});

// ============================================
// AUDIT LOGS
// ============================================

// Get audit logs with filters
router.get("/audit", check, async (req: Auth, res) => {
  try {
    const { page = 1, limit = 50, action, targetType, actorId } = req.query;
    
    const result = await getAuditLogs({
      page: Number(page),
      limit: Number(limit),
      action: action ? Number(action) : undefined,
      targetType: targetType ? Number(targetType) : undefined,
      actorId: actorId as string | undefined,
    });
    
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching audit logs", error);
  }
});

// Get specific admin's activity
router.get("/audit/admin/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const { limit = 50 } = req.query;
    
    if (!id) return badRequest(res, "Admin ID missing");
    
    const result = await getAdminActivity(id, Number(limit));
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching admin activity", error);
  }
});

// ============================================
// ANNOUNCEMENTS
// ============================================

// Create announcement
router.post("/announcements", check, async (req: Auth, res) => {
  try {
    const payload = { ...req.body, createdBy: req.user?.id };
    
    const result = await createAnnouncement(payload);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error creating announcement", error);
  }
});

// Get all announcements
router.get("/announcements", check, async (req: Auth, res) => {
  try {
    const { status } = req.query;
    
    const result = await getAnnouncements(
      status ? Number(status) : undefined
    );
    
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching announcements", error);
  }
});

// Update announcement
router.put("/announcements/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    if (!id) return badRequest(res, "Announcement ID missing");
    
    const result = await updateAnnouncement(id, updates);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error updating announcement", error);
  }
});

// Delete announcement
router.delete("/announcements/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    if (!id) return badRequest(res, "Announcement ID missing");
    
    const result = await deleteAnnouncement(id);
    if (!result.status) return badRequest(res, result.error);
    
    return success(res, { message: "Announcement deleted" });
  } catch (error) {
    serverError(res, "Error deleting announcement", error);
  }
});

export default router;