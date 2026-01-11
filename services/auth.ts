import { password } from "bun";
import { Admin, AdminInvite, AuditLog } from "../models/Admin";
import {
  findit,
  logger,
  parseUserAgent,
  removeit,
  sendotpemail,
} from "../utils";
import type { SR } from "../types";

/**
 * Send password reset OTP to admin email
 */
export async function forgot(email: string): Promise<SR<void>> {
  try {
    const admin = await Admin.exists({ email });
    if (!admin) return { status: false, error: "Admin not found" };

    // Send OTP via email
    await sendotpemail(email);

    return { status: true };
  } catch (error) {
    logger.error("Forgot password error:", error);
    return { status: false, error: "Error sending OTP" };
  }
}

/**
 * Verify OTP for password reset or new device login
 */
export async function checkotp(email: string, otp: string): Promise<SR<void>> {
  try {
    // Check OTP from cache (Valkey/Redis)
    const storedOtp = await findit(email);
    if (!storedOtp) {
      return { status: false, error: "OTP expired or not found" };
    }

    if (otp !== storedOtp) {
      return { status: false, error: "Invalid OTP" };
    }

    // Mark admin as verified (for new device logins)
    await Admin.findOneAndUpdate({ email }, { status: 1 });

    return { status: true };
  } catch (error) {
    logger.error("OTP verification error:", error);
    return { status: false, error: "Error verifying OTP" };
  }
}

/**
 * Check if email is available for registration
 */
export async function checkemail(email: string): Promise<SR<void>> {
  try {
    const exists = await Admin.exists({ email });
    if (exists) return { status: false, error: "Email already in use" };

    return { status: true };
  } catch (error) {
    logger.error("Email check error:", error);
    return { status: false, error: "Error checking email" };
  }
}

/**
 * Resend OTP to admin email
 */
export async function resend(email: string): Promise<SR<void>> {
  try {
    // Remove old OTP from cache
    await removeit(email);

    // Send new OTP
    await sendotpemail(email);

    return { status: true };
  } catch (error) {
    logger.error("Resend OTP error:", error);
    return { status: false, error: "Error resending OTP" };
  }
}

/**
 * Change/reset admin password
 */
export async function changepassword(
  newPassword: string,
  email: string,
  did: string
): Promise<SR<void>> {
  try {
    // Hash new password
    const hashed = await password.hash(newPassword, {
      algorithm: "bcrypt",
      cost: 10,
    });

    const admin = await Admin.findOne({ email });
    if (!admin) return { status: false, error: "Admin not found" };

    // Update password and tracking
    admin.password = hashed;
    admin.lastPasswordChange = Date.now();
    admin.updatedAt = Date.now();
    await admin.save();

    // Log password change in audit
    await AuditLog.create({
      actor: admin._id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: 2, // Update action
      actionLabel: "changed password",
      TT: 5, // Admin type
      TID: admin._id,
      targetLabel: `${admin.name} (${admin.email})`,
    });

    return { status: true };
  } catch (error) {
    logger.error("Password change error:", error);
    return { status: false, error: "Error changing password" };
  }
}

/**
 * Register first super admin (bootstrap)
 * Only works if no admins exist in the system
 */
export async function signupadmin(
  email: string,
  name: string,
  pass: string,
  did: string
): Promise<SR<void>> {
  try {
    // Check if any admins exist
    const adminCount = await Admin.countDocuments();
    if (adminCount > 0) {
      return { status: false, error: "System already has admins" };
    }

    // Hash password
    const hashed = await password.hash(pass, {
      algorithm: "bcrypt",
      cost: 10,
    });

    // Create super admin with full permissions
    const admin = await Admin.create({
      email,
      name,
      password: hashed,
      role: 1, // Super Admin
      permissions: {
        clients: { view: true, edit: true, suspend: true, delete: true },
        businesses: {
          view: true,
          edit: true,
          verify: true,
          suspend: true,
          delete: true,
        },
        jobs: {
          view: true,
          edit: true,
          approve: true,
          reject: true,
          delete: true,
        },
        reports: { view: true, process: true, resolve: true, dismiss: true },
        analytics: { view: true, export: true },
        system: {
          promoCodes: true,
          advertisements: true,
          announcements: true,
          settings: true,
        },
        admins: { invite: true, edit: true, suspend: true, delete: true },
      },
    });

    // Send verification OTP
    await sendotpemail(email);

    // Log admin creation
    await AuditLog.create({
      actor: admin._id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: 1, // Create action
      actionLabel: "registered as super admin",
      TT: 5, // Admin type
      TID: admin._id,
      targetLabel: `${admin.name} (${admin.email})`,
    });

    return { status: true };
  } catch (error) {
    logger.error("Admin signup error:", error);
    return { status: false, error: "Error during registration" };
  }
}

