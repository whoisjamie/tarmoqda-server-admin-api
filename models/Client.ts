import { Document, model, Schema } from "mongoose";

export interface IClient extends Document {
  [x: string]: any;
  _id: string;
  un: string;
  phone: string;
  code: string;
  devices: [
    {
      type: string;
      os: string;
      token: string;
      lastActive: number;
    }
  ];
  lastLogin: number;
}

const cs = new Schema({
  un: { type: String, required: true, unique: true, immutable: true }, // username
  phone: { type: String, required: true }, // phone number uzb only for now.
  code: { type: String, required: true }, // this is for password hashed.
  devices: [
    {
      DT: String, // ← DT means device type
      os: String, // operating system
      token: String, // given last refresh token, access token is renewed quickly so it is easier to compare
      lastActive: Number, // unix timestamp
    },
  ],
  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: { type: Number }, // timestamp
  lastLogin: Number, // timestamp of last login
});

cs.index({ un: 1 }, { unique: true }); // Username lookup (login)
cs.index({ phone: 1 }); // Phone number search
cs.index({ "devices.token": 1 }); // Refresh token validation
cs.index({ lastLogin: -1 }); // Sort by activity
cs.index({ createdAt: -1 }); // Sort by registration date

export const Client = model("Client", cs);
