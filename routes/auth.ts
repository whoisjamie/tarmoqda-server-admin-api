import { Router } from "express";
import { password } from "bun";
import {
  badRequest,
  parseUserAgent,
  removeCookie,
  serverError,
  setAuthCookies,
  setTempCookie,
  success,
} from "../utils/responder";
import { mockSms } from "../utils/sms";
import { generatePasscode } from "../utils/key_maker";
import { findPasscode, removePasscode } from "../middlewares/cache";
import { User, type IUser } from "../models/Client";
import { check, tempCheck, type Auth, type TR } from "../middlewares/auth";
const router = Router();

// first get user's phone number cuz our platform is phone number based not email ƒ
router.post("/signup/phone", async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      badRequest(res, "phone missing");
      return;
    }
    const check = await User.findOne({ phone });
    if (check) {
      badRequest(res, "user exist");
      return;
    }
    const otp = generatePasscode();
    mockSms(phone, otp);
    success(res);
  } catch (error) {
    serverError(res, "error while sign up", error);
  }
});
// forgot password route
router.post("/forgot", async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      badRequest(res, "phone missing");
      return;
    }
    const check = await User.findOne({ phone });
    if (!check) {
      badRequest(res, "user missing");
      return;
    }
    const otp = generatePasscode();
    mockSms(phone, otp);
    success(res);
  } catch (error) {
    serverError(res, "error while sign up", error);
  }
});

// otp which is versatile, can be used for both forgot password and signup phone validation
router.post("/otp", async (req, res) => {
  try {
    const { phone, otp } = req.body;

    const otpcode = Number(otp);
    const code = await findPasscode(phone);
    if (!code) {
      badRequest(res, "phone number does not match");
      return;
    }
    if (otpcode !== code) {
      badRequest(res, "otp mismatch");
      return;
    }
    const did = req.cookies.DID;
    setTempCookie(res, phone, did);
    success(res);
  } catch (error) {
    serverError(res, "error while otp", error);
  }
});

// resend the otp password
router.post("/otp/resend", async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      badRequest(res, "phone missing");
      return;
    }
    await removePasscode(phone);
    const otp = generatePasscode();
    mockSms(phone, otp);
    success(res);
  } catch (error) {
    serverError(res, "error while sign up", error);
  }
});

// reset password
router.put("/code", tempCheck, async (req: TR, res) => {
  try {
    const { code } = req.body;
    if (!code) {
      badRequest(res, "phone number does not match");
      return;
    }
    const hashed = await password.hash(code, { algorithm: "bcrypt", cost: 10 });
    const user = await User.findOneAndUpdate(
      { phone: req.user?.phone },
      { code: hashed },
      { new: true },
    );

    if (!user) {
      badRequest(res, "user missing");
      return;
    }
    setAuthCookies(res, user.phone, user.username);
    success(res);
  } catch (error) {
    serverError(res, "error while otp", error);
  }
});

// actual sign up after otp of the phone number,
router.post("/signup/detail", tempCheck, async (req: TR, res) => {
  try {
    const { first, last, psd, username } = req.body;
    if (!first || !last || !psd) {
      badRequest(res, "detail missing");
      return;
    }
    const hashed = await password.hash(psd, { algorithm: "bcrypt", cost: 10 });
    await User.create({
      phone: req.user?.phone,
      first,
      last,
      username,
      code: hashed,
    });

    success(res);
  } catch (error) {
    serverError(res, "error while sign up", error);
  }
});

// username availability check
router.post("/signup/username", async (req, res) => {
  try {
    const { username } = req.body;
    if (!username) {
      badRequest(res, "username missing");
      return;
    }
    const check = await User.findOne({ username });
    if (check) {
      badRequest(res, "username busy");
      return;
    }
    success(res);
  } catch (error) {
    serverError(res, "error while checking username", error);
  }
});

// sign in route
router.post("/signin", async (req, res) => {
  try {
    const { phone, psd } = req.body;
    if (!phone || !psd) {
      return badRequest(res, "phone missing");
    }

    const user = (await User.findOne({ phone })) as IUser | null;
    if (!user) return badRequest(res, "user not found");

    const match = await password.verify(psd, user.code);
    if (!match) return badRequest(res, "password mismatch");

    // Parse user-agent and device ID
    const ua = req.headers["user-agent"] || "";
    const deviceInfo = parseUserAgent(ua);
    const deviceId = req.cookies.did;

    const now = Date.now();
    const existingDevice = user.devices.find((d) => d.token === deviceId);

    if (existingDevice) {
      existingDevice.lastActive = now;
      existingDevice.os = deviceInfo.os;
      existingDevice.type = deviceInfo.type;
    } else {
      user.devices.push({
        type: deviceInfo.type,
        os: deviceInfo.os,
        token: deviceId || " ",
        lastActive: now,
      });
    }
    user.lastLogin = now;
    await user.save();
    removeCookie(res, "_cbd_if");
    setAuthCookies(res, user._id, user.username);
    success(res);
  } catch (error) {
    serverError(res, "error while sign in", error);
  }
});

// to check if the user has auth cookies or not
router.get("/check", (req, res) => {
  const access = req.cookies?.Salom;
  const refresh = req.cookies?.Ajoyib;
  if (!access || !refresh) return res.status(401).json({ ok: false });
  return res.json({ ok: true });
});

// auto sign in option check
router.get("/auto", check, async (req: Auth, res) => {
  try {
    let userid = req.user?.id;
    const u = await User.findById(userid);
    if (u)
      return success(res, {
        username: u.username,
        first: u.first,
        last: u.last,
        img: u.img,
      });
  } catch (error) {
    serverError(res, "error while auto sign in suggestion", error);
  }
});

// sign out checked with check in the middleware/auths
router.post("/signout", check, async (req, res) => {
  try {
    removeCookie(res, "Salom");
    success(res);
  } catch (error) {
    serverError(res, "signout error", error);
  }
});

export default router;
