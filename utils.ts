import Redis from "ioredis";
import winston from "winston";
import config from "./config";
import { Resend } from "resend";
const re = process.env.resend || "";
const gov = "https://api.birdarcha.uz/v1/application/documents/search";
export const base = "https://biz.tarmoqda.uz/v1/staff/signup/";

const resend = new Resend(re);

// Create main Valkey client for caching
export const valkey = new Redis({
  host: "127.0.0.1",
  port: 6379,
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: false,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
});

// Create separate client for pub/sub (required - can't mix with regular commands)
export const valkeyPubSub = new Redis({
  host: "127.0.0.1",
  port: 6379,
});
// Handle connection events
valkey.on("connect", () => {
  console.log("✓ Valkey connected");
});

valkey.on("error", (err) => {
  console.error("✗ Valkey error:", err);
});

valkeyPubSub.on("error", (err) => {
  console.error("✗ Valkey pub/sub error:", err);
});
// Graceful shutdown
export async function closeValkey() {
  await valkey.quit();
  await valkeyPubSub.quit();
}
/**
 * Store data with expiration (replaces your addit function)
 * @param id - Cache key
 * @param payload - Data to store (string)
 * @param time - TTL in seconds (default: 14400 = 4 hours)
 */
export async function addit(
  id: string,
  payload: string,
  time: number = 14400
): Promise<void> {
  try {
    await valkey.set(id, payload, "EX", time);
  } catch (err) {
    console.error("Failed to store payload", err);
    throw err;
  }
}
/**
 * Get cached data (replaces your findit function)
 * @param id - Cache key
 * @returns Stored string or empty string if not found
 */
export async function findit(id: string): Promise<string> {
  try {
    const data = await valkey.get(id);
    return data || ""; // Returns empty string if key doesn't exist
  } catch (err) {
    console.error("Failed to retrieve payload", err);
    throw err;
  }
}
/**
 * Delete cached data (replaces your removeit function)
 * @param id - Cache key
 */
export async function removeit(id: string): Promise<void> {
  try {
    await valkey.del(id);
  } catch (err) {
    console.error("Failed to delete payload", err);
    throw err;
  }
}
export async function storeJSON(
  id: string,
  data: any,
  time: number = 14400
): Promise<void> {
  try {
    await valkey.set(id, JSON.stringify(data), "EX", time);
  } catch (err) {
    console.error("Failed to store JSON", err);
    throw err;
  }
}
export async function getJSON<T = any>(id: string): Promise<T | null> {
  try {
    const data = await valkey.get(id);
    if (!data) return null;
    return JSON.parse(data) as T;
  } catch (err) {
    console.error("Failed to retrieve JSON", err);
    throw err;
  }
}
// Check if key exists in cache
export async function exists(id: string): Promise<boolean> {
  try {
    const result = await valkey.exists(id);
    return result === 1;
  } catch (err) {
    console.error("Failed to check existence", err);
    return false;
  }
}
// Extend TTL on existing key without modifying data
export async function extendTTL(id: string, time: number): Promise<boolean> {
  try {
    const result = await valkey.expire(id, time);
    return result === 1;
  } catch (err) {
    console.error("Failed to extend TTL", err);
    return false;
  }
}
// send otp email by the server, thinking about moving sms and email to the ws for better separation.
export async function sendotpemail(email: string) {
  const otp = generatePasscode();
  addit(email, otp, 300);
  resend.emails.send({
    from: "no-reply@mail.tarmoqda.uz",
    to: email,
    subject: "Hello World",
    html: `this is ur otp password: ${otp}`,
  });
  console.log(email, otp);
}

export function parseUserAgent(ua: string) {
  if (!ua) return { type: "Unknown", os: "Unknown" };

  const osMatch =
    ua.match(/Windows|Mac OS|Linux|Android|iOS|iPhone|iPad/i)?.[0] || "Unknown";
  const browserMatch =
    ua.match(/Chrome|Safari|Firefox|Edge|Opera|Bun/i)?.[0] || "Unknown";

  return { os: osMatch, type: browserMatch };
}

export async function checkCompany(
  number: string,
  identifier: string
): Promise<any> {
  try {
    const payload = { number, identifier };

    const res = await fetch(gov, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    let data: any = null; // Try parsing response safely
    try {
      data = await res.json();
      console.log(data);
    } catch {
      // in case server sends empty / invalid JSON
      return { message: "invalid" };
    }
    // Non-OK response or invalid structure
    if (!res.ok || !data || Object.keys(data).length === 0) {
      return { message: "invalid" };
    }
    // If server responds with recognizable “no data” pattern
    if (data.error || data.status === "error" || data.message === "not found") {
      return { message: "invalid" };
    }
    // everything looks good
    return data;
  } catch (err) {
    return { message: "invalid" };
  }
}

// Convert "DD.MM.YYYY" → Unix timestamp (milliseconds)
export function properstamp(str: string): number {
  if (!str) return 0;

  const [day, month, year] = str.split(".").map(Number);

  // JS months are 0-based → month - 1
  const date = new Date(year || 0, month || 0 - 1, day);

  return date.getTime(); // milliseconds (correct for JS Date)
}

export const generateUniqueKey = (input: string): string => {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36).slice(0, 8); // Convert to base36 and take 8 chars
};

export const generatePasscode = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};
// Create a Winston logger instance
export const logger = winston.createLogger({
  level: config.logLevel,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ timestamp, level, message }) => {
      return `[${timestamp}] ${level.toUpperCase()}: ${message}`;
    })
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: "logs/error.log", level: "error" }),
    new winston.transports.File({ filename: "logs/combined.log" }),
  ],
});

export const cookieConfig = {
  access: {
    httpOnly: true,
    secure: true,
    sameSite: "none", // better for security (no CSRF)
    maxAge: 12 * 60 * 60 * 1000, // 6h
  },
  refresh: {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7d
  },
  device: {
    httpOnly: false,
    secure: true,
    sameSite: "none",
    maxAge: 365 * 24 * 60 * 60 * 1000,
  },
};
