import "bun";
import type { Request, Response, NextFunction, CookieOptions } from "express";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { cookieConfig, logger, valkey } from "./utils";
import { Admin } from "./models/Admin";
const S = process.env.S || "chubingo";
const RS = process.env.RS || "refresh_chubingo";

interface User {
  id: string; // id in db
  type: number; // 1 - client, 2 - staff, 3 - temporary, 4- admin
  did: string; // always should have this no matter the type.
  role?: number; // same here, if user type is user or temp then no role number.
}
export interface Auth extends Request {
  user?: User; // actually expanding Request of express to have user obj.
}

// universal authorization middleware function
export const check = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const did = checkDID(req);

    let token = req.headers.access?.toString();
    if (!token) token = req.cookies?.Access;

    if (!token) {
      res.status(426).json({ error: "Access token upgrade required" });
      return;
    }

    const decoded = jwt.verify(token, S) as User;

    if (!decoded.id || decoded.did !== did) {
      res.status(403).json({ error: "User device mismatch" });
      return;
    }

    // attach user to request
    (req as Auth).user = decoded;

    next();
  } catch (error) {
    logger.error(error);
    res.status(500).json({ error: "Something went wrong in auth middleware." });
  }
};

// refresh tokens for both website users and mobile app users
export const refreshToken = async (req: Request, res: Response) => {
  try {
    // Check both header (mobile) and cookie (web)
    let token = req.headers["refresh"]?.toString();
    const did = checkDID(req);
    if (!token) token = req.cookies?.Refresh;

    if (!token || !did) {
      res.status(401).json({ error: "Refresh token missing or did missing" });
      return;
    }

    try {
      const decoded = jwt.verify(token, RS) as User;
      let user = await Admin.findById(decoded.id); // if it is staff then user.BID and user.role exists
      if (!user) {
        res.status(404).json({ error: "User not found." });
        return;
      }
      // Issue new tokens
      const newAccess = jwt.sign(
        {
          id: user._id.toString(),
          type: decoded.type,
          did,
          role: user.role,
        } as User,
        S,
        {
          expiresIn: "4h",
        }
      );

      const newRefresh = jwt.sign(
        {
          id: user._id.toString(),
          type: decoded.type,
          did,
          role: user.role,
        } as User,
        RS,
        {
          expiresIn: "7d",
        }
      );

      res.cookie("Access", newAccess, cookieConfig.access as CookieOptions);
      res.cookie("Refresh", newRefresh, cookieConfig.refresh as CookieOptions);
      return res.status(200).json({ ok: true });
    } catch (err) {
      res.status(419).json({ error: "Invalid or expired refresh token." });
    }
  } catch (error) {
    logger.error("Refresh token error:", error);
    res.status(500).json({ error: "Internal server error." });
  }
};

