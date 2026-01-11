export interface UserType {
  _id: string;
  username: string;
  phone: string;
  password: string;
  email: string;
  lastLogin: number;
  status: number; // 1-not verified, 2-verified, 3- suspended, 4-deleted.
  devices: {
    os: string;
    token: string;
    DT: string;
    lastActive: number;
  }[];
  createdAt: number;
  updatedAt: number;
}

export interface Resume {
  _id: string;
  CID: string;
  firstname: string; // firstname
  lastname: string; // lastname
  birthday: number; // as timestamp
  region: number; // one of the 13 regions
  address: string;
  bio: string;
  avatar: string; // profile img link
  bg: string; // bg img link
  langs: string[]; // name of the langs user speaks
  contact: {
    web: string;
    linkedin: string; // link to lenkdin
    telegram: string; // telegram link
    github: string; // link to github if available
    x: string; // link to x profile
    ig: string; // link to instagram
    phone: string;
  };
  objective: string;
  field: number;
  experience: {
    title: string;
    company: string;
    location: string;
    start: number; // unix timestamp
    end: number; // unix timestamp
    current: Boolean;
    desc: string;
  }[];
  education: {
    school: string;
    degree: string;
    field: string;
    start: number; // unix timestamp
    end: number; // unix timestamp
    grade: string;
    desc: string;
  }[];
  skills: string[]; // can be many things
  certs: {
    name: string; // certificate name
    org: string; // issued by
    issued: number; // issued date in timestamp.
    exp: number; // expiration date also unix timestamp.
    certId: string; // id
    link: string; // link of the file saved in our object storage.
  }[];
  interests: string[];
  jobpref: {
    jobtype: number; // 1 fulltime, 2 part time, 3 internship, 4 contract
    field: number[]; // IT, Marketing, etc.
    location: number[];
    min: number; // this is minimum salary
    max: number; // this is maximum salary
    remote: boolean;
  };
  profileCompletion: number; // new: light weight profile completeness score (0-100)
  headline: string; // new: short headline for quick recruiter glance (one-liner)
  // new: slug for quick SEO / unique profile link (short string;
  slug: string; // optional short url id
  status: number; // 1- employed, 2-searching job while employed, 3-fully unemployed,
  updatedAt: number;
}

export interface Applicant {
  _id: string;
  post: string;
  BID: string;
  CID: string; // conversation id
  RID: string; // resume user id
  appliedAt: number;
  stage: number; // Current stage:1-applied, 2-screened, 3-interview, 4-rejected, 5-offered
  notes: {
    text: string; // Notes by staff (array, not single string)
    addedBy: string;
    addedAt: number;
  }[];
  tags: string[]; // Tags for filtering
  interviews: { IID: string }[];
  // Extra answers to custom questions from job post
  answers: {
    questionLabel: string; // matches Post.extra.label
    answer: any; // can be string or array for multiple select
  }[];
  rating: number; // Rating by recruiters (optional)
  updatedAt: number; // timestamp
  source: string;
  referredBy: string; // if it is referred by a job seeker
}

export type StaffSchema = {
  _id: string;
  BID: string;
  email: string;
  password?: string;
  name?: string; // full name or just a name can be put here.
  avatar?: string; // profile img link
  bio?: string;
  role?: number; // 1- owner, 2- admin, 3 - recruiter, 4 - analyst, 5 - viewer.
  lastLogin?: number;
  did?: string;
  permissions?: {
    jobs: boolean;
    staff: boolean;
    applicants: boolean;
    analytics: boolean;
    billing: boolean;
  };
  status: Number; // 1- created, 2 - verified, 3 - suspended, 4 - deleted
  createdAt: number;
  updatedAt?: number;
};

export interface PostType {
  _id?: string;
  BID: string;
  SID: string;
  title: string;
  desc: string; // full job description
  requirements: string; // skills / qualifications
  benefits: string; // company perks
  whyUs: string; // company pitch or culture intro

  type: number; // 1 fulltime, 2 part time, 3 contract, 4 internship
  place: number; // 1 on site, 2 hybrid, 3 remote
  salary: {
    min: number;
    max: number;
  };
  field: number; // IT, Marketing, etc.
  industry: number; // optional
  experienceLevel: number; // 1 junior, 2 mid, 3 senior, 4 exec
  educationLevel: number; // bachelor, master, etc.
  gender?: string; // optional
  ageRange?: string; // optional text "20–35"
  region: number; // for filters (city or province)
  address: string; // address text or lat/lng
  externalLink?: string;

  companyName: string;
  companyLogo: string;

  tags?: string[];
  images?: string[];

  extra?: [
    {
      label: string;
      tur: number;
      options: string[];
      kerak: boolean;
    }
  ];
  pipeline: { name: string; stages: { name: string; order: number }[] };

  clicks?: number;
  saves?: number;
  applies?: number;
  views?: number;

  visibility: number; // 1 draft, 2 standard, 3 boosted, 4 urgent
  status: number; // 1 internal, 2 open, 3 paused, 4 closed

