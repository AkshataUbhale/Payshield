import { type Response } from "express";
import { type AuthRequest } from "../middleware/authMiddleware.js";
import User from "../models/User.js";
import Project from "../models/Project.js";
import Dispute from "../models/Dispute.js";
import CommunityPoll from "../models/CommunityPoll.js";
import nacl from "tweetnacl";
import bs58 from "bs58";

// ── AI RECOMMENDATION ENGINE ──────────────────────────────────────────────────

// @desc    Get AI job recommendations for freelancer
// @route   GET /api/ai/recommendations/jobs
// @access  Private (Freelancer only)
export const getRecommendedJobs = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const freelancerPubkey = req.user.id;
    const freelancer = await User.findOne({ publicKey: freelancerPubkey });

    if (!freelancer) {
      res.status(404).json({ message: "Freelancer profile not found" });
      return;
    }

    const freelancerSkills: string[] = freelancer.skills || [];
    const openProjects = await Project.find({ status: "open" });

    // AI recommendation score algorithm
    const recommendations = openProjects.map((project: any) => {
      // 1. Skill overlap (60% weight)
      const projectText = `${project.title} ${project.description}`.toLowerCase();
      
      const matchedSkills = freelancerSkills.filter((skill: string) =>
        projectText.includes(skill.toLowerCase())
      );
      
      const skillScore = freelancerSkills.length > 0 
        ? Math.round((matchedSkills.length / Math.max(1, freelancerSkills.length)) * 100) 
        : 0;

      // 2. Budget match (20% weight)
      const projectBudget = project.budget;
      const freelancerRate = freelancer.hourlyRate || 30; // Default rate
      const expectedSize = freelancerRate * 20; // assumed 20h effort
      
      let budgetScore = 100;
      if (projectBudget < expectedSize) {
        budgetScore = Math.max(0, Math.round((projectBudget / expectedSize) * 100));
      } else {
        budgetScore = Math.max(0, Math.round(100 - ((projectBudget - expectedSize) / expectedSize) * 20));
      }

      // 3. Category matching (20% weight)
      const categories = ["frontend", "backend", "full stack", "blockchain", "design", "marketing"];
      let matchedCategory = "General";
      let categoryScore = 50;

      for (const cat of categories) {
        if (projectText.includes(cat)) {
          matchedCategory = cat.charAt(0).toUpperCase() + cat.slice(1);
          if (freelancerSkills.some((s: string) => s.toLowerCase().includes(cat))) {
            categoryScore = 100;
          }
          break;
        }
      }

      // Compute total weighted score
      const matchScore = Math.round((skillScore * 0.6) + (budgetScore * 0.2) + (categoryScore * 0.2));

      return {
        project: {
          id: project.projectId,
          title: project.title,
          description: project.description,
          budget: project.budget,
          deadline: project.deadline,
          clientPubkey: project.clientPubkey,
          status: project.status,
        },
        matchScore,
        category: matchedCategory,
        matchedSkills,
        missingSkills: freelancerSkills.filter((s: string) => !matchedSkills.includes(s)),
      };
    });

    // Sort by match score descending
    recommendations.sort((a: any, b: any) => b.matchScore - a.matchScore);

    res.status(200).json(recommendations);
  } catch (error) {
    console.error("AI recommendations error:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// @desc    Get AI freelancer recommendations for client job
// @route   GET /api/ai/recommendations/freelancers
// @access  Private (Client only)
export const getRecommendedFreelancers = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { projectId } = req.query;

    if (!projectId) {
      res.status(400).json({ message: "ProjectId is required" });
      return;
    }

    const project = await Project.findOne({ projectId: projectId as string });
    if (!project) {
      res.status(404).json({ message: "Project not found" });
      return;
    }

    const freelancers = await User.find({ role: "freelancer" });
    const projectText = `${project.title} ${project.description}`.toLowerCase();

    const recommendations = freelancers.map((freelancer: any) => {
      const skills: string[] = freelancer.skills || [];
      const matchedSkills = skills.filter((skill: string) =>
        projectText.includes(skill.toLowerCase())
      );

      // 1. Skill overlap (50% weight)
      const skillScore = skills.length > 0 
        ? Math.round((matchedSkills.length / Math.max(1, skills.length)) * 100)
        : 0;

      // 2. Rating & History (30% weight)
      const ratingScore = (freelancer.rating || 0) * 20; // 5 stars -> 100
      const completedJobsScore = Math.min(100, (freelancer.completedJobs || 0) * 10);
      const historyScore = Math.round((ratingScore * 0.7) + (completedJobsScore * 0.3));

      // 3. Rate Fit (20% weight)
      const freelancerRate = freelancer.hourlyRate || 30;
      const projectHourlyEquivalent = project.budget / 30;
      
      let rateScore = 100;
      if (freelancerRate > projectHourlyEquivalent) {
        rateScore = Math.max(0, Math.round((projectHourlyEquivalent / freelancerRate) * 100));
      }

      const matchScore = Math.round((skillScore * 0.5) + (historyScore * 0.3) + (rateScore * 0.2));

      return {
        freelancer: {
          publicKey: freelancer.publicKey,
          username: freelancer.username || "Anonymous Freelancer",
          avatarUrl: freelancer.avatarUrl,
          skills: freelancer.skills,
          hourlyRate: freelancer.hourlyRate,
          rating: freelancer.rating,
          reviewCount: freelancer.reviewCount,
          completedJobs: freelancer.completedJobs,
          bio: freelancer.bio,
        },
        matchScore,
        matchedSkills,
        missingSkills: skills.filter((s: string) => !matchedSkills.includes(s)),
      };
    });

    // Sort by match score descending
    recommendations.sort((a: any, b: any) => b.matchScore - a.matchScore);

    res.status(200).json(recommendations);
  } catch (error) {
    console.error("AI freelancer recommendations error:", error);
    res.status(500).json({ message: "Server Error" });
  }
};


