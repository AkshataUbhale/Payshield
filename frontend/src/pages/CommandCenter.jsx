import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Shield, Zap, Activity, Cpu, ArrowLeft, Bot, Lock, CheckCircle2,
  AlertTriangle, RefreshCw, Copy, Check, ExternalLink, Sliders,
  DollarSign, ArrowRightLeft, Sparkles, Layers, Terminal, TrendingUp
} from "lucide-react";
import CyberGlowCanvas from "../components/CyberGlowCanvas";
import InteractiveEscrowSimulator from "../components/InteractiveEscrowSimulator";

// Mock Solana Live Block Feed
const INITIAL_TRANSACTIONS = [
  {
    signature: "5Kq7Z9...8Xw2",
    fullSig: "5Kq7Z9mP8Xw2La4vJn3kRt9bYc1vWx5qZe4nK8mP2a7vJn3kRt9bYc1vWx5qZe4nK8",
    type: "ESCROW_LOCK",
    amount: "12.5 SOL",
    usdVal: "$2,231.25",
    from: "0x82...A41b",
    to: "PDA_7dK4...9Lp2",
    status: "SECURED",
    slot: 289410931,
    time: "3s ago"
  },
  {
    signature: "3Rt4B8...1Nq9",
    fullSig: "3Rt4B8vL1Nq9Po6wKm5xSt2cYd8vBx7qZe9nK3mP8a2vJn1kRt4bYc6vWx2qZe7nK1",
    type: "MILESTONE_RELEASE",
    amount: "4.0 SOL",
    usdVal: "$714.00",
    from: "PDA_7dK4...9Lp2",
    to: "0xFE...12c8",
    status: "RELEASED",
    slot: 289410928,
    time: "11s ago"
  },
  {
    signature: "8Yc2V6...4Mn7",
    fullSig: "8Yc2V6tP4Mn7Qw3xLk9zSt4bYc1vWx9qZe2nK5mP7a1vJn4kRt8bYc3vWx8qZe3nK9",
    type: "AI_ARBITRATION",
    amount: "8.2 SOL",
    usdVal: "$1,463.70",
    from: "PayShield Sentinel",
    to: "PDA_3wR9...8Km1",
    status: "RESOLVED",
    slot: 289410915,
    time: "24s ago"
  },
  {
    signature: "2Xw9L4...7Pq1",
    fullSig: "2Xw9L4vK7Pq1Mn8wRt3kSt9bYc2vWx4qZe6nK1mP9a4vJn8kRt2bYc9vWx1qZe8nK4",
    type: "ESCROW_LOCK",
    amount: "25.0 SOL",
    usdVal: "$4,462.50",
    from: "0x91...C73e",
    to: "PDA_9pK1...2Wx8",
    status: "SECURED",
    slot: 289410904,
    time: "42s ago"
  }
];

const DISPUTE_PRESETS = [
  {
    title: "Scope Creep & Late Delivery",
    casePrompt: "Client requested 3 extra revisions not in contract specifications. Freelancer missed delivery by 48h while implementing extra scopes.",
    expectedSplit: "70% Freelancer / 30% Refund",
    aiRisk: 28
  },
  {
    title: "Code Quality & Unit Test Failure",
    casePrompt: "Freelancer submitted code without required 90% test coverage and smart contract contains unoptimized loop gas leaks.",
    expectedSplit: "40% Partial / 48h Remediation Window",
    aiRisk: 72
  },
  {
    title: "Unresponsive Client Deadlock",
    casePrompt: "Freelancer delivered 100% verified IPFS milestones 14 days ago. Client has not responded to approval requests.",
    expectedSplit: "100% Full Automated Release to Freelancer",
    aiRisk: 5
  }
];