/**
 * Register admin via invite link
 */
export async function inviteRegister(
  email: string,
  name: string,
  pass: string,
  did: string
): Promise<SR<void>> {
  try {
    // Find invite
    const invite = await AdminInvite.findOne({ email, status: 2 }); // Status 2 = accepted/verified
    if (!invite) {
      return { status: false, error: "Invalid or expired invite" };
    }

    // Hash password
    const hashed = await password.hash(pass, {
      algorithm: "bcrypt",
      cost: 10,
    });

    // Create admin with invite permissions
    const admin = await Admin.create({
      email,
      name,
      password: hashed,
      role: invite.role,
      permissions: invite.permissions,
      createdBy: invite.invitedBy,
    });

    // Update invite status
    invite.status = 2; // Accepted
    invite.acceptedAt = Date.now();
    await invite.save();

    // Send verification OTP
    await sendotpemail(email);

    // Log admin creation
    await AuditLog.create({
      actor: invite.invitedBy,
      action: 1, // Create action
      actionLabel: `invited new admin: ${name}`,
      TT: 5, // Admin type
      TID: admin._id,
      targetLabel: `${admin.name} (${admin.email})`,
    });

    return { status: true };
  } catch (error) {
    logger.error("Invite registration error:", error);
    return { status: false, error: "Error creating admin account" };
  }
}

/**
 * Admin sign in with multi-device tracking
 */
export async function signinadmin(
  email: string,
  pass: string,
  did: string,
  ua: string
): Promise<SR<any>> {
  try {
    const admin = await Admin.findOne({ email });
    if (!admin) return { status: false, error: "Invalid credentials" };

    // Check if admin is suspended
    if (admin.status === 2) {
      return { status: false, error: "Account suspended" };
    }

    // Verify password
    const match = await password.verify(pass, admin.password);
    if (!match) return { status: false, error: "Invalid credentials" };

    // Parse device info
    const deviceInfo = parseUserAgent(ua);
    const now = Date.now();

    // Check if device exists
    const existingDevice = admin.devices.find((d) => d.did === did);

    if (existingDevice) {
      // Known device - update last active
      existingDevice.lastActive = now;
      existingDevice.os = deviceInfo.os;
      existingDevice.DT = deviceInfo.type;

      admin.lastLogin = now;
      await admin.save();

      // Log successful login
      await AuditLog.create({
        actor: admin._id,
        actorEmail: admin.email,
        actorRole: admin.role,
        action: 2, // Update (login)
        actionLabel: "signed in",
        TT: 5, // Admin type
        TID: admin._id,
        targetLabel: `${admin.name} (${admin.email})`,
      });

      return { status: true, data: admin };
    } else {
      // New device - require OTP verification
      admin.devices.push({
        os: deviceInfo.os,
        DT: deviceInfo.type,
        did,
        lastActive: now,
      });

      admin.lastLogin = now;
      await admin.save();

      // Send OTP for new device verification
      await sendotpemail(email);

      // Return status 308 to indicate OTP required
      return { status: true }; // No data = OTP required
    }
  } catch (error) {
    logger.error("Admin signin error:", error);
    return { status: false, error: "Error during sign in" };
  }
}

/**
 * Verify invite token and return invite details
 */
export async function inviteCheck(token: string): Promise<SR<any>> {
  try {
    const invite = await AdminInvite.findOne({ token });
    if (!invite) return { status: false, error: "Invite not found" };

    // Check if already used
    if (invite.status === 2) {
      return { status: false, error: "Invite already used" };
    }

    // Check expiration
    if (invite.expiresAt < Date.now()) {
      invite.status = 3; // Expired
      await invite.save();
      return { status: false, error: "Invite expired" };
    }

    // Mark as accepted (ready for registration)
    invite.status = 2;
    await invite.save();

    return {
      status: true,
      data: { email: invite.email, role: invite.role },
    };
  } catch (error) {
    logger.error("Invite check error:", error);
    return { status: false, error: "Error verifying invite" };
  }
}
