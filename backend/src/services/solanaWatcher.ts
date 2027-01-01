import { Connection, PublicKey } from "@solana/web3.js";
import { PROGRAM_ID } from "../config/solana.js";
import Project from "../models/Project.js";

let watcherSubscriptionId: number | null = null;

export const startSolanaWatcher = () => {
  if (process.env.ENABLE_SOLANA_WATCHER === "false") {
    console.log("ℹ️ Solana Watcher is disabled (ENABLE_SOLANA_WATCHER=false)");
    return;
  }

  if (watcherSubscriptionId !== null) {
    return; // Already initialized
  }

  const rpcUrl = process.env.SOLANA_RPC_URL || "https://api.devnet.solana.com";
  const config: { commitment: "confirmed"; wsEndpoint?: string } = { commitment: "confirmed" };
  if (process.env.SOLANA_WS_URL) {
    config.wsEndpoint = process.env.SOLANA_WS_URL;
  }

  try {
    const connection = new Connection(rpcUrl, config);

    console.log(`Starting Solana Watcher on ${rpcUrl}...`);
    console.log(`Watching Program ID: ${PROGRAM_ID.toBase58()}`);

    watcherSubscriptionId = connection.onProgramAccountChange(
      PROGRAM_ID,
      async (updatedAccountInfo: any) => {
        try {
          const pdaPubkey = updatedAccountInfo.accountId.toBase58();
          console.log(`📡 Detected on-chain Solana Escrow Account Change: ${pdaPubkey}`);

          // Match escrow PDA to project in database
          const project = await Project.findOne({ escrowPda: pdaPubkey });
          if (project && project.status === "open") {
            console.log(`⚡ Updating project ${project.projectId} status on-chain sync`);
          }
        } catch (subErr) {
          console.warn("Error processing account change:", subErr);
        }
      },
      "confirmed",
    );
  } catch (error: any) {
    console.warn("⚠️ Solana Watcher notice (WebSocket unavailable or offline):", error?.message || error);
  }
};

