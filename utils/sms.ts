import { addPasscode } from "../middlewares/cache";
import type { SendSmsOptions } from "../types/types";
import logger from "./logger";
import { AUTH, code, email, SEND, STATUS } from "./urls";

async function getToken(email: string, password: string): Promise<string> {
  try {
    const response = await fetch(AUTH, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      throw new Error(`Failed to get token: ${response.statusText}`);
    }

    const data: any = await response.json();

    // The token usually appears as data.data.token
    const token = data?.data.token;
    if (!token) throw new Error("No token found in response");

    return token;
  } catch (error) {
    logger.error("❌ Error fetching token:", error);
    throw error;
  }
}

async function send(options: SendSmsOptions) {
  const { token, phone, message, callbackUrl = "" } = options;

  try {
    const formdata = new FormData();
    formdata.append("mobile_phone", phone);
    formdata.append("message", message);
    formdata.append("from", "4546");
    formdata.append("callback_url", callbackUrl);

    const response = await fetch(SEND, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formdata,
    });

    const result = await response.text();
    return result;
  } catch (error) {
    logger.error("❌ Error sending SMS:", error);
    throw error;
  }
}
// ✅ Get total SMS summary
export async function getTotals(token: string, year: number, month: number) {
  const formdata = new URLSearchParams();
  formdata.append("year", year.toString());
  formdata.append("month", month.toString());

  const response = await fetch(STATUS, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: formdata,
  });

  const data = await response.json();
  logger.info("📊 SMS Totals:", data);
  return data;
}

export async function sendSms(num: string, otp: number) {
  addPasscode(num, otp);
  const token = await getToken(email, code);
  const options = {
    token,
    phone: num,
    message: "Bu Eskiz dan test",
  };
  const res = await send(options);
}

export function mockSms(num: string, otp: number) {
  addPasscode(num, otp);
  console.log(num);
  console.log(otp);
}
