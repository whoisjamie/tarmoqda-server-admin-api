export enum HttpStatus {
  OK = 200,
  CREATED = 201,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  CONFLICT = 409,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  INTERNAL_SERVER_ERROR = 500,
}

export interface StatusOptions {
  token: string;
  startDate?: string; // Format: YYYY-MM-DD HH:mm
  endDate?: string; // Format: YYYY-MM-DD HH:mm
  status?: "" | "delivered" | "rejected";
  pageSize?: number; // Between 20 and 200
  count?: 0 | 1;
  isAd?: 0 | 1;
}

export interface SendSmsOptions {
  token: string; // Bearer token from auth.ts
  phone: string; // Recipient phone number (include country code)
  message: string; // Message text (must be test text if in test mode)
  from?: "4546"; // 1 for Cyrillic, 0 for GSM (default)
  callbackUrl?: string; // Optional: URL to get SMS delivery status automatically
}

export interface UserType {
  _id: string;
  username: string;
  first: string;
  last: string;
  phone: string;
  email: string;
  region: string;
  address: string;
  code: string;
  bio: string;
  img: string;
  bg: string;
  lastLogin: number;
  objective: string;
  devices: [
    {
      os: string;
      token: string;
      type: string;
      lastActive: number;
    }
  ];
}