// ── AI DISPUTE ARBITRATOR ─────────────────────────────────────────────────────

// @desc    Raise a new dispute
// @route   POST /api/ai/disputes/create
// @access  Private
export const createDispute = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { projectId, milestoneIndex, issue, evidence } = req.body;
    const raisedBy = req.user.id;

    if (!projectId || milestoneIndex === undefined || !issue) {
      res.status(400).json({ message: "Please provide projectId, milestoneIndex and issue" });
      return;
    }

    const disputeId = `D-${Math.floor(100000 + Math.random() * 900000)}`;

    const dispute = new Dispute({
      disputeId,
      projectId,
      milestoneIndex,
      raisedBy,
      issue,
      evidence,
      status: req.body.aiResolution ? "resolved_by_ai" : "under_review",
      messages: [
        {
          sender: "System",
          text: `Dispute raised by ${raisedBy.slice(0, 4)}...${raisedBy.slice(-4)}. Escrow funds locked. AI Arbitrator assigned.`,
          timestamp: new Date(),
        },
      ],
      aiResolution: req.body.aiResolution || undefined,
      auditLog: ["Dispute registered in PayShield network", "Milestone status set to DISPUTED", "AI Arbitrator initialized"],
    });

    await dispute.save();

    const project = await Project.findOne({ projectId });
    if (project) {
      project.status = "in_dispute";
      await project.save();
    }

    res.status(201).json(dispute);
  } catch (error) {
    console.error("Raise dispute error:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// @desc    Get active disputes for a user
// @route   GET /api/ai/disputes
// @access  Private
export const getDisputes = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const pubkey = req.user.id;

    const userProjects = await Project.find({
      $or: [{ clientPubkey: pubkey }, { freelancerPubkey: pubkey }]
    });

    const projectIds = userProjects.map((p: any) => p.projectId);

    const disputes = await Dispute.find({
      $or: [
        { projectId: { $in: projectIds } },
        { raisedBy: pubkey }
      ]
    });

    res.status(200).json(disputes);
  } catch (error) {
    console.error("Fetch disputes error:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// @desc    Post message in dispute thread
// @route   POST /api/ai/disputes/:disputeId/messages
// @access  Private
export const addDisputeMessage = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { disputeId } = req.params;
    const { message, signature, publicKey } = req.body;
    const sender = req.user.id;

    if (!message) {
      res.status(400).json({ message: "Message is required" });
      return;
    }

    const dispute = await Dispute.findOne({ disputeId: disputeId as string });
    if (!dispute) {
      res.status(404).json({ message: "Dispute not found" });
      return;
    }

    let isCryptographicallyVerified = false;

    // Verify signature using tweetnacl if provided
    if (signature && publicKey) {
      try {
        const messageBytes = new TextEncoder().encode(message);
        const signatureBytes = bs58.decode(signature);
        const publicKeyBytes = bs58.decode(publicKey);

        isCryptographicallyVerified = nacl.sign.detached.verify(
          messageBytes,
          signatureBytes,
          publicKeyBytes
        );
      } catch (err) {
        console.error("Signature verification failed:", err);
      }
    }

    const textToSave = isCryptographicallyVerified
      ? `${message} [🔒 Wallet Signed]`
      : message;

    dispute.messages.push({
      sender,
      text: textToSave,
      timestamp: new Date()
    });

    const verificationIndicator = isCryptographicallyVerified
      ? "🔒 [CRYPTOGRAPHICALLY VERIFIED]"
      : "⚠️ [UNVERIFIED STATEMENT]";

    dispute.auditLog.push(
      `New statement submitted by ${sender.slice(0, 4)}...${sender.slice(-4)}: ${verificationIndicator}`
    );
    await dispute.save();

    res.status(200).json(dispute);
  } catch (error) {
    console.error("Add dispute message error:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// @desc    Run AI Dispute arbitration analysis with Precedents & Ed25519 Signature
// @route   POST /api/ai/disputes/:disputeId/arbitrate
// @access  Private
export const arbitrateDisputeWithAI = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { disputeId } = req.params;
    const dispute = await Dispute.findOne({ disputeId: disputeId as string });

    if (!dispute) {
      res.status(404).json({ message: "Dispute not found" });
      return;
    }

    const project = await Project.findOne({ projectId: dispute.projectId });
    const allEvidence = dispute.messages.map((m: any) => `${m.sender}: ${m.text}`).join("\n");

    const ragResult = await RAGService.arbitrateWithPrecedents({
      disputeId: dispute.disputeId,
      projectName: project?.title || "PayShield Project",
      milestoneName: `Milestone ${dispute.milestoneIndex + 1}`,
      paymentAmount: project?.budget || 0,
      userRole: dispute.raisedBy === project?.clientPubkey ? "Client" : "Freelancer",
      complaint: dispute.issue,
      workExpected: project?.description || "Milestone deliverables",
      workDelivered: dispute.evidence || "Submitted repository/work artifacts",
      evidenceNotes: allEvidence,
    });

    const auditSteps = [
      "AI Dispute Analyzer: Compiling dispute history and cryptographic logs...",
      `AI Vector Search: Retrieved ${ragResult.citedPrecedents.length} precedent(s) from Qdrant/Memory vector engine.`,
      `AI Decision synthesized with ${ragResult.confidenceScore}% confidence score.`,
      `Ed25519 Oracle Signature generated: ${ragResult.oracleSignature?.signature?.slice(0, 16)}...`,
    ];

    dispute.aiResolution = {
      suggestion: `Release ${ragResult.suggestedSplit.freelancerPercent}% to Freelancer, refund ${ragResult.suggestedSplit.clientPercent}% to Client.`,
      splitPercentageFreelancer: ragResult.suggestedSplit.freelancerPercent,
      splitPercentageClient: ragResult.suggestedSplit.clientPercent,
      confidenceScore: ragResult.confidenceScore,
      rationale: ragResult.aiDecision,
      oracleSignature: ragResult.oracleSignature?.signature,
      oraclePubkey: ragResult.oracleSignature?.oraclePubkey,
      resolvedAt: new Date(),
    };

    dispute.status = "resolved_by_ai";
    dispute.auditLog = [...dispute.auditLog, ...auditSteps];
    await dispute.save();

    res.status(200).json(dispute);
  } catch (error) {
    console.error("AI Dispute arbitration error:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// @desc    Admin manual fallback arbitration
// @route   POST /api/ai/disputes/:disputeId/manual-override
// @access  Private (Admin only)
export const overrideArbitration = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { disputeId } = req.params;
    const { freelancerSplit, clientSplit, comments } = req.body;

    if (freelancerSplit === undefined || clientSplit === undefined) {
      res.status(400).json({ message: "Please provide freelancerSplit and clientSplit percentages" });
      return;
    }

    const dispute = await Dispute.findOne({ disputeId: disputeId as string });
    if (!dispute) {
      res.status(404).json({ message: "Dispute not found" });
      return;
    }

    dispute.aiResolution = {
      suggestion: `Manual Override: Release ${freelancerSplit}% to Freelancer, refund ${clientSplit}% to Client.`,
      splitPercentageFreelancer: freelancerSplit,
      splitPercentageClient: clientSplit,
      confidenceScore: 100,
      rationale: comments || "Resolved manually by administrative arbitrator.",
      resolvedAt: new Date()
    };

    dispute.status = "resolved_by_manual";
    dispute.auditLog.push(`Manual override activated by admin arbitrator`);
    dispute.auditLog.push(`Final resolution locked: Freelancer ${freelancerSplit}% / Client ${clientSplit}%`);

    await dispute.save();

    res.status(200).json(dispute);
  } catch (error) {
    console.error("Manual override error:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// @desc    Settle dispute when parties accept AI/ML resolution
// @route   POST /api/ai/disputes/:disputeId/settle
// @access  Private
export const settleDispute = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { disputeId } = req.params;
    const dispute = await Dispute.findOne({ disputeId: disputeId as string });
    if (!dispute) {
      res.status(404).json({ message: "Dispute not found" });
      return;
    }

    dispute.status = "resolved_by_ai";
    dispute.auditLog.push(`AI/ML Resolution accepted and settled by parties.`);
    await dispute.save();

    const project = await Project.findOne({ projectId: dispute.projectId });
    if (project) {
      project.status = "completed";
      await project.save();
    }

    res.status(200).json({ success: true, dispute, message: "Dispute settled successfully based on AI/ML evaluation." });
  } catch (error) {
    console.error("Settle dispute error:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// @desc    Escalate contested dispute to decentralized Community Court
// @route   POST /api/ai/disputes/:disputeId/escalate-community
// @access  Private
export const escalateDisputeToCommunity = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { disputeId } = req.params;
    const dispute = await Dispute.findOne({ disputeId: disputeId as string });
    if (!dispute) {
      res.status(404).json({ message: "Dispute not found" });
      return;
    }

    dispute.status = "escalated_to_community";
    dispute.auditLog.push(`Resolution contested. Escalated to PayShield Community Court for collective jury determination.`);
    await dispute.save();

    const project = await Project.findOne({ projectId: dispute.projectId });

    // Find or create CommunityPoll
    let poll = await CommunityPoll.findOne({ disputeId: dispute.disputeId });
    if (!poll) {
      poll = new CommunityPoll({
        disputeId: dispute.disputeId,
        projectDetails: {
          title: project?.title || `Project #${dispute.projectId}`,
          description: dispute.issue,
          category: project?.category || "Escrow Dispute",
          budget: project?.budget || 500,
          clientPubkey: project?.clientPubkey,
          freelancerPubkey: project?.freelancerPubkey,
        },
        clientClaim: dispute.issue,
        freelancerExplanation: "Contested AI ruling",
        evidence: dispute.evidence || "",
        aiOutcome: dispute.aiResolution?.rationale || dispute.aiResolution?.suggestion || "Contested AI & ML evaluation",
        mlSplit: {
          freelancerPercent: dispute.aiResolution?.splitPercentageFreelancer || 50,
          clientPercent: dispute.aiResolution?.splitPercentageClient || 50,
          modelVersion: "rf-payment-split-1.0.0",
        },
        votes: { client: 0, freelancer: 0, split: 0 },
        voters: [],
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        status: "active",
      });
      await poll.save();
    }

    res.status(200).json({ success: true, dispute, poll, message: "Dispute successfully escalated to Community Court." });
  } catch (error) {
    console.error("Escalate dispute error:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// ── FEATURE 1: AI CONTRACT & CLAUSE ASSISTANT (RAG) ───────────────────────────

import { RAGService } from "../services/rag/ragService.js";
import { SolanaRPCTools } from "../services/mcp/solanaTools.js";
import { GitHubProofOfWorkTools } from "../services/mcp/githubTools.js";
import { AgentService } from "../services/agentService.js";

// @desc    Explain a contract clause using RAG platform guidelines
// @route   POST /api/ai/contract/explain-clause
// @access  Public / Protected
export const explainContractClause = async (req: any, res: Response): Promise<void> => {
  try {
    const { clauseText, context } = req.body;
    if (!clauseText) {
      res.status(400).json({ message: "clauseText is required" });
      return;
    }

    const result = await RAGService.explainClause(clauseText, context);
    res.status(200).json(result);
  } catch (error: any) {
    console.error("Explain clause error:", error);
    res.status(500).json({ message: error.message || "Server Error" });
  }
};

// @desc    Audit a full draft contract against platform escrow standards
// @route   POST /api/ai/contract/audit-draft
// @access  Public / Protected
export const auditDraftContract = async (req: any, res: Response): Promise<void> => {
  try {
    const { title, description, budget, milestones } = req.body;
    const combinedTerms = `${title || ""} ${description || ""} ${(milestones || []).map((m: any) => `${m.title} ${m.description || ""}`).join(" ")}`;

    const rules = await RAGService.searchPlatformRules(combinedTerms, 3);
    const result = await RAGService.explainClause(combinedTerms, `Draft project for ${budget || "unspecified"} SOL`);

    res.status(200).json({
      auditStatus: "PASSED_WITH_RECOMMENDATIONS",
      riskLevel: result.riskLevel,
      explanation: result.explanation,
      matchedRules: rules,
    });
  } catch (error: any) {
    console.error("Audit draft contract error:", error);
    res.status(500).json({ message: error.message || "Server Error" });
  }
};

// ── FEATURE 2: AI DISPUTE ARBITRATOR PRECEDENTS (RAG) ─────────────────────────

// @desc    Arbitrate dispute with historical Web3 precedents
// @route   POST /api/ai/disputes/arbitrate-precedents
// @access  Public / Protected
export const arbitrateWithPrecedents = async (req: any, res: Response): Promise<void> => {
  try {
    const {
      projectName,
      milestoneName,
      paymentAmount,
      userRole,
      complaint,
      workExpected,
      workDelivered,
      evidenceNotes,
    } = req.body;

    const result = await RAGService.arbitrateWithPrecedents({
      projectName: projectName || "Unnamed Project",
      milestoneName: milestoneName || "Milestone 1",
      paymentAmount: paymentAmount || 0,
      userRole: userRole || "client",
      complaint: complaint || "",
      workExpected: workExpected || "",
      workDelivered: workDelivered || "",
      evidenceNotes,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    console.error("Arbitrate with precedents error:", error);
    res.status(500).json({ message: error.message || "Server Error" });
  }
};

// ── FEATURE 3 & 4: CONVERSATIONAL COPILOT (SOLANA RPC & GITHUB MCP) ───────────

// @desc    Chat with PayShield AI Copilot (orchestrates Solana RPC & GitHub tools)
// @route   POST /api/ai/agent/chat
// @access  Public / Protected
export const chatWithAgent = async (req: any, res: Response): Promise<void> => {
  try {
    const { message, history } = req.body;
    if (!message) {
      res.status(400).json({ message: "message is required" });
      return;
    }

    const response = await AgentService.processUserMessage(message, history || []);
    res.status(200).json(response);
  } catch (error: any) {
    console.error("Agent chat error:", error);
    res.status(500).json({ message: error.message || "Server Error" });
  }
};

// @desc    Direct Solana RPC Transaction Status Tool
// @route   GET /api/ai/tools/solana/tx/:signature
export const getSolanaTxStatus = async (req: any, res: Response): Promise<void> => {
  try {
    const { signature } = req.params;
    const status = await SolanaRPCTools.getTransactionStatus(signature);
    res.status(200).json(status);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Direct Solana RPC Balance Tool
// @route   GET /api/ai/tools/solana/balance/:address
export const getSolanaBalance = async (req: any, res: Response): Promise<void> => {
  try {
    const { address } = req.params;
    const balance = await SolanaRPCTools.getWalletBalance(address);
    res.status(200).json(balance);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Direct GitHub Proof of Work Audit Tool
// @route   POST /api/ai/tools/github/audit
export const auditGithubProofOfWork = async (req: any, res: Response): Promise<void> => {
  try {
    const { repo, milestoneCriteria, branch } = req.body;
    if (!repo) {
      res.status(400).json({ message: "repo is required" });
      return;
    }
    const audit = await GitHubProofOfWorkTools.auditProofOfWork(repo, milestoneCriteria || "", branch);
    res.status(200).json(audit);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

