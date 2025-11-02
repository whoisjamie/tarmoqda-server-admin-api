import { model, Schema, Types } from "mongoose";

const ExperienceSchema = new Schema(
  {
    title: String,
    company: String,
    location: String,
    start: Number, // unix timestamp
    end: Number, // unix timestamp
    current: Boolean,
    desc: String,
  },
  { _id: false }
);

const EducationSchema = new Schema(
  {
    school: String,
    degree: String,
    field: String,
    start: Number, // unix timestamp
    end: Number, // unix timestamp
    grade: String,
    desc: String,
  },
  { _id: false }
);

const rs = new Schema(
  {
    CID: { type: Types.ObjectId, ref: "Client", required: true },
    first: String, // firstname
    last: String, // lastname
    email: String, // barely used.
    birthday: Number, // as timestamp
    region: String, // one of the 13 regions
    address: String,
    bio: String,
    img: String, // profile img link
    bg: String, // bg img link
    langs: [String], // name of the langs user speaks
    web: String,
    social: {
      linkedin: String, // link to lenkdin
      telegram: String, // telegram link
      github: String, // link to github if available
      x: String, // link to x profile
      ig: String, // link to instagram
    },
    objective: String,
    exp: [ExperienceSchema],
    edu: [EducationSchema],
    skills: [{ name: String }], // can be many things
    certs: [
      {
        name: String, // certificate name
        org: String, // issued by
        issued: Number, // issued date in timestamp.
        exp: Number, // expiration date also unix timestamp.
        certId: String, // id
        link: String, // link of the file saved in our object storage.
      },
    ],
    interests: [String],
    jobpref: {
      jobtype: Number, // 1 fulltime, 2 part time, 3 internship, 4 contract
      field: [String], // IT, Marketing, etc.
      location: [String],
      min: Number, // this is minimum salary
      max: Number, // this is maximum salary
      remote: Boolean,
    },
    // new: light weight profile completeness score (0-100)
    profileCompletion: { type: Number, min: 0, max: 100, default: 0 },

    // new: last time profile summary was synced to Applicant.profile cache (if you use caching)
    lastProfileSync: { type: Number },
    // new: short headline for quick recruiter glance (one-liner)
    headline: { type: String }, // eg "Senior Backend Engineer — Node/Rust"

    // new: slug for quick SEO / unique profile link (short string)
    slug: { type: String, index: true }, // optional short url id
    createdAt: { type: Number, default: () => Date.now() },
    updatedAt: { type: Number },
    lastLogin: Number,
  },
  { versionKey: false }
);
rs.index({ CID: 1 }, { unique: true }); // One resume per user
rs.index({ region: 1 }); // Filter by region
rs.index({ "jobpref.field": 1 }); // Search by preferred job field
rs.index({ "jobpref.jobtype": 1 }); // Filter by preferred job type
rs.index({ "skills.name": 1 }); // Search by skills
rs.index({ updatedAt: -1 }); // Recently updated resumes
rs.index({ lastLogin: -1 }); // Active job seekers

// Text search index for bio/objective (optional, use if needed)
// rs.index({ bio: "text", objective: "text" });
export const Resume = model("Resume", rs);
