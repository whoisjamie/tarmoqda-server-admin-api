import { model, Schema, Types } from "mongoose";

const B = new Schema({
  name: String, // name of the company in full
  tin: { type: String, unique: true }, // kompanya Stir raqami
  registration: String, // registratsiya raqami, ariza raqami
  registeredAt: Number,
  region: Number,
  address: String, // toliq addressi
  industry: Number, // company type
  contact: {
    website: { type: String, default: "" }, // if exists
    phone: { type: String, default: "" },
    telegram: { type: String, default: "" },
    instagram: { type: String, default: "" },
  },
  logo: { type: String, default: "" }, // if exist, the link to the img in our object storage.
  bg: { type: String, default: "" },
  size: Number, // how many people work there
  bio: { type: String, default: "" }, // information about the comp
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
  status: { type: Number, default: 1 }, // 1 - pending, 2 - verified, 3- suspended, 4 - deleted/terminated, 5-rejected.
  owner: { type: Types.ObjectId, ref: "Staff" },
  verifiedVia: Number, // 1- gov scrape, 2 - tin lookup, 3 - manual validation.
  pipeline: {
    type: [
      {
        name: { type: String, default: "Default Pipeline" },
        stages: [
          {
            name: String,
            order: Number,
          },
        ],
      },
    ],
    default: [
      {
        name: "Default Pipeline",
        stages: [
          { name: "Applied", order: 1 },
          { name: "Interview", order: 2 },
          { name: "Hired", order: 3 },
        ],
      },
    ],
  },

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
  trial: Boolean,
});

const WalletSchema = new Schema({
  BID: { type: Types.ObjectId, ref: "Business" },

  balance: {
    search: { type: Number, default: 0 }, // search count left
    urgent: { type: Number, default: 0 }, // post type
    boosted: { type: Number, default: 0 },
    standard: { type: Number, default: 0 },
  },
  // Current subscription details
  subscription: {
    plan: { type: Number, default: 0 }, // Which plan are they on? 1-standard, 2-pro, 3-corporate
    status: { type: Number, default: 0 }, // 1-active, 2-cancelled, 3-expired, 4-paused, 5-trial
    autoRenew: { type: Boolean, default: true }, // Auto-renew or let it expire?
    startedAt: { type: Number, default: 0 }, // When they started this subscription
  },

  // Payment methods saved for auto-charging
  paymentMethods: [
    {
      type: Number, // 1-card, 2-bank account
      last4: String, // Last 4 digits of card or account number (for display)
      token: String, // Token from payment gateway (Hamkorbank will give you this)
      mfo: String, // Bank code for bank accounts
      isDefault: { type: Boolean, default: false }, // Is this the default payment method?
      addedAt: { type: Number, default: () => Date.now() }, // When was this added
      status: Number, //1-active, 2-expired, 3-removed
    },
  ],
});

const TransactionSchema = new Schema({
  WID: { type: Types.ObjectId, ref: "Wallet" },
  ChargeType: Number, // 1-subscription charge, 2-ad charge, 3-topup, 4-refund, 5-adjustment
  amount: { type: Number, required: true }, // Amount in sum

  status: Number, //transaction status: 1-pending, 2- completed, 3-failed
  gatewayTransactionId: String, // Payment gateway reference (Hamkorbank transaction ID)

  // What payment method was used?
  paymentMethod: { type: String, last4: String }, // Last 4 digits for reference

  subscriptionPeriod: { start: Number, end: Number }, // If this is for subscription, which period?

  AID: { type: Types.ObjectId, ref: "Advertisement" }, // If ad charge, which job post?
  errorMessage: String, // Error message if failed
  metadata: Schema.Types.Mixed, // Metadata for any extra info

  createdAt: { type: Number, default: () => Date.now() },
  completedAt: Number, // When payment actually went through
});

