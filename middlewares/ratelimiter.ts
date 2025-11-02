// middleware/ratelimiter.ts
import type { Request, Response, NextFunction } from "express";
import memjs from "memjs";
import logger from "../utils/logger";
const mem = memjs.Client.create(process.env.MEM);

export function putlimit({
  time = 60, // seconds
  max = 20,
}: {
  time?: number;
  max?: number;
}) {
  return async function (req: Request, res: Response, next: NextFunction) {
    const ip = req.ip;
    const key = `ratelimit:${ip}`;

    try {
      const raw = await mem.get(key);
      let count = 0;

      if (raw.value) count = parseInt(raw.value.toString()) || 0;

      if (count >= max) {
        res.setHeader("Retry-After", time);
        return res.status(429).json({ message: "Too many requests" });
      }

      count += 1;

      // Set with TTL only on first request
      await mem.set(key, count.toString(), {
        expires: raw.value ? undefined : time,
      });

      next();
    } catch (err) {
      logger.error("Rate limiter error:", err);
      // Fails open: allow request if Memcached is down
      next();
    }
  };
}
