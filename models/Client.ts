import { model, Schema, Types } from "mongoose";

const client = new Schema({
  username: { type: String, required: true, unique: true, immutable: true }, // username
  phone: { type: String, required: true }, // phone number uzb only for now.
  password: { type: String, required: true }, // this is for password hashed.
  email: String,
  devices: [
    {
      DT: String, // ← DT means device type
      os: String, // operating system
      did: String, // device id.
      lastActive: Number, // unix timestamp
    },
  ],
  status: Number, // 1-not verified, 2-verified, 3- suspended, 4-deleted.
  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: { type: Number }, // timestamp
  lastLogin: Number, // timestamp of last login
});

client.index({ phone: 1 }); // Phone number search

const resume = new Schema(
  {
    CID: { type: Types.ObjectId, ref: "Client", required: true },
    headline: { type: String }, // eg "Senior Backend Engineer — Node/Rust"
    slug: { type: String, index: true }, // optional short url id
    firstname: String, // firstname
    lastname: String, // lastname
    birthday: Number, // as timestamp
    region: Number, // one of the 13 regions
    address: { type: String, default: "" },
    bio: { type: String, default: "" },
    avatar: { type: String, default: "" }, // profile img link
    bg: { type: String, default: "" }, // bg img link
    langs: [String], // name of the langs user speaks
    field: Number,
    contact: {
      web: { type: String, default: "" },
      linkedin: { type: String, default: "" }, // link to lenkdin
      telegram: { type: String, default: "" }, // telegram link
      github: { type: String, default: "" }, // link to github if available
      x: { type: String, default: "" }, // link to x profile
      ig: { type: String, default: "" }, // link to instagram
      phone: { type: String, default: "" },
    },
    objective: { type: String, default: "" },
    experience: [
      {
        title: String,
        company: String,
        location: String,
        start: Number, // unix timestamp
        end: Number, // unix timestamp
        current: Boolean,
        desc: String,
      },
    ],
    education: [
      {
        school: String,
        degree: String,
        field: String,
        start: Number, // unix timestamp
        end: Number, // unix timestamp
        grade: String,
        desc: String,
      },
    ],
    skills: [String], // can be many things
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
      jobtype: { type: Number, default: 1 }, // 1 fulltime, 2 part time, 3 internship, 4 contract
      field: [Number], // IT, Marketing, etc.
      location: [Number],
      min: Number, // this is minimum salary
      max: Number, // this is maximum salary
      remote: { type: Boolean, default: true },
    },
    // new: light weight profile completeness score (0-100)
    profileCompletion: { type: Number, min: 0, max: 100, default: 10 },
    status: { type: Number, default: 2 }, // 1- employed, 2-searching job while employed, 3-fully unemployed,
    updatedAt: { type: Number },
  },
  { versionKey: false }
);

resume.index({ CID: 1 }, { unique: true }); // One resume per user
resume.index({ region: 1 }); // Filter by region
resume.index({ updatedAt: -1 }); // Recently updated resumes

const applicant = new Schema({
  post: { type: Types.ObjectId, ref: "Post", required: true },
  BID: { type: Types.ObjectId, ref: "Business", required: true },
  CID: { type: Types.ObjectId, ref: "Conversation", required: true }, // applicant user id
  RID: { type: Types.ObjectId, ref: "Resume", required: true }, // applicant user id
  stage: [{ stage: Number, at: Number }], // Current stage:1-applied, 2-screened, 3-interview, 4-rejected, 5-offered
  notes: [
    {
      text: String, // Notes by staff (array, not single string)
      addedBy: { type: Types.ObjectId, ref: "Staff" },
      addedAt: { type: Number, default: () => Date.now() },
    },
  ],
  tags: [String], // Tags for filtering
  interviews: [{ IID: { type: Types.ObjectId, ref: "Interview" } }],
  // Extra answers to custom questions from job post
  answers: [
    {
      questionLabel: String, // matches Post.extra.label
      answer: Schema.Types.Mixed, // can be string or array for multiple select
    },
  ],

  rating: { type: Number, min: 1, max: 100 }, // Rating by recruiters (optional)

  updatedAt: { type: Number }, // timestamp
  source: {
    type: String, // Source tracking
    enum: ["direct", "referral", "talent_pool", "search"],
    default: "direct",
  },
  referredBy: { type: Types.ObjectId, ref: "Client" }, // if it is referred by a job seeker
});

applicant.index({ post: 1, stage: 1 }); // for filtering applicants by stage
applicant.index({ BID: 1, CID: 1 }); // check if user already applied to this company
applicant.index({ CID: 1 }); // user's applications

const save = new Schema({
  CID: { type: Types.ObjectId, ref: "Client", required: true },
  job: String,
  createdAt: { type: Number, default: () => Date.now() },
});

export const Client = model("Client", client);
export const Resume = model("Resume", resume);
export const Applicant = model("Applicant", applicant);
export const Subscribe = model("Subscribe", save);