const InvoiceSchema = new Schema({
  invoice: { type: String, unique: true }, // Invoice number (auto-generated, unique)
  BID: { type: Types.ObjectId, ref: "Business" },
  WID: { type: Types.ObjectId, ref: "Wallet" },

  // What transactions are included in this invoice?
  transactions: [{ type: Types.ObjectId, ref: "Transaction" }],
  totalAmount: { type: Number, required: true }, // Total amount
  taxAmount: { type: Number, default: 0 }, // Tax amount (if applicable)

  // Invoice period
  periodStart: Number,
  periodEnd: Number,

  issuedAt: { type: Number, default: () => Date.now() }, // When issued
  dueAt: Number, // Due date for payment
  status: Number, // payment status: 1-draft, 2-issued, 3-paid, 4-overdue, 5-cancelled
  paidAt: Number, // When payment was received
  pdfUrl: String, // PDF link or stored invoice file
  notes: String, // Notes for the invoice
  updatedAt: Number,
});

const StaffSchema = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true }, // business id
  email: { type: String, unique: true, required: true }, // we use email instead of phone number
  password: { type: String, required: true },
  name: String, // full name or just a name can be put here.
  avatar: String, // profile img link
  bio: String,
  role: Number, // 1- owner, 2- admin, 3 - recruiter, 4 - analyst, 5 - viewer.
  lastLogin: Number, // unix timestamp
  devices: [
    {
      DT: String, // ← DT means device type
      os: String, // operating system
      did: String, // device id.
      lastActive: Number, // unix timestamp
    },
  ],
  permissions: {
    jobs: { type: Boolean, default: false },
    page: { type: Boolean, default: false }, // this is a permission of if staff has access to change or not
    staff: { type: Boolean, default: false },
    applicants: { type: Boolean, default: false },
    analytics: { type: Boolean, default: false },
    billing: { type: Boolean, default: false },
  },
  status: { type: Number, default: 1 }, // 1- created, 2 - verified, 3 - suspended, 4 - deleted
  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: { type: Number }, // unix timestamp
});

const post = new Schema({
  BID: { type: Types.ObjectId, ref: "Business" }, // business id
  SID: { type: Types.ObjectId, ref: "Staff" }, // staff id

  title: String,
  desc: String, // full job description
  requirements: String, // skills / qualifications
  benefits: String, // company perks
  whyUs: String, // company pitch or culture intro

  type: Number, // 1 fulltime, 2 part time, 3 contract, 4 internship
  place: Number, // 1 on site, 2 hybrid, 3 remote
  salary: {
    min: Number,
    max: Number,
    visible: Boolean,
  },
  languages: [{ code: String, level: Number }],
  experienceLevel: Number, // 1 junior, 2 mid, 3 senior, 4 exec
  educationLevel: Number, // 1 school, 2 bachelor, 3 master, 4  phd.
  industry: Number, // optional
  field: Number,
  gender: String, // optional
  ageRange: String, // optional text "20–35"
  region: Number,
  address: String,
  externalLink: String,

  companyName: String,
  companyLogo: String,

  tags: [String],
  images: [String],

  extra: [
    {
      label: String,
      tur: Number,
      options: [String],
      kerak: { type: Boolean, default: false },
    },
  ],
  pipeline: { name: String, stages: [{ name: String, order: Number }] }, // index of the pipeline in the company pipeline list
  clicks: { type: Number, default: 0 },
  saves: { type: Number, default: 0 },
  views: { type: Number, default: 0 },

  visibility: { type: Number, default: 1 }, // 1 draft, 2 standard, 3 boosted, 4 urgent
  status: { type: Number, default: 1 }, // 1 pending, 2 open, 3 closed, 4 paused

  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: Number,
  startDate: Number,
  deadline: Number, // deadline is different from expiredAt
  expiredAt: Number,
  closedAt: Number,
  publishedAt: Number,
  pausedAt: Number,
  pausedBy: { type: Types.ObjectId, ref: "Staff" },
});

post.index({ BID: 1, status: 1 });
post.index(
  { title: "text", desc: "text" },
  { weights: { title: 10, desc: 3 }, name: "JobTextIndex" }
);
post.index({ visibility: 1 });
post.index({ field: 1, type: 1, place: 1 });
post.index({ createdAt: -1 });
post.index({ deadline: 1 });

