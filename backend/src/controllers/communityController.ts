import { type Request, type Response } from "express";
import CommunityPoll from "../models/CommunityPoll.js";
import User from "../models/User.js";
import { type AuthRequest } from "../middleware/authMiddleware.js";

// Basic SSE setup for live notifications
let clients: Response[] = [];

export const streamNotifications = (req: Request, res: Response) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const keepAlive = setInterval(() => {
    res.write(":\n\n");
  }, 30000);

  clients.push(res);

  req.on("close", () => {
    clearInterval(keepAlive);
    clients = clients.filter((client) => client !== res);
  });
};

const notifyClients = (message: any) => {
  clients.forEach((client) => {
    try {
      client.write(`data: ${JSON.stringify(message)}\n\n`);
    } catch {
      // client disconnected
    }
  });
};

// Seed realistic disputes if the court is empty
const seedInitialCommunityDisputes = async () => {
  const count = await CommunityPoll.countDocuments();
  if (count > 0) return;

  const sampleCases = [
    {
      disputeId: "DISP-SOL-8821",
      projectDetails: {
        title: "Solana AMM DEX Anchor Integration",
        description: "Develop Rust smart contract for liquidity pool swaps on Solana Devnet with TypeScript client integration.",
        category: "Smart Contracts",
        budget: 1500,
        clientPubkey: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
        freelancerPubkey: "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R",
      },
      clientClaim: "Integration tests failed during peak Devnet traffic; freelancer requested an additional 5 days after deadline.",
      freelancerExplanation: "RPC endpoints were severely rate-limited by Helius and QuickNode due to testnet outages, which was outside our control. The contract code is complete.",
      evidence: "GitHub PR #14 commit logs, Solana Explorer tx traces, RPC 429 response screenshots",
      aiOutcome: "AI Arbitrator recommends 65% payment to Freelancer (975 USDC) and 35% refund to Client (525 USDC) acknowledging external infrastructure delays.",
      mlSplit: {
        freelancerPercent: 65,
        clientPercent: 35,
        modelVersion: "rf-payment-split-1.0.0",
      },
      votes: {
        client: 6,
        freelancer: 14,
        split: 9,
      },
      voters: ["sample_voter_1", "sample_voter_2"],
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: "active",
    },
    {
      disputeId: "DISP-UI-4019",
      projectDetails: {
        title: "PayShield Web3 DApp Mobile Interface Redesign",
        description: "Complete responsive dark-mode UI with Phantom Wallet Adapter and real-time escrow tracking.",
        category: "Frontend UI/UX",
        budget: 800,
        clientPubkey: "2FfR7G6V4XhQ9Z2yL7wB5mK3pE1rT8sV9aC4xD2nJ5qE",
        freelancerPubkey: "8YvN2cM4xL7kQ1wB3pE5rT9sV6aC8xD4nJ2qE7wB9mK3",
      },
      clientClaim: "Milestone deliverable was submitted 4 days past scheduled due date, causing launch postponement.",
      freelancerExplanation: "Client revised the responsive breakpoint requirements and requested 3 additional wallet integrations mid-sprint without extending the milestone date.",
      evidence: "Figma revision history, Discord chat exports from Oct 12-18",
      aiOutcome: "AI Arbitrator finds mutual scope adjustment occurred and recommends 55% Freelancer / 45% Client split.",
      mlSplit: {
        freelancerPercent: 55,
        clientPercent: 45,
        modelVersion: "rf-payment-split-1.0.0",
      },
      votes: {
        client: 4,
        freelancer: 11,
        split: 7,
      },
      voters: ["sample_voter_3"],
      expiresAt: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000),
      status: "active",
    },
  ];

  await CommunityPoll.insertMany(sampleCases);
  console.log("✅ Seeded initial PayShield Community Court disputes.");
};

