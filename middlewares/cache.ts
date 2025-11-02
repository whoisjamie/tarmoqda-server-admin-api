// middleware/cache.ts
import memjs from "memjs";
import logger from "../utils/logger";
const memcached = memjs.Client.create(process.env.MEM);

export function addUser(userid: string, socket: string): Promise<void> {
  return new Promise((resolve, reject) => {
    memcached.set(userid, socket, { expires: 14400 }, (err: any) => {
      if (err) {
        logger.error("Failed to store socket id", err);
        reject(err);
      } else resolve();
    });
  });
}
export function findUser(userid: string): Promise<string> {
  return new Promise((resolve, reject) => {
    memcached.get(userid, (err, data) => {
      if (err) {
        logger.error("Failed to retrieve socket id", err);
        reject(err);
      } else resolve(data ? data.toString() : ""); // ✅ convert Buffer to string
    });
  });
}
export function removeUser(userid: string): Promise<void> {
  return new Promise((resolve, reject) => {
    memcached.delete(userid, (err) => {
      if (err) {
        logger.error("Failed to delete passcode", err);
        reject(err);
      } else {
        resolve();
      }
    });
  });
}

export function addPasscode(phone: string, code: number): Promise<void> {
  return new Promise((resolve, reject) => {
    memcached.set(`p:${phone}`, code.toString(), { expires: 3600 }, (err) => {
      if (err) {
        logger.error("Failed to store passcode", err);
        reject(err);
      } else resolve();
    });
  });
}
export function removePasscode(phone: string): Promise<void> {
  return new Promise((resolve, reject) => {
    memcached.delete(`p:${phone}`, (err) => {
      if (err) {
        logger.error("Failed to delete passcode", err);
        reject(err);
      } else {
        resolve();
      }
    });
  });
}
export function findPasscode(phone: string): Promise<number | null> {
  return new Promise((resolve, reject) => {
    memcached.get(`p:${phone}`, (err, data) => {
      if (err) {
        logger.error("Failed to retrieve passcode", err);
        reject(err);
      } else resolve(data ? parseInt(data.toString(), 10) : null);
    });
  });
}