  createdAt: number;
  updatedAt: number;
  startDate: number;
  deadline: number;
  expiredAt: number;
  closedAt: number;
  publishedAt: number;
  pausedAt: number;
  pausedBy: string;
}

export interface BusinessType {
  _id: string;
  name: string; // name of the company in full
  tin: string;
  registration: string; // registratsiya raqami, ariza raqami
  registeredAt: number;
  address: string; // toliq addressi
  industry: string; // company type
  contact: {
    website: string; // if exists
    telegram: string; // if exists
    instagram: string; // if exists
    phone: string; // if exists
  };
  logo: string; // if exist, the link to the img in our object storage.
  size: number; // how many people work there
  bio: string; // information about the comp
  certs: string[]; // certs if
  status: number; // 0 - rejected, 1 - pending, 2 - verified, 3- suspended, 4 - deleted/terminated.
  verifiedAt: number;
  owner: string;
  verifiedVia: number; // 1- gov scrape, 2 - tin lookup, 3 - manual validation.
  pipeline?: { name: string; stages: { name: string; order: number }[] }[];
  WID: string;
  limits?: {
    activeJobs: number;
    staffSeats: number;
  };
  stats?: {
    posts: number; // job posts made by the company
    views: number; // overall views combined by all of the job posts
    applicants: number; // overall combined number of people who applied to this company
    hires: number; // total hires made by this company
  };
  createdAt: number;
  updatedAt: number;
  trial?: boolean;
}

export type PipelineType = {
  name: string;
  stages: { name: string; order: number }[];
};

export type SR<T> =
  | { status: true; data?: T }
  | { status: false; error: string; code?: string };

export const baseJobFilter = {
  status: 2, // open
  visibility: { $in: [2, 3, 4] }, // public
  expiredAt: { $gt: Date.now() }, // avoid expired jobs
};

export enum ReportStatus {
  PENDING = 1,
  UNDER_REVIEW = 2,
  RESOLVED = 3,
  DISMISSED = 4,
  ESCALATED = 5,
}

export interface Report {
  _id: string;
  TID: string;
  TT: number;

  reporter: string;
  reporterType: number;

  category: number;
  reason: string;
  evidence?: string[];

  severity: number;
  status: ReportStatus;

  reviewer?: string;
  reviewedAt?: number;
  reviewNotes?: string;

  action?: number;
  actionDetails?: string;

  createdAt: number;
  updatedAt?: number;
}

export interface AuditLog {
  _id: string;

  actor: string;
  actorEmail: string;
  actorRole: AdminRole;

  action: number;
  actionLabel: string;

  TT: number;
  TID?: string;
  targetLabel?: string;

  changes?: Record<string, { old: any; new: any }>;
  reason?: string;
  notes?: string;

  ip?: string;
  userAgent?: string;

  createdAt: number;
}
export enum InviteStatus {
  PENDING = 1,
  ACCEPTED = 2,
  EXPIRED = 3,
  CANCELLED = 4,
}

export interface AdminInvite {
  _id: string;
  email: string;
  role: AdminRole;
  permissions: AdminPermissions;
  token: string;

  invitedBy: string;
  status: InviteStatus;

  createdAt: number;
  expiresAt: number;
  acceptedAt?: number;
  cancelledAt?: number;
  cancelledBy?: string;
}
export interface AdminDevice {
  DT: "mobile" | "desktop" | "tablet";
  os: string;
  did: string;
  lastActive: number;
}

export interface TwoFactorConfig {
  enabled: boolean;
}

export interface Admin {
  _id: string;
  email: string;
  name?: string;
  bio?: string;
  avatar?: string;
  bg?: string;

  role: AdminRole;
  permissions: AdminPermissions;

  devices: AdminDevice[];
  twoFactor: TwoFactorConfig;

  lastLogin?: number;
  lastPasswordChange?: number;

  status: CommonStatus;

  createdBy?: string;
  suspendedBy?: string;
  suspendedAt?: number;
  suspendedReason?: string;

  createdAt: number;
  updatedAt?: number;
}
// Admin roles
export enum AdminRole {
  SUPER_ADMIN = 1,
  ADMIN = 2,
  MODERATOR = 3,
  ANALYST = 4,
  SUPPORT = 5,
}

// Generic status helpers
export enum CommonStatus {
  ACTIVE = 1,
  SUSPENDED = 2,
  DELETED = 3,
}
// Reusable permission block
export interface CrudPermission {
  view: boolean;
  edit: boolean;
  delete?: boolean;
  suspend?: boolean;
  approve?: boolean;
  reject?: boolean;
  verify?: boolean;
}

export interface AdminPermissions {
  clients: CrudPermission;
  businesses: CrudPermission;
  jobs: CrudPermission;
  reports: CrudPermission & {
    process?: boolean;
    resolve?: boolean;
    dismiss?: boolean;
  };
  analytics: {
    view: boolean;
    export: boolean;
  };
  system: {
    promoCodes: boolean;
    advertisements: boolean;
    announcements: boolean;
    settings: boolean;
  };
  admins: {
    invite: boolean;
    edit: boolean;
    suspend: boolean;
    delete: boolean;
  };
}