export const createPoll = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { disputeId, projectDetails, clientClaim, freelancerExplanation, evidence, aiOutcome, mlSplit } = req.body;

    if (!disputeId || !projectDetails || !aiOutcome) {
      res.status(400).json({ message: "Missing required fields (disputeId, projectDetails, aiOutcome)" });
      return;
    }

    // Check if a poll already exists for this dispute
    let poll = await CommunityPoll.findOne({ disputeId });
    if (poll) {
      poll.projectDetails = { ...poll.projectDetails, ...projectDetails };
      if (clientClaim) poll.clientClaim = clientClaim;
      if (freelancerExplanation) poll.freelancerExplanation = freelancerExplanation;
      if (evidence) poll.evidence = evidence;
      poll.aiOutcome = aiOutcome;
      if (mlSplit) poll.mlSplit = mlSplit;
      poll.status = "active";
      poll.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
      await poll.save();
      res.status(200).json(poll);
      return;
    }

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    poll = new CommunityPoll({
      disputeId,
      projectDetails: {
        title: projectDetails.title || "PayShield Disputed Contract",
        description: projectDetails.description || "Escrow milestone contested.",
        category: projectDetails.category || "Escrow Dispute",
        budget: Number(projectDetails.budget || 500),
        clientPubkey: projectDetails.clientPubkey,
        freelancerPubkey: projectDetails.freelancerPubkey,
      },
      clientClaim: clientClaim || projectDetails.description,
      freelancerExplanation: freelancerExplanation || "Awaiting formal counter-statement",
      evidence: evidence || "",
      aiOutcome: typeof aiOutcome === "string" ? aiOutcome : JSON.stringify(aiOutcome),
      mlSplit: mlSplit || {
        freelancerPercent: 50,
        clientPercent: 50,
        modelVersion: "rf-payment-split-1.0.0",
      },
      votes: { client: 0, freelancer: 0, split: 0 },
      voters: [],
      expiresAt,
      status: "active",
    });

    await poll.save();

    notifyClients({
      type: "NEW_POLL",
      title: "New Community Court Dispute",
      message: `A dispute for "${projectDetails.title}" has been escalated to Community Court!`,
      pollId: poll._id,
    });

    res.status(201).json(poll);
  } catch (error) {
    console.error("Error creating community poll:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

export const getActivePolls = async (_req: Request, res: Response): Promise<void> => {
  try {
    await seedInitialCommunityDisputes();

    const polls = await CommunityPoll.find().sort({ createdAt: -1 });
    res.status(200).json(polls);
  } catch (error) {
    console.error("Error fetching community polls:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

export const voteOnPoll = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { vote, publicKey } = req.body; // 'client', 'freelancer', or 'split'
    const voterKey = req.user?.id || publicKey || req.body.voterKey;

    if (!voterKey) {
      res.status(401).json({ message: "Please connect your wallet or sign in to vote." });
      return;
    }

    if (!["client", "freelancer", "split"].includes(vote)) {
      res.status(400).json({ message: "Invalid vote option. Choose client, freelancer, or split." });
      return;
    }

    const poll = await CommunityPoll.findById(id);
    if (!poll) {
      res.status(404).json({ message: "Community Court case not found." });
      return;
    }

    if (poll.voters.includes(voterKey)) {
      res.status(400).json({ message: "You have already cast your vote on this dispute case." });
      return;
    }

    poll.votes[vote as keyof typeof poll.votes] = (poll.votes[vote as keyof typeof poll.votes] || 0) + 1;
    poll.voters.push(voterKey);

    await poll.save();

    // Reward civic duty reputation to the voting user
    try {
      await User.findOneAndUpdate(
        { publicKey: voterKey },
        { $inc: { completenessScore: 5 } }
      );
    } catch {
      // User record update optional
    }

    notifyClients({
      type: "VOTE_CAST",
      pollId: poll._id,
      votes: poll.votes,
    });

    res.status(200).json(poll);
  } catch (error) {
    console.error("Error voting on poll:", error);
    res.status(500).json({ message: "Server Error" });
  }
};
