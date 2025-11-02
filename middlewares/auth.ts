import "bun";
import { randomUUID } from "crypto";
import type { Request, Response, NextFunction, CookieOptions } from "express";
import jwt, { TokenExpiredError } from "jsonwebtoken";
import { setAuthCookies } from "../utils/responder";
import logger from "../utils/logger";
import { cookieConfig } from "../configs/cookie";

const S = process.env.S || "chubingo";
const RS = process.env.RS || "refresh_chubingo";

export interface TR extends Request {
  user?: { phone: string; did?: string };
  did?: string;
}
export const tempCheck = async (
  req: TR,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let deviceId = req.cookies?.DID;
    if (!deviceId) {
      deviceId = randomUUID();
      res.cookie("DID", deviceId, cookieConfig.device as CookieOptions);
    }
    req.did = deviceId;

    // 🔐 Token verification
    const token = req.cookies?._cbd_if;
    if (!token) {
      res.status(401).json({ error: "Access denied. No token provided." });
      return;
    }

    try {
      const decoded = jwt.verify(token, S) as { phone: string; did: string };
      req.user = decoded;
      next();
    } catch (err) {
      res.status(403).json({ error: "Invalid token." });
    }
  } catch (error) {
    logger.error("Auth middleware error:", error);
    res.status(500).json({ error: "Something went wrong in auth middleware." });
  }
};
export interface Auth extends Request {
  user?: { id: string; username: string };
  did?: string;
}
export const check = async (
  req: Auth,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // 🧠 Device tracking
    let deviceId = req.cookies?.DID;
    if (!deviceId) {
      deviceId = randomUUID();
      res.cookie("DID", deviceId, cookieConfig.device as CookieOptions);
    }
    req.did = deviceId;

    const token = req.cookies?.Salom;
    if (!token) {
      res.status(401).json({ error: "Access denied. No token provided." });
      return;
    }

    try {
      const decoded = jwt.verify(token, S) as { id: string; username: string };
      req.user = decoded;
      next();
    } catch (err) {
      if (err instanceof TokenExpiredError) {
        // ⚠️ Try to refresh token
        const rt = req.cookies?.Ajoyib;
        if (!rt) {
          res.status(401).json({ error: "Session expired. Login again." });
          return;
        }

        try {
          const rd = jwt.verify(rt, RS) as { id: string; username: string };
          setAuthCookies(res, rd.id, rd.username);

          req.user = rd;
          next();
        } catch (refreshErr) {
          res.status(403).json({ error: "Refresh token invalid or expired." });
        }
      } else {
        res.status(403).json({ error: "Invalid token." });
      }
    }
  } catch (error) {
    res.status(500).json({ error: "Something went wrong in auth middleware." });
  }
};
