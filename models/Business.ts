import { model, Schema, Types } from "mongoose";

const B = new Schema({
  name: String, // name of the company in full
  tin: { type: String, unique: true }, // kompanya Stir raqami
  registration: String, // registratsiya raqami, ariza raqami
  address: String, // toliq addressi
  industry: String, // company type
  website: String, // if exists
  logo: String, // if exist, the link to the img in our object storage.
  size: Number, // how many people work there
  bio: String, // information about the comp
  cert: String, // certs if
  status: Number, // 0 - rejected, 1 - pending, 2 - verified.
  verifiedAt: Number,
  owner: { type: Types.ObjectId, ref: "Staff" },
  verifiedVia: Number, // 1- gov scrape, 2 - tin lookup, 3 - manual validation.
  pipeline: [
    // tells how the job post must go through
    {
      name: { type: String, default: "Default Pipeline" }, // whatever name they want
      stages: [
        {
          name: String, // e.g. Applied, Screening, Interview, Offer, Hired
          order: Number, // here we can easily sort our stage cuz we properly turned our stage values into numbers in job post and applicant schemas.
        },
      ],
    },
  ],
  WID: {
    type: Types.ObjectId, // wallet id of the account
    ref: "Wallet",
  },
  // Quick access limits
  limits: {
    activeJobs: { type: Number, default: 5 },
    staffSeats: { type: Number, default: 3 },
  },
  stats: {
    posts: { type: Number, default: 0 }, // job posts made by the company
    views: { type: Number, default: 0 }, // overall views combined by all of the job posts
    applicants: { type: Number, default: 0 }, // overall combined number of people who applied to this company
    hires: { type: Number, default: 0 }, // total hires made by this company
  },
  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: { type: Number }, // timestamp
  trial: {
    used: { type: Boolean, default: false },
    startedAt: Number,
    endsAt: Number,
  },
});
B.index({ tin: 1 }, { unique: true }); // TIN lookup for verification
B.index({ status: 1 }); // Filter by verification status
B.index({ owner: 1 }); // Get businesses owned by staff
B.index({ industry: 1, status: 1 }); // Filter verified businesses by industry
B.index({ verifiedAt: -1 }); // Sort by recently verified
B.index({ "stats.posts": -1 }); // Sort by most active companies
B.index({ createdAt: -1 }); // Sort by newest
export const Business = model("Business", B);