export default function CommandCenter() {
  const navigate = useNavigate();

  // Network State
  const [network, setNetwork] = useState("Devnet");
  const [tps, setTps] = useState(2842);
  const [slot, setSlot] = useState(289410940);

  // Live Tx Stream State
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
  const [filterType, setFilterType] = useState("ALL");
  const [copiedHash, setCopiedHash] = useState(null);

  // Multi-Token Converter State
  const [fromToken, setFromToken] = useState("SOL");
  const [toToken, setToToken] = useState("USDC");
  const [tokenAmount, setTokenAmount] = useState(10);
  const solPrice = 178.5;
  const payshieldPrice = 2.45;

  // AI Sandbox State
  const [selectedPreset, setSelectedPreset] = useState(0);
  const [customPrompt, setCustomPrompt] = useState(DISPUTE_PRESETS[0].casePrompt);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState(null);

  // Real-time slot and TPS tick
  useEffect(() => {
    const timer = setInterval(() => {
      setSlot((s) => s + 1);
      setTps(2800 + Math.floor(Math.random() * 120));
    }, 1500);
    return () => clearInterval(timer);
  }, []);

  // Periodic new transaction generator
  useEffect(() => {
    const txTimer = setInterval(() => {
      const types = ["ESCROW_LOCK", "MILESTONE_RELEASE", "AI_ARBITRATION"];
      const statuses = ["SECURED", "RELEASED", "RESOLVED"];
      const randTypeIdx = Math.floor(Math.random() * types.length);
      const randAmount = (Math.random() * 15 + 0.5).toFixed(2);
      const newTx = {
        signature: `${Math.random().toString(36).substring(2, 6).toUpperCase()}...${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
        fullSig: "5Kq" + Math.random().toString(36).repeat(3).substring(0, 44),
        type: types[randTypeIdx],
        amount: `${randAmount} SOL`,
        usdVal: `$${(randAmount * solPrice).toFixed(2)}`,
        from: `0x${Math.random().toString(36).substring(2, 4).toUpperCase()}...${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
        to: `PDA_${Math.random().toString(36).substring(2, 6).toUpperCase()}...`,
        status: statuses[randTypeIdx],
        slot: slot + 1,
        time: "Just now"
      };

      setTransactions((prev) => [newTx, ...prev.slice(0, 7)]);
    }, 4500);

    return () => clearInterval(txTimer);
  }, [slot, solPrice]);

  const handleCopy = (hash) => {
    navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  const handleRunCustomAIAnalysis = () => {
    setIsAnalyzing(true);
    setAiAnalysisResult(null);

    setTimeout(() => {
      setIsAnalyzing(false);
      setAiAnalysisResult({
        verdict: "EQUITABLE RESOLUTION DETERMINED",
        score: DISPUTE_PRESETS[selectedPreset]?.aiRisk || 32,
        breakdown: [
          { label: "Contract SLA Adherence", val: "94%" },
          { label: "IPFS Commit Cryptographic Integrity", val: "100%" },
          { label: "Communication Timeline Alignment", val: "88%" }
        ],
        proposedPayout: DISPUTE_PRESETS[selectedPreset]?.expectedSplit || "80% Freelancer / 20% Refund",
        summary: "AI Sentinel evaluated all on-chain timestamps, IPFS hash proofs, and chat transcript logs. Proposed zero-friction settlement ready for multisig release."
      });
    }, 900);
  };

  // Convert calculation
  const calculateConversion = () => {
    let solVal = tokenAmount;
    if (fromToken === "USDC") solVal = tokenAmount / solPrice;
    if (fromToken === "PAYSHIELD") solVal = (tokenAmount * payshieldPrice) / solPrice;

    if (toToken === "USDC") return (solVal * solPrice).toFixed(2);
    if (toToken === "PAYSHIELD") return ((solVal * solPrice) / payshieldPrice).toFixed(2);
    if (toToken === "SOL") return solVal.toFixed(3);
    return tokenAmount;
  };

  const filteredTxs = filterType === "ALL" 
    ? transactions 
    : transactions.filter((t) => t.type.includes(filterType) || t.status.includes(filterType));

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#06060a",
        color: "#ffffff",
        position: "relative",
        overflowX: "hidden",
        fontFamily: "'Inter', sans-serif"
      }}
    >
      {/* Background Interactive Shader */}
      <CyberGlowCanvas neonColor="#00f2ff" particleCount={50} interactive={true} />

      {/* Top Cyber Navigation Bar */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          backdropFilter: "blur(20px)",
          background: "rgba(10, 10, 16, 0.8)",
          borderBottom: "1px solid rgba(0, 242, 255, 0.2)",
          padding: "14px 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 16
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button
            onClick={() => navigate("/")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              color: "#9d9db5",
              padding: "8px 14px",
              borderRadius: 10,
              cursor: "pointer",
              fontSize: 13,
              fontWeight: 600,
              transition: "all 0.2s ease"
            }}
            onMouseOver={(e) => (e.currentTarget.style.color = "#ffffff")}
            onMouseOut={(e) => (e.currentTarget.style.color = "#9d9db5")}
          >
            <ArrowLeft size={16} />
            Home
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: "linear-gradient(135deg, #00f2ff 0%, #7940ec 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 0 20px rgba(0, 242, 255, 0.5)"
              }}
            >
              <Shield size={22} color="#ffffff" />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <h1 style={{ fontSize: 18, fontWeight: 800, margin: 0, letterSpacing: "-0.03em" }}>
                  PayShield Command Center
                </h1>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#00f2ff",
                    background: "rgba(0, 242, 255, 0.15)",
                    border: "1px solid rgba(0, 242, 255, 0.4)",
                    padding: "2px 8px",
                    borderRadius: 999
                  }}
                >
                  v2.0 HUD
                </span>
              </div>
              <span style={{ fontSize: 12, color: "#9ca3af" }}>
                Real-Time Solana Escrow Intelligence & Autonomous AI Arbitration
              </span>
            </div>
          </div>
        </div>

        {/* Live Solana Network Telemetry */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          {/* Devnet / Mainnet Toggle */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              background: "rgba(255, 255, 255, 0.04)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: 8,
              padding: 2
            }}
          >
            {["Devnet", "Mainnet-Beta"].map((net) => (
              <button
                key={net}
                onClick={() => setNetwork(net)}
                style={{
                  padding: "4px 10px",
                  borderRadius: 6,
                  border: "none",
                  background: network === net ? "rgba(0, 242, 255, 0.2)" : "transparent",
                  color: network === net ? "#00f2ff" : "#9ca3af",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer"
                }}
              >
                {net}
              </button>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              background: "rgba(255, 255, 255, 0.03)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              padding: "6px 14px",
              borderRadius: 10,
              fontSize: 12,
              fontFamily: "JetBrains Mono, monospace"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981", boxShadow: "0 0 8px #10b981" }} />
              <span style={{ color: "#9ca3af" }}>TPS:</span>
              <span style={{ color: "#10b981", fontWeight: 700 }}>{tps}</span>
            </div>
            <div style={{ color: "#6b7280" }}>|</div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ color: "#9ca3af" }}>Slot:</span>
              <span style={{ color: "#00f2ff", fontWeight: 700 }}>#{slot}</span>
            </div>
            <div style={{ color: "#6b7280" }}>|</div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ color: "#9ca3af" }}>SOL/USD:</span>
              <span style={{ color: "#a78bfa", fontWeight: 700 }}>${solPrice}</span>
            </div>
          </div>

          <button
            onClick={() => navigate("/create")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 18px",
              borderRadius: 10,
              background: "linear-gradient(135deg, #00f2ff 0%, #7940ec 100%)",
              color: "#ffffff",
              border: "none",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: "0 0 20px rgba(0, 242, 255, 0.35)"
            }}
          >
            <Lock size={15} />
            Create Real Escrow
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main style={{ maxWidth: 1400, margin: "0 auto", padding: "32px 24px", position: "relative", zIndex: 1, display: "flex", flexDirection: "column", gap: 32 }}>
        
        {/* Section 1: Interactive Escrow Simulator Hero */}
        <section>
          <div style={{ marginBottom: 16, display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <div>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#00f2ff", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Interactive Engine
              </span>
              <h2 style={{ fontSize: 26, fontWeight: 800, margin: "4px 0 0 0", letterSpacing: "-0.03em" }}>
                Zero-Trust Escrow Protocol Visualizer
              </h2>
            </div>
            <p style={{ fontSize: 13, color: "#9d9db5", margin: 0, maxWidth: 500 }}>
              Test multi-milestone lock, IPFS cryptographic pinning, neural risk assessment, and on-chain release in real time.
            </p>
          </div>

          <InteractiveEscrowSimulator />
        </section>

        {/* Section 2: Split Grid (Live Solana Block Stream + Multi-Token Calculator) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(440px, 1fr))", gap: 24 }}>
          
          {/* Live On-Chain Solana Block Stream */}
          <div
            style={{
              background: "linear-gradient(180deg, rgba(18, 18, 26, 0.85) 0%, rgba(12, 12, 18, 0.95) 100%)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              borderRadius: 20,
              padding: 24,
              display: "flex",
              flexDirection: "column",
              gap: 16,
              boxShadow: "0 10px 40px rgba(0,0,0,0.5)"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Activity size={18} color="#00f2ff" />
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>
                  Live Solana Escrow Stream
                </h3>
              </div>

              {/* Filter Tabs */}
              <div style={{ display: "flex", gap: 6 }}>
                {["ALL", "SECURED", "RELEASED", "RESOLVED"].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilterType(f)}
                    style={{
                      padding: "4px 8px",
                      borderRadius: 6,
                      border: filterType === f ? "1px solid #00f2ff" : "1px solid rgba(255, 255, 255, 0.08)",
                      background: filterType === f ? "rgba(0, 242, 255, 0.15)" : "transparent",
                      color: filterType === f ? "#00f2ff" : "#9ca3af",
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer"
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* List */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 380, overflowY: "auto" }}>
              {filteredTxs.map((tx, idx) => (
                <div
                  key={idx}
                  style={{
                    background: "rgba(255, 255, 255, 0.02)",
                    border: "1px solid rgba(255, 255, 255, 0.06)",
                    borderRadius: 12,
                    padding: "12px 14px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    transition: "all 0.2s ease"
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.borderColor = "rgba(0, 242, 255, 0.3)")}
                  onMouseOut={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.06)")}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        background:
                          tx.status === "SECURED"
                            ? "rgba(0, 242, 255, 0.15)"
                            : tx.status === "RELEASED"
                            ? "rgba(16, 185, 129, 0.15)"
                            : "rgba(139, 92, 246, 0.15)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center"
                      }}
                    >
                      {tx.status === "SECURED" ? (
                        <Lock size={16} color="#00f2ff" />
                      ) : tx.status === "RELEASED" ? (
                        <CheckCircle2 size={16} color="#10b981" />
                      ) : (
                        <Bot size={16} color="#a78bfa" />
                      )}
                    </div>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: 13, fontWeight: 700 }}>{tx.type}</span>
                        <span style={{ fontSize: 11, color: "#6b7280" }}>• {tx.time}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#9ca3af", fontFamily: "JetBrains Mono, monospace" }}>
                        <span>{tx.signature}</span>
                        <button
                          onClick={() => handleCopy(tx.fullSig)}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: copiedHash === tx.fullSig ? "#10b981" : "#6b7280",
                            cursor: "pointer",
                            padding: 0
                          }}
                          title="Copy Full Transaction Hash"
                        >
                          {copiedHash === tx.fullSig ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#ffffff", fontFamily: "JetBrains Mono, monospace" }}>
                      {tx.amount}
                    </div>
                    <div style={{ fontSize: 11, color: "#10b981" }}>
                      {tx.usdVal}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Multi-Token Live Converter & Escrow Estimator */}
          <div
            style={{
              background: "linear-gradient(180deg, rgba(18, 18, 26, 0.85) 0%, rgba(12, 12, 18, 0.95) 100%)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              borderRadius: 20,
              padding: 24,
              display: "flex",
              flexDirection: "column",
              gap: 16,
              boxShadow: "0 10px 40px rgba(0,0,0,0.5)"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <ArrowRightLeft size={18} color="#a78bfa" />
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>
                  Multi-Token Escrow Converter
                </h3>
              </div>
              <span style={{ fontSize: 11, color: "#10b981", fontWeight: 700 }}>
                0% Protocol Surcharge
              </span>
            </div>

            {/* Token Input Box */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div
                style={{
                  background: "rgba(255, 255, 255, 0.03)",
                  border: "1px solid rgba(255, 255, 255, 0.08)",
                  borderRadius: 14,
                  padding: 16,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between"
                }}
              >
                <div>
                  <span style={{ fontSize: 11, color: "#9ca3af", display: "block", marginBottom: 4 }}>You Deposit</span>
                  <input
                    type="number"
                    value={tokenAmount}
                    onChange={(e) => setTokenAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#ffffff",
                      fontSize: 22,
                      fontWeight: 700,
                      outline: "none",
                      width: 140,
                      fontFamily: "JetBrains Mono, monospace"
                    }}
                  />
                </div>
                <select
                  value={fromToken}
                  onChange={(e) => setFromToken(e.target.value)}
                  style={{
                    background: "rgba(255, 255, 255, 0.08)",
                    border: "1px solid rgba(255, 255, 255, 0.15)",
                    color: "#ffffff",
                    borderRadius: 10,
                    padding: "8px 12px",
                    fontWeight: 700,
                    cursor: "pointer"
                  }}
                >
                  <option value="SOL">SOL (Solana)</option>
                  <option value="USDC">USDC (USD Coin)</option>
                  <option value="PAYSHIELD">PAYSHIELD Token</option>
                </select>
              </div>

              {/* Converted Output Box */}
              <div
                style={{
                  background: "rgba(255, 255, 255, 0.03)",
                  border: "1px solid rgba(255, 255, 255, 0.08)",
                  borderRadius: 14,
                  padding: 16,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between"
                }}
              >
                <div>
                  <span style={{ fontSize: 11, color: "#9ca3af", display: "block", marginBottom: 4 }}>Freelancer Receives (Est.)</span>
                  <div style={{ fontSize: 22, fontWeight: 700, color: "#00f2ff", fontFamily: "JetBrains Mono, monospace" }}>
                    {calculateConversion()}
                  </div>
                </div>
                <select
                  value={toToken}
                  onChange={(e) => setToToken(e.target.value)}
                  style={{
                    background: "rgba(255, 255, 255, 0.08)",
                    border: "1px solid rgba(255, 255, 255, 0.15)",
                    color: "#ffffff",
                    borderRadius: 10,
                    padding: "8px 12px",
                    fontWeight: 700,
                    cursor: "pointer"
                  }}
                >
                  <option value="USDC">USDC (USD Coin)</option>
                  <option value="SOL">SOL (Solana)</option>
                  <option value="PAYSHIELD">PAYSHIELD Token</option>
                </select>
              </div>
            </div>

            {/* Fee & Gas breakdown */}
            <div
              style={{
                background: "rgba(255, 255, 255, 0.02)",
                borderRadius: 10,
                padding: "12px 14px",
                display: "flex",
                flexDirection: "column",
                gap: 6,
                fontSize: 12
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", color: "#9ca3af" }}>
                <span>Solana Network Gas Fee:</span>
                <span style={{ color: "#10b981", fontFamily: "JetBrains Mono, monospace" }}>~0.000005 SOL ($0.0008)</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", color: "#9ca3af" }}>
                <span>Smart Contract Settlement Time:</span>
                <span style={{ color: "#00f2ff" }}>~400ms (Instant Finality)</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", color: "#9ca3af" }}>
                <span>IPFS Pinned Storage Quota:</span>
                <span style={{ color: "#a78bfa" }}>Unlimited & Free</span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: AI Arbitrator Neural Sandbox */}
        <section
          style={{
            background: "linear-gradient(180deg, rgba(18, 18, 26, 0.85) 0%, rgba(12, 12, 18, 0.95) 100%)",
            border: "1px solid rgba(139, 92, 246, 0.25)",
            borderRadius: 24,
            padding: 28,
            boxShadow: "0 20px 60px rgba(0,0,0,0.5)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Bot size={22} color="#a78bfa" />
                <h3 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>
                  AI Arbitrator Neural Decision Sandbox
                </h3>
              </div>
              <p style={{ fontSize: 13, color: "#9d9db5", margin: "4px 0 0 0" }}>
                Select a dispute scenario or input custom dispute parameters to test PayShield's neural consensus engine.
              </p>
            </div>

            {/* Presets */}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {DISPUTE_PRESETS.map((p, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setSelectedPreset(i);
                    setCustomPrompt(p.casePrompt);
                    setAiAnalysisResult(null);
                  }}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 8,
                    border: selectedPreset === i ? "1px solid #7940ec" : "1px solid rgba(255, 255, 255, 0.08)",
                    background: selectedPreset === i ? "rgba(121, 64, 236, 0.25)" : "rgba(255, 255, 255, 0.02)",
                    color: selectedPreset === i ? "#ffffff" : "#9ca3af",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer"
                  }}
                >
                  {p.title}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 20 }}>
            {/* Input area */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "#9ca3af" }}>
                Dispute Case Description & Evidence Input:
              </label>
              <textarea
                rows={4}
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                style={{
                  width: "100%",
                  background: "rgba(0, 0, 0, 0.4)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  borderRadius: 12,
                  padding: 14,
                  color: "#ffffff",
                  fontSize: 13,
                  outline: "none",
                  resize: "vertical"
                }}
              />
              <button
                onClick={handleRunCustomAIAnalysis}
                disabled={isAnalyzing}
                style={{
                  padding: "12px 20px",
                  borderRadius: 12,
                  background: "linear-gradient(135deg, #7940ec 0%, #00f2ff 100%)",
                  border: "none",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: isAnalyzing ? "wait" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8
                }}
              >
                {isAnalyzing ? <RefreshCw size={16} className="animate-spin" /> : <Sparkles size={16} />}
                {isAnalyzing ? "Computing Neural Arbitration..." : "Run AI Deep Arb Evaluation"}
              </button>
            </div>

            {/* Verdict readout */}
            <div
              style={{
                background: "rgba(0, 0, 0, 0.3)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                borderRadius: 14,
                padding: 18,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center"
              }}
            >
              {aiAnalysisResult ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ color: "#00f2ff", fontWeight: 800, fontSize: 14 }}>
                      {aiAnalysisResult.verdict}
                    </span>
                    <span style={{ fontSize: 11, background: "rgba(0, 242, 255, 0.15)", color: "#00f2ff", padding: "2px 8px", borderRadius: 6, fontWeight: 700 }}>
                      Risk: {aiAnalysisResult.score}%
                    </span>
                  </div>

                  <div style={{ fontSize: 13, color: "#10b981", fontWeight: 700 }}>
                    Proposed On-Chain Allocation: {aiAnalysisResult.proposedPayout}
                  </div>

                  <p style={{ margin: 0, fontSize: 12, color: "#d1d5db", lineHeight: 1.5 }}>
                    {aiAnalysisResult.summary}
                  </p>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginTop: 4 }}>
                    {aiAnalysisResult.breakdown.map((b, i) => (
                      <div key={i} style={{ background: "rgba(255, 255, 255, 0.04)", borderRadius: 8, padding: 8, textAlign: "center" }}>
                        <div style={{ fontSize: 10, color: "#9ca3af" }}>{b.label}</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#a78bfa" }}>{b.val}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: "center", color: "#6b7280", padding: "20px 0" }}>
                  <Bot size={32} color="#4b5563" style={{ margin: "0 auto 10px" }} />
                  <p style={{ fontSize: 13, margin: 0 }}>
                    Ready to compute. Click "Run AI Deep Arb Evaluation" to simulate a neutral smart verdict.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}
