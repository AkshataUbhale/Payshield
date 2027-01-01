import { GoogleGenAI } from "@google/genai";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { mcpServer } from "./mcp/mcpServer.js";
import dotenv from "dotenv";

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY || "";
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

// Initialize MCP Transport (In-Memory link between Client and Server)
const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
const mcpClient = new Client({
  name: "payshield-mcp-client",
  version: "1.0.0",
}, {
  capabilities: {}
});

// Start MCP Server and connect Client
mcpServer.connect(serverTransport).catch(console.error);
mcpClient.connect(clientTransport).catch(console.error);

export interface AgentChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface AgentChatResponse {
  reply: string;
  toolCallsExecuted: {
    toolName: string;
    input: any;
    output: any;
  }[];
  sources?: string[] | undefined;
}

export class AgentService {
  /**
   * Helper to execute a tool strictly via the MCP Protocol.
   */
  public static async executeToolViaMCP(name: string, args: any): Promise<any> {
    try {
      const response = await mcpClient.callTool({
        name,
        arguments: args
      });
      // Parse the standard MCP text content response
      if (response.content && (response.content as any[])[0] && (response.content as any[])[0].type === "text") {
        return JSON.parse((response.content as any[])[0].text);
      }
      return response;
    } catch (e: any) {
      return { error: e.message || "Failed to execute tool via MCP" };
    }
  }

  /**
   * Conversational Agent utilizing standard MCP for tool routing.
   */
  public static async processUserMessage(
    userMessage: string,
    _chatHistory: AgentChatMessage[] = []
  ): Promise<AgentChatResponse> {
    const executedTools: AgentChatResponse["toolCallsExecuted"] = [];
    const sources: string[] = [];

    if (!ai) {
      return {
        reply: "Gemini API key is not configured. Please set GEMINI_API_KEY in .env.",
        toolCallsExecuted: [],
      };
    }

    try {
      // Step 1: Query MCP Server dynamically to discover available tools
      const { tools } = await mcpClient.listTools();
      
      // Convert standard MCP tools schema to Gemini function declarations
      const functionDeclarations = tools.map((tool) => {
        const requiredFields = (tool.inputSchema as any)?.required || [];
        // Gemini expects properties object to omit "description" at the root level if it doesn't align perfectly, 
        // but we'll map the schema properties properly.
        const properties: Record<string, any> = {};
        const schemaProps = (tool.inputSchema as any)?.properties || {};
        
        for (const [key, value] of Object.entries(schemaProps)) {
          properties[key] = {
            type: ((value as any).type || "string").toUpperCase(),
            description: (value as any).description || ""
          };
        }

        return {
          name: tool.name,
          description: tool.description || "",
          parameters: {
            type: "OBJECT" as any,
            properties,
            required: requiredFields
          }
        };
      });

      // Step 2: Query Gemini passing the dynamically loaded tools
      let firstPass: any = null;
      const candidateModels = [
        "gemini-2.5-flash",
        "gemini-2.5-flash-lite",
        "gemini-flash-latest",
        "gemini-3.5-flash",
        "gemini-2.5-pro",
      ];
      for (const model of candidateModels) {
        try {
          firstPass = await ai.models.generateContent({
            model,
            contents: userMessage,
            config: {
              tools: [{ functionDeclarations }],
              systemInstruction: `You are PayShield AI Assistant, an autonomous agent. You have access to standardized MCP tools for Solana, GitHub, and RAG. If the user asks about a transaction, wallet, GitHub repo, or escrow rule, call the appropriate tool.`,
            },
          });
          if (firstPass) break;
        } catch {
          // try next model
        }
      }

      // Step 3: Check if Gemini decided to call any tools autonomously
      const functionCalls = firstPass?.functionCalls || [];

      if (functionCalls.length > 0) {
        for (const call of functionCalls) {
          const toolName = call.name;
          const toolArgs = call.args || {};
          
          // Execute via MCP
          const result = await this.executeToolViaMCP(toolName, toolArgs);
          
          executedTools.push({
            toolName,
            input: toolArgs,
            output: result,
          });

          if (toolName === "search_rules" && Array.isArray(result)) {
            result.forEach((r: any) => {
              if (r.id && r.title) sources.push(`${r.id}: ${r.title}`);
            });
          }
        }
      }

      // Fallback Heuristic Check if Gemini didn't trigger tool calls natively
      if (executedTools.length === 0) {
        const lower = userMessage.toLowerCase();
        
        const signatureMatch = userMessage.match(/[1-9A-HJ-NP-za-km-z]{64,88}/);
        if (signatureMatch && (lower.includes("tx") || lower.includes("transaction") || lower.includes("signature"))) {
          const res = await this.executeToolViaMCP("get_solana_tx", { signature: signatureMatch[0] });
          executedTools.push({ toolName: "get_solana_tx", input: { signature: signatureMatch[0] }, output: res });
        }

        const addressMatch = userMessage.match(/[1-9A-HJ-NP-za-km-z]{32,44}/);
        if (addressMatch && (lower.includes("balance") || lower.includes("sol") || lower.includes("wallet"))) {
          const res = await this.executeToolViaMCP("get_solana_balance", { address: addressMatch[0] });
          executedTools.push({ toolName: "get_solana_balance", input: { address: addressMatch[0] }, output: res });
        }

        const githubMatch = userMessage.match(/(?:github\.com\/)?([a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+)/);
        if (githubMatch && (lower.includes("github") || lower.includes("audit") || lower.includes("proof") || lower.includes("commit"))) {
          const res = await this.executeToolViaMCP("audit_github_pow", { repo: githubMatch[1], milestoneCriteria: userMessage });
          executedTools.push({ toolName: "audit_github_pow", input: { repo: githubMatch[1] }, output: res });
        }

        if (lower.includes("rule") || lower.includes("policy") || lower.includes("escrow") || lower.includes("refund") || lower.includes("arbitration")) {
          const res = await this.executeToolViaMCP("search_rules", { query: userMessage });
          executedTools.push({ toolName: "search_rules", input: { query: userMessage }, output: res });
        }
      }

      // Step 4: Synthesize tool outputs back to user
      const synthesisPrompt = `
User Query: "${userMessage}"

${
  executedTools.length > 0
    ? `MCP TOOL EXECUTION RESULTS:\n${JSON.stringify(executedTools, null, 2)}`
    : "No external tools were required."
}

Provide a clean, well-formatted, and helpful final response based strictly on the tool outputs.
- If Solana transaction was audited: Mention confirmation status, block slot, and fee.
- If Solana balance was queried: State the balance clearly in SOL.
- If GitHub Proof of Work was audited: Summarize total commits, PR diff lines changed, authorship verification, and milestone recommendation.
- If Platform Rules were searched: Summarize relevant clauses concisely.
`;

      const finalResponse = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: synthesisPrompt,
      });

      return {
        reply: finalResponse.text || firstPass.text || "Response generated successfully.",
        toolCallsExecuted: executedTools,
        sources: sources.length > 0 ? sources : undefined,
      };
    } catch (error: any) {
      console.error("AgentService MCP processing error:", error);
      return {
        reply: `PayShield MCP Agent error: ${error.message || error}`,
        toolCallsExecuted: executedTools,
      };
    }
  }
}
