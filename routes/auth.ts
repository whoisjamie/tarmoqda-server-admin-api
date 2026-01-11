import { Router } from "express";
import {
  badRequest,
  checkDID,
  refreshToken,
  removeCookie,
  serverError,
  setCookie,
  setDIDCookie,
  success,
  tempCheck,
} from "../middlewares";
import {
  checkemail,
  checkotp,
  forgot,
  resend,
  changepassword,
  signupadmin,
  signinadmin,
  inviteCheck,
  inviteRegister,
} from "../services/auth";

const router = Router();

// Forgot password - send OTP to admin email
router.post("/forgot", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return badRequest(res, "Email missing");

    const result = await forgot(email);
    if (!result.status) return badRequest(res, result.error);

    return success(res, { message: "OTP sent to email" });
  } catch (error) {
    serverError(res, "Error during forgot password", error);
  }
});

// Verify OTP for password reset
router.post("/otp/verify", async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return badRequest(res, "Email or OTP missing");

    const result = await checkotp(email, otp);
    if (!result.status) return badRequest(res, result.error);

    // Set temporary token for password reset
    const did = checkDID(req) || setDIDCookie(res);
    setCookie(res, email, did, 3); // Type 3 = temporary token

    return success(res, { message: "OTP verified" });
  } catch (error) {
    serverError(res, "Error verifying OTP", error);
  }
});

// Resend OTP
router.post("/otp/resend", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return badRequest(res, "Email missing");

    const result = await resend(email);
    if (!result.status) return badRequest(res, result.error);

    return success(res, { message: "OTP resent" });
  } catch (error) {
    serverError(res, "Error resending OTP", error);
  }
});

// Reset password (after OTP verification)
router.post("/password", async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) return badRequest(res, "Password missing");

    // Check temporary token
    const user = tempCheck(req); // user.id is email address
    if (!user.status || !user.id || !user.did) {
      return badRequest(res, user.error || "Invalid session");
    }

    const result = await changepassword(password, user.id, user.did);
    if (!result.status) return badRequest(res, result.error);

    // Clear temporary token
    removeCookie(res, false);

    return success(res, { message: "Password reset successful" });
  } catch (error) {
    serverError(res, "Error resetting password", error);
  }
});

// Register first super admin (only works if no admins exist)
router.post("/register", async (req, res) => {
  try {
    const { email, name, password } = req.body;
    const did = checkDID(req) || setDIDCookie(res);

    if (!email || !name || !password || !did) {
      return badRequest(res, "Missing required fields");
    }

    const result = await signupadmin(email, name, password, did);
    if (!result.status) return badRequest(res, result.error);

    return success(res, { message: "Admin registered successfully" });
  } catch (error) {
    serverError(res, "Error during registration", error);
  }
});

// Register via invite link
router.post("/invite/register", async (req, res) => {
  try {
    const { email, name, password } = req.body;
    const did = checkDID(req) || setDIDCookie(res);

    if (!email || !name || !password || !did) {
      return badRequest(res, "Missing required fields");
    }

    const result = await inviteRegister(email, name, password, did);
    if (!result.status) return badRequest(res, result.error);

    return success(res, { message: "Admin account created" });
  } catch (error) {
    serverError(res, "Error during invite registration", error);
  }
});

// Verify invite token
router.post("/invite", async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return badRequest(res, "Token missing");

    const result = await inviteCheck(token);
    if (!result.status) return badRequest(res, result.error);

    setDIDCookie(res);

    return success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error verifying invite", error);
  }
});

// Check email availability
router.get("/email/:email", async (req, res) => {
  try {
    const { email } = req.params;
    if (!email) return badRequest(res, "Email missing");

    const result = await checkemail(email);
    if (!result.status) return badRequest(res, result.error);

    return success(res, { message: "Email available" });
  } catch (error) {
    serverError(res, "Error checking email", error);
  }
});

// Sign in
router.post("/signin", async (req, res) => {
  try {
    const { email, password } = req.body;
    let did = checkDID(req);
    const ua = req.headers["user-agent"] || "";

    if (!did) did = setDIDCookie(res);

    // Clear any existing temporary tokens
    removeCookie(res, false);

    if (!email || !password || !did) {
      return badRequest(res, "Missing credentials");
    }

    const result = await signinadmin(email, password, did, ua);
    if (!result.status) return badRequest(res, result.error);

    // If new device, send OTP for verification (status 308)
    if (!result.data) {
      return success(res, { message: "OTP sent for verification" }, 308);
    }

    const adminId = result.data._id.toString();
    const role = result.data.role;

    // Type 4 = admin user
    setCookie(res, adminId, did, 4, role);

    return success(res, { message: "Sign in successful" });
  } catch (error) {
    serverError(res, "Error during sign in", error);
  }
});

// Check auth status
router.get("/check", (req, res) => {
  const access = req.cookies?.Access;
  if (!access) return res.status(401).json({ ok: false });
  return res.json({ ok: true });
});

// Refresh access token
router.post("/refresh", async (req, res) => {
  refreshToken(req, res);
});

// Sign out
router.post("/signout", (req, res) => {
  try {
    removeCookie(res, true);
    return success(res, { message: "Signed out successfully" });
  } catch (error) {
    serverError(res, "Signout error", error);
  }
});

export default router;