const interview = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true }, // company id.
  AID: { type: Types.ObjectId, ref: "Applicant", required: true }, // applicant id
  PID: { type: Types.ObjectId, ref: "Post", required: true }, // job post id.

  title: String,
  IT: Number, // interview type: 1 - phone, 2 - video, 3 - inperson, 4 - group.
  scheduledAt: Number, // timestamp.
  duration: Number, // minutes
  location: String, // address or meeting link

  // Who's interviewing
  interviewers: [{ type: Types.ObjectId, ref: "Staff" }],
  status: { type: Number, default: 1 }, // 1-scheduled, 2- completed, 3- no_show, 4-cancelled

  // Post-interview feedback
  feedback: [
    {
      by: { type: Types.ObjectId, ref: "Staff" },
      rating: { type: Number, min: 1, max: 100 },
      notes: String,
      recommend: Boolean, // hire or not
      At: Number, // timestamp
    },
  ],
  createdAt: { type: Number, default: () => Date.now() },
});

const InviteSchema = new Schema({
  BID: { type: Types.ObjectId, ref: "Business" }, // company id
  email: String, // invited email.
  role: Number, // 1- owner, 2- admin, 3 - recruiter, 4 - analyst, 5 - viewer.
  invitedBy: { type: Types.ObjectId, ref: "Staff" }, // inviter id
  token: String, // unique invite link
  permissions: {
    jobs: { type: Boolean, default: false },
    page: { type: Boolean, default: false }, // this is a permission of if staff has access to change or not
    staff: { type: Boolean, default: false },
    applicants: { type: Boolean, default: false },
    analytics: { type: Boolean, default: false },
    billing: { type: Boolean, default: false },
  },
  status: { type: Number, default: 1 }, // 1 - pending, 2- accepted, 3- expired.
  createdAt: { type: Number, default: () => Date.now() },
  expiresAt: {
    type: Number,
    default: () => Date.now() + 7 * 24 * 60 * 60 * 1000,
  },
});

const messageTemplate = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },
  name: String, // template name
  type: Number, //1- received, 2- rejected, 3-interview , 4-offer , 5-custom
  subject: String, // subject name
  body: String, // supports variables like {{candidate_name}}, {{job_title}}

  active: { type: Boolean, default: true },
  isDefault: { type: Boolean, default: false },
  createdBy: { type: Types.ObjectId, ref: "Staff" },
  createdAt: { type: Number, default: () => Date.now() },
});

const collaboration = new Schema({
  TID: { type: Types.ObjectId, required: true },
  BID: { type: Types.ObjectId, ref: "Business", required: true },
  TT: Number, // target type : 1-job post, 2-applicant, 3-talent pool.
  // Who's involved
  author: { type: Types.ObjectId, ref: "Staff", required: true },
  mentions: [{ type: Types.ObjectId, ref: "Staff" }], // @mentioned people
  note: String, // Content

  // Thread/replies
  replyTo: { type: Types.ObjectId, ref: "Collaboration" }, // if reply to another note
  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: Number,
});

const bulkAction = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },
  SID: { type: Types.ObjectId, ref: "Staff", required: true },
  action: Number, // 1-stage change, 2-send notification, 3-tag, 4-archive, 5-reject

  TA: [{ type: Types.ObjectId, ref: "Applicant" }], // Target applicants affected
  targetCount: Number,
  details: Schema.Types.Mixed, // Action details:{ newStage: 2 } or { tags: ["reviewed"] }

  status: Number, // 1-queued, 2-processing, 3-completed, 4-failed
  processedCount: { type: Number, default: 0 },
  failedCount: { type: Number, default: 0 },

  createdAt: { type: Number, default: () => Date.now() },
  completedAt: Number,
});