// for temporary token validation
export const tempCheck = (req: Request) => {
  const sourcedid = checkDID(req);
  let token = req.headers.temporary?.toString();
  if (!token) token = req.cookies?.Temporary;
  if (!token) return { status: false, error: "token missing" };
  try {
    const { id, did } = jwt.verify(token, S) as User;
    if (sourcedid !== did) return { status: false, error: "did mismatch" };
    return { status: true, id, did }; // id means either phone number or email address
  } catch {
    return { status: false, error: "invalid temp token" };
  }
};
// for getting user device id
export const checkDID = (req: Request) => {
  let did = req.headers["deviceid"]?.toString();
  if (!did) did = req.cookies?.DID;
  return did;
};
// set cookie for web browser users
export const setCookie = (
  res: Response,
  id: string,
  did: string,
  type: number,
  role?: number
) => {
  if (type == 3) {
    res.cookie(
      "Temporary",
      jwt.sign({ id, did, type }, S, { expiresIn: "1H" }),
      cookieConfig.access as CookieOptions
    );
    return res.status(200);
  } else {
    res.cookie(
      "Access",
      jwt.sign({ id, type, role, did }, S, { expiresIn: "4H" }),
      cookieConfig.access as CookieOptions
    );
    res.cookie(
      "Refresh",
      jwt.sign({ id, type, role, did }, RS, { expiresIn: "1W" }),
      cookieConfig.refresh as CookieOptions
    );
    return res.status(200);
  }
};
// remove cookie by type without touching did cookie,
// Important: temp cookie is saved as cookieconfig.access so it is deleted as cookieconfig.access
export function removeCookie(res: Response, access: boolean) {
  if (access) {
    res.clearCookie("Access", cookieConfig.access as CookieOptions);
    res.clearCookie("Refresh", cookieConfig.refresh as CookieOptions);
  } else res.clearCookie("Temporary", cookieConfig.access as CookieOptions);
}
// set did cookie
export function setDIDCookie(res: Response) {
  let did = randomUUID();
  res.cookie("DID", did, cookieConfig.device as CookieOptions);
  return did;
}
// responders here
export const serverError = (res: Response, context = "", error?: any) => {
  if (error) logger.error(`${context}:`, error);
  res.status(500).json({ error: "Internal server error" });
};
export const success = (res: Response, data: any = {}, code: number = 200) => {
  res.status(code).json(data);
};
export const badRequest = (res: Response, msg: string = "Bad request") => {
  res.status(400).json({ error: msg });
};
export const forBidden = (res: Response, msg: string = "Forbidden") => {
  res.status(403).json({ error: msg });
};
export const unauthorized = (res: Response, msg: string = "Unauthorized") => {
  res.status(401).json({ error: msg });
};
export const expired = (res: Response, msg: string = "Expired Token") => {
  res.status(419).json({ error: msg });
};

/**
 * Rate limiter middleware using Valkey
 * Uses INCR + EXPIRE for atomic operations (better than get/set pattern)
 *
 * @param time - Window duration in seconds (default: 60)
 * @param max - Max requests allowed in window (default: 20)
 */
export function putlimit({
  time = 60,
  max = 20,
}: {
  time?: number;
  max?: number;
} = {}) {
  return async function (req: Request, res: Response, next: NextFunction) {
    const ip = req.ip;
    const key = `ratelimit:${ip}`;

    try {
      // INCR atomically increments the counter (creates key if doesn't exist)
      const count = await valkey.incr(key);

      // If this is the first request, set expiration
      if (count === 1) {
        await valkey.expire(key, time);
      }

      // Check if limit exceeded
      if (count > max) {
        // Get remaining TTL for Retry-After header
        const ttl = await valkey.ttl(key);

        res.setHeader(
          "Retry-After",
          ttl > 0 ? ttl.toString() : time.toString()
        );
        res.setHeader("X-RateLimit-Limit", max.toString());
        res.setHeader("X-RateLimit-Remaining", "0");
        res.setHeader(
          "X-RateLimit-Reset",
          (Date.now() + ttl * 1000).toString()
        );

        return res.status(429).json({
          message: "Too many requests",
          retryAfter: ttl > 0 ? ttl : time,
        });
      }

      // Add rate limit headers for successful requests
      res.setHeader("X-RateLimit-Limit", max.toString());
      res.setHeader(
        "X-RateLimit-Remaining",
        Math.max(0, max - count).toString()
      );

      next();
    } catch (err) {
      console.error("Rate limiter error:", err);
      next(); // Fail open - don't block requests on errors
    }
  };
}

/**
 * Advanced rate limiter with multiple time windows (e.g., per second + per minute)
 * Useful for stricter API protection
 *
 * @example
 * // Allow 5 req/sec AND 100 req/min
 * app.use(putlimitMulti([
 *   { time: 1, max: 5 },
 *   { time: 60, max: 100 }
 * ]))
 */
