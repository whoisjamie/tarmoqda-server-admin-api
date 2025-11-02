// utils/responder.ts
import type { CookieOptions, Response } from "express";
import logger from "./logger";
import { HttpStatus } from "../types/types";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { cookieConfig } from "../configs/cookie";
const S = process.env.S || "chubingo";
const RS = process.env.RS || "refresh_chubingo";

export const serverError = (res: Response, context = "", error?: any) => {
  if (error) logger.error(`${context}:`, error);
  res
    .status(HttpStatus.INTERNAL_SERVER_ERROR)
    .json({ error: "Internal server error" });
};

export const success = (
  res: Response,
  data: any = {},
  code: number = HttpStatus.OK
) => {
  res.status(code).json(data);
};

export const badRequest = (res: Response, msg: string = "Bad request") => {
  res.status(HttpStatus.BAD_REQUEST).json({ error: msg });
};

export function setAuthCookies(res: Response, id: string, username: string) {
  const t = jwt.sign({ id, username }, S, { expiresIn: "4H" });
  const rt = jwt.sign({ id, username }, RS, { expiresIn: "1W" });
  res.cookie("Ajoyib", rt, cookieConfig.refresh as CookieOptions);
  res.cookie("Salom", t, cookieConfig.access as CookieOptions);
}
export function setTempCookie(res: Response, phone: string, did: string) {
  const rnuid = randomUUID(); // generate random did.
  if (!did) {
    // if the did doesnt exist then pass rnuid as did to both cbdif and DID.
    did = rnuid;
    res.cookie("DID", did, cookieConfig.device as CookieOptions);
  }
  const t = jwt.sign({ phone, did }, S, { expiresIn: "2H" });
  res.cookie("_cbd_if", t, cookieConfig.access as CookieOptions);
}

export function removeCookie(res: Response,cookie: "Salom" | "Ajoyib" | "_cbd_if" | "all") {
  switch (cookie) {
    case "Salom":
      return res.clearCookie(cookie, cookieConfig.access as CookieOptions);
    case "Ajoyib":
      return res.clearCookie(cookie, cookieConfig.refresh as CookieOptions);
    case "_cbd_if":
      return res.clearCookie(cookie, cookieConfig.access as CookieOptions);
    default: {
      res.clearCookie("Salom", cookieConfig.access as CookieOptions);
      res.clearCookie("Ajoyib", cookieConfig.refresh as CookieOptions);
      res.clearCookie("_cbd_if", cookieConfig.access as CookieOptions);
    }
  }
}

export function parseUserAgent(ua: string) {
  if (!ua) return { type: "Unknown", os: "Unknown" };

  const osMatch =
    ua.match(/Windows|Mac OS|Linux|Android|iOS|iPhone|iPad/i)?.[0] || "Unknown";
  const browserMatch =
    ua.match(/Chrome|Safari|Firefox|Edge|Opera|Bun/i)?.[0] || "Unknown";

  return { os: osMatch, type: browserMatch };
}