import { model, Schema, Types } from "mongoose";

const applicant = new Schema({
  post: { type: Types.ObjectId, ref: "Post", required: true },
  BID: { type: Types.ObjectId, ref: "Business", required: true },
  CID: { type: Types.ObjectId, ref: "Resume", required: true }, // applicant user id
  appliedAt: { type: Number, default: () => Date.now() },
  stage: Number, // Current stage:1-applied, 2-screened, 3-interview, 4-rejected, 5-offered
  notes: [
    {
      text: String, // Notes by staff (array, not single string)
      addedBy: { type: Types.ObjectId, ref: "Staff" },
      addedAt: { type: Number, default: () => Date.now() },
    },
  ],
  tags: [String], // Tags for filtering
  interviews: [{ IID: Types.ObjectId, ref: "Interview" }],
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
export const Applicant = model("Applicant", applicant);