export function putlimitMulti(limits: Array<{ time: number; max: number }>) {
  return async function (req: Request, res: Response, next: NextFunction) {
    const ip = req.ip;

    try {
      // Check all limits in parallel
      const checks = await Promise.all(
        limits.map(async ({ time, max }) => {
          const key = `ratelimit:${ip}:${time}`;
          const count = await valkey.incr(key);

          if (count === 1) {
            await valkey.expire(key, time);
          }

          return {
            exceeded: count > max,
            count,
            max,
            time,
            ttl: await valkey.ttl(key),
          };
        })
      );

      // Find first exceeded limit
      const exceeded = checks.find((c) => c.exceeded);

      if (exceeded) {
        res.setHeader("Retry-After", exceeded.ttl.toString());
        res.setHeader("X-RateLimit-Limit", exceeded.max.toString());
        res.setHeader("X-RateLimit-Remaining", "0");

        return res.status(429).json({
          message: `Rate limit exceeded: max ${exceeded.max} requests per ${exceeded.time}s`,
          retryAfter: exceeded.ttl,
        });
      }

      // Add headers from strictest remaining limit
      const strictest = checks.reduce((a, b) =>
        b.max - b.count < a.max - a.count ? b : a
      );

      res.setHeader("X-RateLimit-Limit", strictest.max.toString());
      res.setHeader(
        "X-RateLimit-Remaining",
        Math.max(0, strictest.max - strictest.count).toString()
      );

      next();
    } catch (err) {
      console.error("Multi rate limiter error:", err);
      next(); // Fail open
    }
  };
}

/**
 * Per-user rate limiter (instead of per-IP)
 * Useful for authenticated endpoints
 *
 * @example
 * app.post('/api/upload', putlimitUser({ time: 60, max: 5 }), uploadHandler);
 */
export function putlimitUser({
  time = 60,
  max = 20,
  getUserId = (req: Auth) => req.user?.id, // Customize how to get user ID
}: {
  time?: number;
  max?: number;
  getUserId?: (req: Request) => string | undefined;
} = {}) {
  return async function (req: Request, res: Response, next: NextFunction) {
    const userId = getUserId(req);

    // If no user ID, fall back to IP-based limiting
    const identifier = userId || req.ip;
    const key = `ratelimit:user:${identifier}`;

    try {
      const count = await valkey.incr(key);

      if (count === 1) {
        await valkey.expire(key, time);
      }

      if (count > max) {
        const ttl = await valkey.ttl(key);

        res.setHeader("Retry-After", ttl.toString());
        res.setHeader("X-RateLimit-Limit", max.toString());
        res.setHeader("X-RateLimit-Remaining", "0");

        return res.status(429).json({
          message: "Too many requests",
          retryAfter: ttl,
        });
      }

      res.setHeader("X-RateLimit-Limit", max.toString());
      res.setHeader(
        "X-RateLimit-Remaining",
        Math.max(0, max - count).toString()
      );

      next();
    } catch (err) {
      console.error("User rate limiter error:", err);
      next();
    }
  };
}

/**
 * Endpoint-specific rate limiter
 * Different limits for different routes
 *
 * @example
 * app.post('/login', putlimitEndpoint('login', { time: 300, max: 5 }), loginHandler);
 * app.post('/signup', putlimitEndpoint('signup', { time: 3600, max: 3 }), signupHandler);
 */
export function putlimitEndpoint(
  endpoint: string,
  { time = 60, max = 20 }: { time?: number; max?: number } = {}
) {
  return async function (req: Request, res: Response, next: NextFunction) {
    const ip = req.ip;
    const key = `ratelimit:${endpoint}:${ip}`;

    try {
      const count = await valkey.incr(key);

      if (count === 1) {
        await valkey.expire(key, time);
      }

      if (count > max) {
        const ttl = await valkey.ttl(key);

        res.setHeader("Retry-After", ttl.toString());

        return res.status(429).json({
          message: `Too many ${endpoint} attempts`,
          retryAfter: ttl,
        });
      }

      next();
    } catch (err) {
      console.error(`${endpoint} rate limiter error:`, err);
      next();
    }
  };
}
