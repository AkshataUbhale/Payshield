import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { SolanaRPCTools } from "./solanaTools.js";
import { GitHubProofOfWorkTools } from "./githubTools.js";
import { RAGService } from "../rag/ragService.js";

/**
 * PayShield MCP Server
 * Exposes GitHub, Solana, and RAG capabilities via the standardized Model Context Protocol.
 */
export const mcpServer = new Server({
  name: "payshield-mcp-server",
  version: "1.0.0",
}, {
  capabilities: {
    tools: {}
  }
});

// Define available tools
mcpServer.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "get_solana_tx",
        description: "Fetch transaction status, slot, block time, and confirmation details on the Solana Devnet ledger by signature.",
        inputSchema: {
          type: "object",
          properties: {
            signature: { type: "string", description: "The base58 encoded Solana transaction signature string (64-88 characters)." }
          },
          required: ["signature"]
        }
      },
      {
        name: "get_solana_balance",
        description: "Fetch real-time SOL balance and lamports for a given Solana public key wallet address.",
        inputSchema: {
          type: "object",
          properties: {
            address: { type: "string", description: "The base58 encoded Solana wallet address (32-44 characters)." }
          },
          required: ["address"]
        }
      },
      {
        name: "audit_github_pow",
        description: "Audit a freelancer's GitHub repository Proof of Work, validating commit authorship, PR diffs, and lines added/deleted.",
        inputSchema: {
          type: "object",
          properties: {
            repo: { type: "string", description: "The GitHub repository in owner/repo format or full URL (e.g. 'octocat/Hello-World')." },
            milestoneCriteria: { type: "string", description: "Deliverable description or acceptance criteria for the milestone." },
            freelancerEmail: { type: "string", description: "Optional email of freelancer to verify commit author identity." }
          },
          required: ["repo"]
        }
      },
      {
        name: "search_rules",
        description: "Perform vector semantic similarity search over PayShield platform escrow policies, refund guidelines, and dispute precedents.",
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string", description: "Search topic or clause to look up in the vector knowledge base." }
          },
          required: ["query"]
        }
      }
    ]
  };
});

// Handle tool execution requests
mcpServer.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  if (!args) {
    throw new Error("Arguments are required");
  }

  try {
    let result;
    switch (name) {
      case "get_solana_tx":
        if (!args.signature) throw new Error("signature parameter required");
        result = await SolanaRPCTools.getTransactionStatus(args.signature as string);
        break;
      case "get_solana_balance":
        if (!args.address) throw new Error("address parameter required");
        result = await SolanaRPCTools.getWalletBalance(args.address as string);
        break;
      case "audit_github_pow":
        if (!args.repo) throw new Error("repo parameter required");
        result = await GitHubProofOfWorkTools.auditProofOfWork(
          args.repo as string, 
          (args.milestoneCriteria as string) || "Deliverable audit", 
          { freelancerEmail: args.freelancerEmail as string }
        );
        break;
      case "search_rules":
        if (!args.query) throw new Error("query parameter required");
        result = await RAGService.searchPlatformRules(args.query as string, 3);
        break;
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
    
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
    };
  } catch (error: any) {
    return {
      content: [{ type: "text", text: `Error: ${error.message}` }],
      isError: true
    };
  }
});
