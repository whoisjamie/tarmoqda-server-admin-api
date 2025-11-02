import logger from "./logger";
import { gov } from "../../urls";

export async function checkCompany(number: string, tin: string): Promise<any> {
  try {
    const payload = { number, identifier: tin };

    const res = await fetch(gov, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    let data: any = null; // Try parsing response safely
    try {
      data = await res.json();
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

console.log(new Date());
const result = await checkCompany("4403859", "307639163");
console.log(new Date());
console.log(result);
console.log(result.data.business_type);
