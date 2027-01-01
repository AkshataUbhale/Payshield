import mongoose, { Schema, Document } from "mongoose";

export interface ICommunityPoll extends Document {
  disputeId: string;
  projectDetails: {
    title: string;
    description: string;
    category?: string;
    budget?: number;
    clientPubkey?: string;
    freelancerPubkey?: string;
  };
  clientClaim?: string;
  freelancerExplanation?: string;
  evidence?: string;
  aiOutcome: string;
  mlSplit?: {
    freelancerPercent: number;
    clientPercent: number;
    modelVersion?: string;
  };
  votes: {
    client: number;
    freelancer: number;
    split: number;
  };
  voters: string[];
  expiresAt: Date;
  status: "active" | "completed";
  createdAt: Date;
  updatedAt: Date;
}

const CommunityPollSchema: Schema = new Schema(
  {
    disputeId: { type: String, required: true, index: true },
    projectDetails: {
      title: { type: String, required: true },
      description: { type: String, required: true },
      category: { type: String, default: "Escrow Dispute" },
      budget: { type: Number, default: 500 },
      clientPubkey: { type: String },
      freelancerPubkey: { type: String },
    },
    clientClaim: { type: String },
    freelancerExplanation: { type: String },
    evidence: { type: String },
    aiOutcome: { type: String, required: true },
    mlSplit: {
      freelancerPercent: { type: Number, default: 50 },
      clientPercent: { type: Number, default: 50 },
      modelVersion: { type: String, default: "rf-payment-split-1.0.0" },
    },
    votes: {
      client: { type: Number, default: 0 },
      freelancer: { type: Number, default: 0 },
      split: { type: Number, default: 0 },
    },
    voters: [{ type: String }],
    expiresAt: { type: Date, required: true },
    status: { type: String, enum: ["active", "completed"], default: "active" },
  },
  { timestamps: true }
);

export default mongoose.model<ICommunityPoll>("CommunityPoll", CommunityPollSchema);

