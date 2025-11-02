import { model, Schema } from "mongoose";

const adminSchema = new Schema({
  email: { type: String, unique: true, required: true },
  code: { type: String, required: true }, // hashed password
  name: String,
  bio: String,
  img: String, // profile img link
  bg: String, // bg img link
  role: Number, //1 - master, 2- moderator, 3- analyst
  permissions: {
    clients: { type: Boolean, default: false },
    businesses: { type: Boolean, default: false },
    jobs: { type: Boolean, default: false },
    reports: { type: Boolean, default: true },
    analytics: { type: Boolean, default: false },
  },
  lastLogin: Number, // unix timestamp
  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: { type: Number },
});

adminSchema.index({ email: 1 }, { unique: true }); // Login lookup
adminSchema.index({ role: 1 }); // Filter by role
adminSchema.index({ lastLogin: -1 }); // Sort by last active
adminSchema.index({ "permissions.clients": 1, "permissions.businesses": 1 }); // Permission check
export const Admin = model("Admin", adminSchema);