// Recruiters save their search criteria to quickly find candidates
const savedSearch = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },
  SID: { type: Types.ObjectId, ref: "Staff", required: true },
  name: String, // "Senior React Developers in Tashkent"
  // Search criteria (mirrors Resume search filters)
  criteria: {
    region: Number, // 13 numbers for regions and other numbers for specific district
    skills: [String],
    experience: { min: Number, max: Number }, // years
    education: Number, // 1-school, 2-bachelors, 3-masters, 4-doctors
    jobType: Number,
    availability: String,
  },

  // Alert settings
  alertEnabled: { type: Boolean, default: false }, // notify when new matches appear
  frequency: Number, // 1-instant, 2-daily, 3-weekly

  lastRun: Number, // last time this search was executed
  matchCount: Number, // how many matches last time
  createdAt: { type: Number, default: () => Date.now() },
});

const talentPool = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },

  telents: [
    {
      RID: { type: Types.ObjectId, ref: "Resume", required: true }, // talent resume
      source: Number, // 1-"previous_applicant", 2-"proactive_search", 3-"referral"
      PID: { type: Types.ObjectId, ref: "Post" }, // post id if they previous applicant.
      // Categorization
      tags: [String], // "senior_dev", "marketing_expert", "potential_manager"
      rating: { type: Number, min: 1, max: 100 }, // company's internal rating

      // Notes from recruiters
      notes: [
        {
          text: String,
          addedBy: { type: Types.ObjectId, ref: "Staff" },
          addedAt: { type: Number, default: () => Date.now() },
        },
      ],
      availability: Number, // interest tracking : 1-immidiate, 2-1month, 3-3month, 4-passive

      // Engagement
      lastContacted: Number, // when company last reached out
      responded: Boolean, // did they respond to last outreach

      addedBy: { type: Types.ObjectId, ref: "Staff" },
      addedAt: { type: Number, default: () => Date.now() },
    },
  ],
});

const advertisement = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },
  // Ad content
  title: String,
  desc: String,
  image: String, // banner image URL
  link: String, // where ad clicks go

  // Ad placement
  placement: Number, // 1-homepage_banner, 2-search_sidebar, 3-job_page, 4-profile_page

  // Targeting (optional - show ads to specific audiences)
  targeting: {
    regions: [Number], // show in specific regions
    jobFields: [Number], // show to people interested in these fields
    experienceLevel: [Number], // "entry", "mid", "senior"
  },

  // Pricing based on model:
  model: Number, // 1-cpm, 2-cpc, 3-flat fee
  price: Number, // price per impression/click or total cost
  budget: Number, // total budget
  spent: { type: Number, default: 0 },

  // Performance tracking
  impressions: { type: Number, default: 0 }, // times shown
  clicks: { type: Number, default: 0 }, // times clicked

  // Schedule
  startDate: Number,
  endDate: Number,

  // Status
  status: Number, // 1-draft, 2-active, 3-closed, 4-paused, just like job post closed is used for completed/cancelled, paused for suspended
  rejectionReason: String, // if rejected then why.
  reviewedBy: { type: Types.ObjectId, ref: "Admin" }, // Admin review
  createdAt: { type: Number, default: () => Date.now() },
});

advertisement.index({ BID: 1, status: 1 });
advertisement.index({ status: 1, startDate: 1 }); // find active ads
advertisement.index({ placement: 1, status: 1 }); // get ads for specific placement

export const Business = model("Business", B);
export const Wallet = model("Wallet", WalletSchema);
export const Transaction = model("Transaction", TransactionSchema);
export const Invoice = model("Invoice", InvoiceSchema);
export const Staff = model("Staff", StaffSchema);
export const Post = model("Post", post);
export const Interview = model("Interview", interview);
export const Invite = model("Invite", InviteSchema);
export const MessageTemplate = model("MessageTemplate", messageTemplate);
export const Collaboration = model("Collaboration", collaboration);
export const BulkAction = model("BulkAction", bulkAction);
export const SavedSearch = model("SavedSearch", savedSearch);
export const TalentPool = model("TalentPool", talentPool);
export const Advertisement = model("Advertisement", advertisement);
