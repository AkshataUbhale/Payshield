import { useState, useEffect, useRef } from "react";
import {
  Shield, CheckCircle2, Lock, ArrowRight, Play, RefreshCw,
  Sparkles, Bot, AlertTriangle, FileCode2, Cpu, Zap, Activity,
  Coins, Layers, ExternalLink, Terminal, Sliders, Check, Volume2,
  VolumeX, ChevronRight, Copy, HelpCircle, Eye, ArrowLeftRight,
  UploadCloud, FileText, Wallet, CheckCircle, Clock, Hash,
  Send, X, Info, Plus, ChevronDown, CheckCheck, Scale
} from "lucide-react";

// Web Audio API Synth Sound Generator (Zero external dependencies)
function createSynthSound() {
  let ctx = null;

  const getContext = () => {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume();
    }
    return ctx;
  };

  return (type) => {
    try {
      const ac = getContext();
      if (!ac) return;

      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain);
      gain.connect(ac.destination);

      const now = ac.currentTime;

      if (type === "click") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(440, now + 0.05);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (type === "lock") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.15);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (type === "ai") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.linearRampToValueAtTime(980, now + 0.1);
        osc.frequency.linearRampToValueAtTime(680, now + 0.2);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === "success") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.08);
        osc.frequency.setValueAtTime(783.99, now + 0.16);
        osc.frequency.setValueAtTime(1046.50, now + 0.24);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.45);
      } else if (type === "dispute") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(350, now);
        osc.frequency.linearRampToValueAtTime(220, now + 0.2);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      }
    } catch (e) {
      // Audio might be blocked by browser policy before first user gesture
    }
  };
}

const playSound = createSynthSound();

export default function InteractiveEscrowSimulator({ embedded = false }) {
  // Simulator Navigation & Step
  // 0: Create & Lock (/create), 1: Submit Work (/submit), 2: AI Audit (/ai-audit), 3: Payment Approval (/approve), 4: Dispute Mediation (/dispute)
  const [currentStep, setCurrentStep] = useState(0);
  const [activeTab, setActiveTab] = useState("create"); // 'create' | 'submit' | 'audit' | 'approve' | 'dispute'

  // Contract & Escrow Configuration State
  const [contractTitle, setContractTitle] = useState("Solana DeFi Yield Aggregator Contract");
  const [amount, setAmount] = useState(5.5);
  const [milestonesCount, setMilestonesCount] = useState(3);
  const [freelancerAddress, setFreelancerAddress] = useState("0xFE12c8...12c8");
  const [clientAddress] = useState("0x82A41b...A41b");
  const [escrowPda, setEscrowPda] = useState("7dK49Lp29fKw98L1309Mn283KkL9213897463");

  // Submission State
  const [submissionNote, setSubmissionNote] = useState("Completed Milestone 1: Anchor smart contract codebase, automated test suite, and IPFS Merkle proofs.");
  const [ipfsCid, setIpfsCid] = useState("QmX8kL9vPzT7y2uR6wF5nE4mB1c9ZaQ");

  // AI Sentinel Audit State
  const [riskScore, setRiskScore] = useState(8);
  const [auditVerdict, setAuditVerdict] = useState(null);

  // General Simulation Controls
  const [isProcessing, setIsProcessing] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeTx, setActiveTx] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);
  const [showTerminal, setShowTerminal] = useState(false);

  // Live On-Chain Logs
  const [logs, setLogs] = useState([
    { id: 1, time: "00:00.01", type: "system", text: "PayShield Anchor Protocol v1.4.0 initialized on Solana Devnet." },
    { id: 2, time: "00:00.02", type: "info", text: "Escrow Program PDA: 7dK4...9Lp2 ready for simulated execution." },
    { id: 3, time: "00:00.03", type: "system", text: "Live Preview: Interacting with the real PayShield interface below." }
  ]);

  const autoPlayTimerRef = useRef(null);

  const playAudio = (type) => {
    if (soundEnabled) playSound(type);
  };

  const addLog = (type, text) => {
    const d = new Date();
    const timeStr = `${d.getMinutes().toString().padStart(2, "0")}:${d.getSeconds().toString().padStart(2, "0")}.${Math.floor(d.getMilliseconds() / 10).toString().padStart(2, "0")}`;
    setLogs((prev) => [
      { id: Date.now() + Math.random(), time: timeStr, type, text },
      ...prev.slice(0, 25)
    ]);
  };

  const generateTxHash = () => {
    const chars = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
    let hash = "";
    for (let i = 0; i < 44; i++) hash += chars.charAt(Math.floor(Math.random() * chars.length));
    return hash;
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(text);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Sync tab with step changes
  useEffect(() => {
    if (currentStep === 0) setActiveTab("create");
    else if (currentStep === 1) setActiveTab("submit");
    else if (currentStep === 2) setActiveTab("audit");
    else if (currentStep === 3) setActiveTab("approve");
    else if (currentStep === 4) setActiveTab("dispute");
  }, [currentStep]);

  // Action: Step 0 -> Lock Escrow
  const handleLockFunds = () => {
    setIsProcessing(true);
    playAudio("lock");
    const tx = generateTxHash();
    setActiveTx({ hash: tx, label: "deposit_escrow", amount, time: "Just now" });
    addLog("tx", `[TX] invoke: PayShield::deposit_escrow | Amount: ${amount} SOL -> PDA Vault`);

    setTimeout(() => {
      setCurrentStep(1);
      setActiveTab("submit");
      setIsProcessing(false);
      addLog("success", `[Anchor] Escrow Account created. ${amount} SOL locked in zero-trust smart contract.`);
    }, 600);
  };

  // Action: Step 1 -> Submit Work to IPFS
  const handleSubmitWork = () => {
    setIsProcessing(true);
    playAudio("click");
    const cid = "Qm" + Math.random().toString(36).substring(2, 12) + Math.random().toString(36).substring(2, 12);
    setIpfsCid(cid);
    addLog("info", `[IPFS] Deliverable package pinned: ipfs://${cid}`);
    addLog("tx", `[TX] invoke: PayShield::submit_deliverable | Hash: ${cid.substring(0, 12)}...`);

    setTimeout(() => {
      setCurrentStep(2);
      setActiveTab("audit");
      setIsProcessing(false);
      addLog("success", `[IPFS] Work submitted & cryptographic hash verified on-chain.`);
    }, 600);
  };

  // Action: Step 2 -> Run AI Sentinel Audit
  const handleRunAIAudit = () => {
    setIsProcessing(true);
    playAudio("ai");
    addLog("ai", `[AI Sentinel] Analyzing deliverable diffs, commit history & requirement alignment...`);

    setTimeout(() => {
      const generatedRisk = 8;
      setRiskScore(generatedRisk);
      setAuditVerdict({
        status: "APPROVED_FOR_RELEASE",
        confidence: "98.4%",
        summary: "Deliverable passes automated semantic analysis. 100% test coverage with zero contract vulnerabilities.",
        sentiment: "Highly Positive (0.94)",
        coverage: "98.2%",
        qualityScore: "A+"
      });
      setCurrentStep(3);
      setActiveTab("approve");
      setIsProcessing(false);
      addLog("ai", `[AI Sentinel] Audit completed. Risk: ${generatedRisk}% (Very Low). Confidence: 98.4%.`);
    }, 800);
  };

  // Action: Step 3 -> Release Payout
  const handleReleaseFunds = () => {
    setIsProcessing(true);
    playAudio("success");
    const tx = generateTxHash();
    setActiveTx({ hash: tx, label: "release_milestone", amount, time: "Just now" });
    addLog("tx", `[TX] invoke: PayShield::release_payout | ${amount} SOL transfer confirmed.`);

    setTimeout(() => {
      setIsProcessing(false);
      addLog("success", `[Anchor] ${amount} SOL released to Freelancer wallet. Escrow successfully completed!`);
    }, 600);
  };

  // Action: Trigger Dispute Mode
  const handleTriggerDispute = () => {
    setIsProcessing(true);
    playAudio("dispute");
    setCurrentStep(4);
    setActiveTab("dispute");
    setRiskScore(64);
    addLog("warn", `[Dispute] Scope alignment discrepancy raised. AI Arbitrator mediating...`);

    setTimeout(() => {
      setIsProcessing(false);
      addLog("ai", `[AI Arbitrator] Equitable settlement generated: 80% payout with 24h refinement window.`);
    }, 700);
  };

  // Action: Reset
  const handleReset = () => {
    playAudio("click");
    setCurrentStep(0);
    setActiveTab("create");
    setAuditVerdict(null);
    setRiskScore(8);
    setActiveTx(null);
    setIsProcessing(false);
    addLog("system", `[System] Simulator reset. Ready for new escrow simulation.`);
  };

  // Auto-play loop
  useEffect(() => {
    if (!autoPlay) {
      clearInterval(autoPlayTimerRef.current);
      return;
    }

    autoPlayTimerRef.current = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev === 0) {
          handleLockFunds();
          return 1;
        } else if (prev === 1) {
          handleSubmitWork();
          return 2;
        } else if (prev === 2) {
          handleRunAIAudit();
          return 3;
        } else if (prev === 3) {
          handleReleaseFunds();
          return 0;
        } else {
          handleReset();
          return 0;
        }
      });
    }, 3200);

    return () => clearInterval(autoPlayTimerRef.current);
  }, [autoPlay, amount]);

  return (
    <div
      style={{
        background: "linear-gradient(180deg, rgba(19, 19, 28, 0.98) 0%, rgba(12, 12, 18, 0.99) 100%)",
        border: "1px solid rgba(0, 242, 255, 0.25)",
        borderRadius: embedded ? 16 : 24,
        boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.8), 0 0 35px rgba(0, 242, 255, 0.15)",
        overflow: "hidden",
        position: "relative",
        color: "#ffffff"
      }}
    >
      {/* ═══════════════════════════════════════════════════════════════════
          1. BROWSER / APP CHROME BAR (Realistic Desktop Window Header)
      ═══════════════════════════════════════════════════════════════════ */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 20px",
          background: "rgba(10, 10, 16, 0.95)",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
          flexWrap: "wrap",
          gap: 12
        }}
      >
        {/* Window controls & live URL pill */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", gap: 6 }}>
            <span style={{ width: 11, height: 11, borderRadius: "50%", background: "#ef4444", display: "inline-block" }} />
            <span style={{ width: 11, height: 11, borderRadius: "50%", background: "#f59e0b", display: "inline-block" }} />
            <span style={{ width: 11, height: 11, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: 8,
              padding: "4px 12px",
              fontSize: 12,
              fontFamily: "JetBrains Mono, monospace",
              color: "#9ca3af"
            }}
          >
            <Lock size={12} color="#10b981" />
            <span style={{ color: "#e5e7eb" }}>app.payshield.fi</span>
            <span style={{ color: "#6b7280" }}>
              {activeTab === "create" && "/create"}
              {activeTab === "submit" && "/submit"}
              {activeTab === "audit" && "/ai-audit"}
              {activeTab === "approve" && "/approve"}
              {activeTab === "dispute" && "/dispute"}
            </span>
          </div>

          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              background: "rgba(0, 242, 255, 0.12)",
              color: "#00f2ff",
              border: "1px solid rgba(0, 242, 255, 0.3)",
              padding: "2px 8px",
              borderRadius: 999,
              letterSpacing: "0.05em",
              textTransform: "uppercase"
            }}
          >
            Solana Devnet Live Sandbox
          </span>
        </div>

        {/* Global Demo Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Sound Toggle */}
          <button
            onClick={() => {
              setSoundEnabled(!soundEnabled);
              playAudio("click");
            }}
            title={soundEnabled ? "Mute Web3 Audio" : "Enable Web3 Audio"}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 32,
              height: 32,
              borderRadius: 8,
              background: soundEnabled ? "rgba(0, 242, 255, 0.12)" : "rgba(255, 255, 255, 0.05)",
              color: soundEnabled ? "#00f2ff" : "#6b7280",
              border: soundEnabled ? "1px solid rgba(0, 242, 255, 0.3)" : "1px solid rgba(255, 255, 255, 0.1)",
              cursor: "pointer"
            }}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>

          {/* Auto-Demo */}
          <button
            onClick={() => {
              playAudio("click");
              setAutoPlay(!autoPlay);
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 14px",
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              background: autoPlay ? "rgba(0, 242, 255, 0.2)" : "rgba(255, 255, 255, 0.05)",
              color: autoPlay ? "#00f2ff" : "#d1d5db",
              border: autoPlay ? "1px solid #00f2ff" : "1px solid rgba(255, 255, 255, 0.1)"
            }}
          >
            <Play size={13} fill={autoPlay ? "#00f2ff" : "none"} />
            {autoPlay ? "Auto-Playing" : "Auto-Demo"}
          </button>

          {/* Reset */}
          <button
            onClick={handleReset}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 12px",
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 600,
              background: "rgba(255, 255, 255, 0.05)",
              color: "#9d9db5",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              cursor: "pointer"
            }}
          >
            <RefreshCw size={13} />
            Reset
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════
          2. LIFECYCLE STEPPER (Showing Real Stages of the Website Workflow)
      ═══════════════════════════════════════════════════════════════════ */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "14px 24px",
          background: "rgba(16, 16, 24, 0.8)",
          borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
          overflowX: "auto",
          gap: 12
        }}
      >
        {/* Step 1: Create & Lock */}
        <button
          onClick={() => {
            playAudio("click");
            setCurrentStep(0);
            setActiveTab("create");
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 14px",
            borderRadius: 10,
            background: activeTab === "create" ? "rgba(0, 242, 255, 0.15)" : "transparent",
            border: activeTab === "create" ? "1px solid #00f2ff" : "1px solid transparent",
            color: activeTab === "create" ? "#00f2ff" : currentStep > 0 ? "#10b981" : "#9ca3af",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap"
          }}
        >
          <span
            style={{
              width: 22,
              height: 22,
              borderRadius: "50%",
              background: currentStep > 0 ? "#10b981" : activeTab === "create" ? "#00f2ff" : "rgba(255,255,255,0.1)",
              color: "#0c0c12",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 11,
              fontWeight: 800
            }}
          >
            {currentStep > 0 ? <Check size={12} strokeWidth={3} /> : "1"}
          </span>
          1. Create & Lock Escrow
        </button>

        <ChevronRight size={14} color="rgba(255,255,255,0.2)" />

        {/* Step 2: Submit Work */}
        <button
          onClick={() => {
            playAudio("click");
            setCurrentStep(1);
            setActiveTab("submit");
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 14px",
            borderRadius: 10,
            background: activeTab === "submit" ? "rgba(139, 92, 246, 0.18)" : "transparent",
            border: activeTab === "submit" ? "1px solid #8b5cf6" : "1px solid transparent",
            color: activeTab === "submit" ? "#a78bfa" : currentStep > 1 ? "#10b981" : "#9ca3af",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap"
          }}
        >
          <span
            style={{
              width: 22,
              height: 22,
              borderRadius: "50%",
              background: currentStep > 1 ? "#10b981" : activeTab === "submit" ? "#8b5cf6" : "rgba(255,255,255,0.1)",
              color: "#0c0c12",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 11,
              fontWeight: 800
            }}
          >
            {currentStep > 1 ? <Check size={12} strokeWidth={3} /> : "2"}
          </span>
          2. Submit IPFS Work
        </button>

        <ChevronRight size={14} color="rgba(255,255,255,0.2)" />

        {/* Step 3: AI Sentinel Audit */}
        <button
          onClick={() => {
            playAudio("click");
            setCurrentStep(2);
            setActiveTab("audit");
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 14px",
            borderRadius: 10,
            background: activeTab === "audit" ? "rgba(0, 242, 255, 0.15)" : "transparent",
            border: activeTab === "audit" ? "1px solid #00f2ff" : "1px solid transparent",
            color: activeTab === "audit" ? "#00f2ff" : currentStep > 2 ? "#10b981" : "#9ca3af",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap"
          }}
        >
          <span
            style={{
              width: 22,
              height: 22,
              borderRadius: "50%",
              background: currentStep > 2 ? "#10b981" : activeTab === "audit" ? "#00f2ff" : "rgba(255,255,255,0.1)",
              color: "#0c0c12",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 11,
              fontWeight: 800
            }}
          >
            {currentStep > 2 ? <Check size={12} strokeWidth={3} /> : "3"}
          </span>
          3. AI Sentinel Audit
        </button>

        <ChevronRight size={14} color="rgba(255,255,255,0.2)" />

        {/* Step 4: Payment Approval */}
        <button
          onClick={() => {
            playAudio("click");
            setCurrentStep(3);
            setActiveTab("approve");
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 14px",
            borderRadius: 10,
            background: activeTab === "approve" ? "rgba(16, 185, 129, 0.18)" : "transparent",
            border: activeTab === "approve" ? "1px solid #10b981" : "1px solid transparent",
            color: activeTab === "approve" ? "#10b981" : currentStep === 3 ? "#10b981" : "#9ca3af",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap"
          }}
        >
          <span
            style={{
              width: 22,
              height: 22,
              borderRadius: "50%",
              background: activeTab === "approve" ? "#10b981" : "rgba(255,255,255,0.1)",
              color: "#0c0c12",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 11,
              fontWeight: 800
            }}
          >
            4
          </span>
          4. Release Payout
        </button>

        {/* Dispute Mode Button */}
        <button
          onClick={handleTriggerDispute}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 14px",
            borderRadius: 10,
            background: activeTab === "dispute" ? "rgba(239, 68, 68, 0.2)" : "rgba(239, 68, 68, 0.06)",
            border: activeTab === "dispute" ? "1px solid #ef4444" : "1px solid rgba(239, 68, 68, 0.2)",
            color: "#f87171",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
            marginLeft: "auto"
          }}
        >
          <AlertTriangle size={13} />
          AI Dispute Mode
        </button>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════
          3. REAL PAYSHIELD APP WORKSPACE PREVIEW (Actual In-Website Views)
      ═══════════════════════════════════════════════════════════════════ */}
      <div style={{ display: "flex", minHeight: 520 }}>
        
        {/* Real PayShield Mini-Sidebar */}
        <div
          style={{
            width: 210,
            background: "#13131c",
            borderRight: "1px solid rgba(255, 255, 255, 0.08)",
            padding: "20px 12px",
            display: "flex",
            flexDirection: "column",
            gap: 20,
            flexShrink: 0
          }}
        >
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "0 8px" }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                background: "linear-gradient(135deg, #00f2ff, #7940ec)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <Shield size={16} color="#ffffff" />
            </div>
            <span style={{ fontWeight: 800, fontSize: 15, letterSpacing: "-0.02em" }}>PayShield</span>
          </div>

          {/* Navigation Links */}
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: "#67677e", padding: "4px 8px" }}>
              ESCROW WORKFLOW
            </span>

            {/* Create Contract */}
            <div
              onClick={() => {
                playAudio("click");
                setCurrentStep(0);
                setActiveTab("create");
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 10px",
                borderRadius: 8,
                background: activeTab === "create" ? "rgba(121, 64, 236, 0.2)" : "transparent",
                color: activeTab === "create" ? "#a78bfa" : "#9d9db5",
                fontWeight: activeTab === "create" ? 700 : 500,
                fontSize: 12,
                cursor: "pointer"
              }}
            >
              <Lock size={14} />
              <span>Create Escrow</span>
            </div>

            {/* Submit Work */}
            <div
              onClick={() => {
                playAudio("click");
                setCurrentStep(1);
                setActiveTab("submit");
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 10px",
                borderRadius: 8,
                background: activeTab === "submit" ? "rgba(121, 64, 236, 0.2)" : "transparent",
                color: activeTab === "submit" ? "#a78bfa" : "#9d9db5",
                fontWeight: activeTab === "submit" ? 700 : 500,
                fontSize: 12,
                cursor: "pointer"
              }}
            >
              <Send size={14} />
              <span>Submit Work</span>
            </div>

            {/* AI Sentinel Audit */}
            <div
              onClick={() => {
                playAudio("click");
                setCurrentStep(2);
                setActiveTab("audit");
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 10px",
                borderRadius: 8,
                background: activeTab === "audit" ? "rgba(0, 242, 255, 0.15)" : "transparent",
                color: activeTab === "audit" ? "#00f2ff" : "#9d9db5",
                fontWeight: activeTab === "audit" ? 700 : 500,
                fontSize: 12,
                cursor: "pointer"
              }}
            >
              <Bot size={14} />
              <span>AI Sentinel</span>
            </div>

            {/* Approve Payment */}
            <div
              onClick={() => {
                playAudio("click");
                setCurrentStep(3);
                setActiveTab("approve");
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 10px",
                borderRadius: 8,
                background: activeTab === "approve" ? "rgba(16, 185, 129, 0.15)" : "transparent",
                color: activeTab === "approve" ? "#10b981" : "#9d9db5",
                fontWeight: activeTab === "approve" ? 700 : 500,
                fontSize: 12,
                cursor: "pointer"
              }}
            >
              <CheckCircle size={14} />
              <span>Approve Work</span>
            </div>

            {/* Disputes */}
            <div
              onClick={handleTriggerDispute}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 10px",
                borderRadius: 8,
                background: activeTab === "dispute" ? "rgba(239, 68, 68, 0.15)" : "transparent",
                color: activeTab === "dispute" ? "#f87171" : "#9d9db5",
                fontWeight: activeTab === "dispute" ? 700 : 500,
                fontSize: 12,
                cursor: "pointer"
              }}
            >
              <AlertTriangle size={14} />
              <span>Dispute Center</span>
            </div>
          </div>

          {/* User Wallet Info in Sidebar */}
          <div
            style={{
              marginTop: "auto",
              background: "rgba(255, 255, 255, 0.03)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              borderRadius: 10,
              padding: "10px",
              fontSize: 11
            }}
          >
            <div style={{ color: "#9ca3af", marginBottom: 2 }}>Connected Account</div>
            <div style={{ fontWeight: 700, color: "#00f2ff", fontFamily: "JetBrains Mono, monospace" }}>
              {clientAddress}
            </div>
            <div style={{ color: "#10b981", fontSize: 10, marginTop: 2 }}>
              42.5 SOL (Devnet)
            </div>
          </div>
        </div>

        {/* Real PayShield Screen Content Area */}
        <div style={{ flex: 1, background: "#0c0c12", display: "flex", flexDirection: "column" }}>
          
          {/* Topbar of the simulated app */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "14px 24px",
              borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
              background: "rgba(19, 19, 28, 0.5)"
            }}
          >
            <div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>
                {activeTab === "create" && "Create New Escrow Contract"}
                {activeTab === "submit" && "Submit Milestone Deliverables"}
                {activeTab === "audit" && "AI Sentinel Neural Risk Inspection"}
                {activeTab === "approve" && "Payment Approval & Milestone Release"}
                {activeTab === "dispute" && "AI Arbitration & Dispute Resolution"}
              </div>
              <div style={{ fontSize: 11, color: "#9d9db5" }}>
                {activeTab === "create" && "Dashboard / Create Escrow"}
                {activeTab === "submit" && "Dashboard / Submit Work"}
                {activeTab === "audit" && "AI Sentinel / Real-Time Audit"}
                {activeTab === "approve" && "Dashboard / Approve Payment"}
                {activeTab === "dispute" && "Disputes / Case Resolution"}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  fontSize: 11,
                  padding: "3px 10px",
                  borderRadius: 6,
                  background:
                    currentStep === 0
                      ? "rgba(245, 158, 11, 0.15)"
                      : currentStep === 3
                      ? "rgba(16, 185, 129, 0.15)"
                      : "rgba(0, 242, 255, 0.15)",
                  color:
                    currentStep === 0
                      ? "#f59e0b"
                      : currentStep === 3
                      ? "#10b981"
                      : "#00f2ff",
                  fontWeight: 700
                }}
              >
                {currentStep === 0 && "STATUS: DRAFT (UNLOCKED)"}
                {currentStep === 1 && "STATUS: ESCROW LOCKED (5.5 SOL)"}
                {currentStep === 2 && "STATUS: IPFS PINNED"}
                {currentStep === 3 && "STATUS: APPROVED & READY FOR PAYOUT"}
                {currentStep === 4 && "STATUS: DISPUTE MEDIATION ACTIVE"}
              </span>
            </div>
          </div>

          {/* SCREEN 1: CREATE ESCROW (/create) */}
          {activeTab === "create" && (
            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
              <div
                style={{
                  background: "linear-gradient(135deg, rgba(0, 242, 255, 0.08) 0%, rgba(121, 64, 236, 0.08) 100%)",
                  border: "1px solid rgba(0, 242, 255, 0.2)",
                  borderRadius: 14,
                  padding: 16,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Shield size={20} color="#00f2ff" />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>Anchor PDA Zero-Trust Escrow Vault</div>
                    <div style={{ fontSize: 11, color: "#9ca3af" }}>
                      Funds remain cryptographically locked in PDA <span style={{ color: "#00f2ff", fontFamily: "JetBrains Mono, monospace" }}>{escrowPda.slice(0, 16)}...</span> until milestones are verified.
                    </div>
                  </div>
                </div>
              </div>

              {/* Form Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, color: "#9d9db5", marginBottom: 6 }}>
                    Contract Project Title
                  </label>
                  <input
                    type="text"
                    value={contractTitle}
                    onChange={(e) => setContractTitle(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      borderRadius: 10,
                      background: "rgba(255, 255, 255, 0.03)",
                      border: "1px solid rgba(255, 255, 255, 0.12)",
                      color: "#ffffff",
                      fontSize: 13
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, color: "#9d9db5", marginBottom: 6 }}>
                    Escrow Vault Amount (SOL)
                  </label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                      step="0.5"
                      min="0.5"
                      style={{
                        flex: 1,
                        padding: "10px 14px",
                        borderRadius: 10,
                        background: "rgba(255, 255, 255, 0.03)",
                        border: "1px solid rgba(255, 255, 255, 0.12)",
                        color: "#ffffff",
                        fontSize: 13,
                        fontWeight: 700,
                        fontFamily: "JetBrains Mono, monospace"
                      }}
                    />
                    <span
                      style={{
                        padding: "10px 14px",
                        background: "rgba(0, 242, 255, 0.1)",
                        border: "1px solid rgba(0, 242, 255, 0.2)",
                        borderRadius: 10,
                        color: "#00f2ff",
                        fontWeight: 700,
                        fontSize: 12,
                        display: "flex",
                        alignItems: "center"
                      }}
                    >
                      SOL (~${(amount * 178.5).toFixed(2)})
                    </span>
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, color: "#9d9db5", marginBottom: 6 }}>
                    Freelancer Beneficiary Public Key
                  </label>
                  <input
                    type="text"
                    value={freelancerAddress}
                    onChange={(e) => setFreelancerAddress(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      borderRadius: 10,
                      background: "rgba(255, 255, 255, 0.03)",
                      border: "1px solid rgba(255, 255, 255, 0.12)",
                      color: "#ffffff",
                      fontSize: 13,
                      fontFamily: "JetBrains Mono, monospace"
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, color: "#9d9db5", marginBottom: 6 }}>
                    Milestone Breakdown Phases
                  </label>
                  <div style={{ display: "flex", gap: 8 }}>
                    {[1, 2, 3, 4].map((m) => (
                      <button
                        key={m}
                        onClick={() => {
                          playAudio("click");
                          setMilestonesCount(m);
                        }}
                        style={{
                          flex: 1,
                          padding: "9px 0",
                          borderRadius: 8,
                          background: milestonesCount === m ? "rgba(121, 64, 236, 0.3)" : "rgba(255, 255, 255, 0.03)",
                          border: milestonesCount === m ? "1px solid #7940ec" : "1px solid rgba(255, 255, 255, 0.08)",
                          color: milestonesCount === m ? "#ffffff" : "#9ca3af",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer"
                        }}
                      >
                        {m} Phase{m > 1 ? "s" : ""}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Interactive Submit Action */}
              <div style={{ marginTop: 10, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ fontSize: 12, color: "#9d9db5" }}>
                  Locking <strong style={{ color: "#00f2ff" }}>{amount} SOL</strong> creates a program derived account (PDA) on Solana Devnet.
                </div>

                <button
                  onClick={handleLockFunds}
                  disabled={isProcessing}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "12px 24px",
                    borderRadius: 12,
                    background: "linear-gradient(135deg, #00f2ff 0%, #7940ec 100%)",
                    border: "none",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                    boxShadow: "0 0 20px rgba(0, 242, 255, 0.3)"
                  }}
                >
                  <Lock size={15} />
                  {isProcessing ? "Deploying Anchor PDA..." : `Deploy & Lock ${amount} SOL Escrow`}
                </button>
              </div>
            </div>
          )}

          {/* SCREEN 2: SUBMIT WORK (/submit) */}
          {activeTab === "submit" && (
            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
              <div
                style={{
                  background: "rgba(139, 92, 246, 0.08)",
                  border: "1px solid rgba(139, 92, 246, 0.25)",
                  borderRadius: 14,
                  padding: 16,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <FileCode2 size={20} color="#a78bfa" />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>Submitting for Contract: {contractTitle}</div>
                    <div style={{ fontSize: 11, color: "#9ca3af" }}>
                      Locked Escrow: <strong style={{ color: "#10b981" }}>{amount} SOL</strong> • Milestone 1 of {milestonesCount}
                    </div>
                  </div>
                </div>
              </div>

              {/* IPFS Deliverables Dropzone Preview */}
              <div
                style={{
                  border: "2px dashed rgba(139, 92, 246, 0.35)",
                  borderRadius: 14,
                  padding: "28px 20px",
                  textAlign: "center",
                  background: "rgba(255, 255, 255, 0.01)"
                }}
              >
                <UploadCloud size={36} color="#a78bfa" style={{ margin: "0 auto 10px" }} />
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>
                  Pin Deliverables to Decentralized IPFS (Pinata)
                </div>
                <div style={{ fontSize: 12, color: "#9ca3af", maxWidth: 450, margin: "0 auto 16px" }}>
                  Attached files are cryptographically hashed and verified on-chain before milestone release.
                </div>

                {/* Attached File Mock Chips */}
                <div style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap" }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      background: "rgba(255, 255, 255, 0.05)",
                      border: "1px solid rgba(255, 255, 255, 0.1)",
                      borderRadius: 8,
                      padding: "6px 12px",
                      fontSize: 12
                    }}
                  >
                    <FileCode2 size={13} color="#00f2ff" />
                    <span>solana_anchor_dex.rs (48.2 KB)</span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      background: "rgba(255, 255, 255, 0.05)",
                      border: "1px solid rgba(255, 255, 255, 0.1)",
                      borderRadius: 8,
                      padding: "6px 12px",
                      fontSize: 12
                    }}
                  >
                    <FileText size={13} color="#10b981" />
                    <span>unit_test_coverage_report.pdf (1.4 MB)</span>
                  </div>
                </div>
              </div>

              {/* Submission Notes */}
              <div>
                <label style={{ display: "block", fontSize: 12, color: "#9d9db5", marginBottom: 6 }}>
                  Submission Summary & Deliverable Notes
                </label>
                <textarea
                  value={submissionNote}
                  onChange={(e) => setSubmissionNote(e.target.value)}
                  rows={2}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: 10,
                    background: "rgba(255, 255, 255, 0.03)",
                    border: "1px solid rgba(255, 255, 255, 0.12)",
                    color: "#ffffff",
                    fontSize: 12,
                    resize: "none"
                  }}
                />
              </div>

              {/* Actions */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#a78bfa" }}>
                  <Hash size={13} />
                  <span>CID: ipfs://{ipfsCid.slice(0, 16)}...</span>
                </div>

                <button
                  onClick={handleSubmitWork}
                  disabled={isProcessing}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "12px 24px",
                    borderRadius: 12,
                    background: "linear-gradient(135deg, #7940ec 0%, #00f2ff 100%)",
                    border: "none",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                    boxShadow: "0 0 20px rgba(121, 64, 236, 0.4)"
                  }}
                >
                  <Send size={15} />
                  {isProcessing ? "Pinning to IPFS & Anchor..." : "Upload & Pin Work Deliverable"}
                </button>
              </div>
            </div>
          )}

          {/* SCREEN 3: AI SENTINEL AUDIT (/ai-audit) */}
          {activeTab === "audit" && (
            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
              <div
                style={{
                  background: "linear-gradient(135deg, rgba(0, 242, 255, 0.1) 0%, rgba(16, 185, 129, 0.05) 100%)",
                  border: "1px solid rgba(0, 242, 255, 0.3)",
                  borderRadius: 14,
                  padding: 18,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: "rgba(0, 242, 255, 0.15)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center"
                    }}
                  >
                    <Bot size={22} color="#00f2ff" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 14 }}>
                      AI Sentinel Automated Code & Scope Verification
                    </div>
                    <div style={{ fontSize: 12, color: "#9ca3af" }}>
                      Neural evaluation of commit diffs, requirement coverage, and smart contract security.
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    background: "rgba(16, 185, 129, 0.15)",
                    border: "1px solid rgba(16, 185, 129, 0.3)",
                    padding: "6px 14px",
                    borderRadius: 8,
                    color: "#10b981",
                    fontWeight: 700,
                    fontSize: 12
                  }}
                >
                  AUDIT RESULT: VERIFIED SAFE
                </div>
              </div>

              {/* Metrics Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14 }}>
                <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.06)", borderRadius: 12, padding: 14 }}>
                  <span style={{ fontSize: 11, color: "#9ca3af", display: "block", marginBottom: 4 }}>SMART CONTRACT RISK</span>
                  <span style={{ fontSize: 18, fontWeight: 800, color: "#10b981" }}>{riskScore}% (Very Low)</span>
                </div>

                <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.06)", borderRadius: 12, padding: 14 }}>
                  <span style={{ fontSize: 11, color: "#9ca3af", display: "block", marginBottom: 4 }}>TEST COVERAGE</span>
                  <span style={{ fontSize: 18, fontWeight: 800, color: "#00f2ff" }}>98.2% Passing</span>
                </div>

                <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.06)", borderRadius: 12, padding: 14 }}>
                  <span style={{ fontSize: 11, color: "#9ca3af", display: "block", marginBottom: 4 }}>CODE QUALITY</span>
                  <span style={{ fontSize: 18, fontWeight: 800, color: "#a78bfa" }}>Grade A+ (Zero Vulns)</span>
                </div>

                <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.06)", borderRadius: 12, padding: 14 }}>
                  <span style={{ fontSize: 11, color: "#9ca3af", display: "block", marginBottom: 4 }}>AI CONFIDENCE</span>
                  <span style={{ fontSize: 18, fontWeight: 800, color: "#ffffff" }}>98.4%</span>
                </div>
              </div>

              {/* Semantic Analysis Verdict Box */}
              <div
                style={{
                  background: "rgba(0, 242, 255, 0.04)",
                  border: "1px solid rgba(0, 242, 255, 0.15)",
                  borderRadius: 12,
                  padding: 16
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 13, color: "#00f2ff", marginBottom: 6 }}>
                  AI Arbitrator Automated Recommendation:
                </div>
                <p style={{ fontSize: 12, color: "#d1d5db", margin: 0, lineHeight: 1.5 }}>
                  The submitted codebase fulfills 100% of Milestone 1 specifications. No unoptimized loops, reentrancy vectors, or breaking schema changes detected. Payout is cleared for instant client approval.
                </p>
              </div>

              {/* Actions */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                <button
                  onClick={handleRunAIAudit}
                  disabled={isProcessing}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "12px 24px",
                    borderRadius: 12,
                    background: "linear-gradient(135deg, #00f2ff 0%, #10b981 100%)",
                    border: "none",
                    color: "#0c0c12",
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: "pointer",
                    boxShadow: "0 0 20px rgba(0, 242, 255, 0.3)"
                  }}
                >
                  <CheckCheck size={16} />
                  {isProcessing ? "Re-Evaluating Semantic Diffs..." : "Proceed to Payment Approval"}
                </button>
              </div>
            </div>
          )}

          {/* SCREEN 4: PAYMENT APPROVAL (/approve) */}
          {activeTab === "approve" && (
            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
              <div
                style={{
                  background: "linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(0, 242, 255, 0.05) 100%)",
                  border: "1px solid rgba(16, 185, 129, 0.3)",
                  borderRadius: 14,
                  padding: 20,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 14
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: "rgba(16, 185, 129, 0.2)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center"
                    }}
                  >
                    <CheckCircle2 size={24} color="#10b981" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 15 }}>Milestone 1 Approved & Ready for Release</div>
                    <div style={{ fontSize: 12, color: "#9ca3af" }}>
                      Beneficiary: <span style={{ color: "#ffffff", fontFamily: "JetBrains Mono, monospace" }}>{freelancerAddress}</span>
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 11, color: "#9ca3af" }}>RELEASE AMOUNT</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: "#10b981", fontFamily: "JetBrains Mono, monospace" }}>
                    {amount} SOL
                  </div>
                </div>
              </div>

              {/* Deliverable Review Summary */}
              <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: 12, padding: 16 }}>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 10 }}>Verified Deliverable Package</div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#9ca3af", marginBottom: 6 }}>
                  <span>Contract Title:</span>
                  <span style={{ color: "#ffffff", fontWeight: 600 }}>{contractTitle}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#9ca3af", marginBottom: 6 }}>
                  <span>IPFS Storage Hash:</span>
                  <span style={{ color: "#00f2ff", fontFamily: "JetBrains Mono, monospace" }}>ipfs://{ipfsCid.slice(0, 22)}...</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#9ca3af" }}>
                  <span>AI Risk Verification:</span>
                  <span style={{ color: "#10b981", fontWeight: 700 }}>Passed (8% Risk, 98.4% Confidence)</span>
                </div>
              </div>

              {/* Payout Action */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 4 }}>
                <div style={{ fontSize: 12, color: "#9ca3af" }}>
                  Clicking release dispatches an on-chain instruction to Solana Anchor PDA to unlock {amount} SOL.
                </div>

                <button
                  onClick={handleReleaseFunds}
                  disabled={isProcessing}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "14px 28px",
                    borderRadius: 12,
                    background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                    border: "none",
                    color: "#ffffff",
                    fontWeight: 800,
                    fontSize: 14,
                    cursor: "pointer",
                    boxShadow: "0 0 25px rgba(16, 185, 129, 0.4)"
                  }}
                >
                  <CheckCircle size={16} />
                  {isProcessing ? "Broadcasting to Solana Devnet..." : `Approve & Release ${amount} SOL`}
                </button>
              </div>
            </div>
          )}

          {/* SCREEN 5: AI DISPUTE CENTER (/dispute) */}
          {activeTab === "dispute" && (
            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
              <div
                style={{
                  background: "linear-gradient(135deg, rgba(239, 68, 68, 0.12) 0%, rgba(245, 158, 11, 0.06) 100%)",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                  borderRadius: 14,
                  padding: 18,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: "rgba(239, 68, 68, 0.2)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center"
                    }}
                  >
                    <Scale size={22} color="#ef4444" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 14, color: "#f87171" }}>
                      AI Arbitrator Impartial Dispute Resolution
                    </div>
                    <div style={{ fontSize: 12, color: "#9ca3af" }}>
                      Case DISP-9482: Scope revision and mobile responsiveness discrepancy.
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    background: "rgba(239, 68, 68, 0.15)",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    padding: "6px 14px",
                    borderRadius: 8,
                    color: "#f87171",
                    fontWeight: 700,
                    fontSize: 12
                  }}
                >
                  DISPUTE ACTIVE
                </div>
              </div>

              {/* Case Details */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
                <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.06)", borderRadius: 12, padding: 14 }}>
                  <span style={{ fontSize: 11, color: "#9ca3af", display: "block", marginBottom: 4 }}>DISPUTED ESCROW</span>
                  <span style={{ fontSize: 16, fontWeight: 800, color: "#f59e0b" }}>{amount} SOL</span>
                </div>

                <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.06)", borderRadius: 12, padding: 14 }}>
                  <span style={{ fontSize: 11, color: "#9ca3af", display: "block", marginBottom: 4 }}>SCOPE COMPLETION</span>
                  <span style={{ fontSize: 16, fontWeight: 800, color: "#00f2ff" }}>85% Verified</span>
                </div>

                <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.06)", borderRadius: 12, padding: 14 }}>
                  <span style={{ fontSize: 11, color: "#9ca3af", display: "block", marginBottom: 4 }}>RECOMMENDED SETTLEMENT</span>
                  <span style={{ fontSize: 16, fontWeight: 800, color: "#10b981" }}>80% Freelancer / 20% Refund</span>
                </div>
              </div>

              {/* AI Ruling Card */}
              <div
                style={{
                  background: "rgba(239, 68, 68, 0.04)",
                  border: "1px solid rgba(239, 68, 68, 0.2)",
                  borderRadius: 12,
                  padding: 16
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 13, color: "#f87171", marginBottom: 6 }}>
                  AI Arbitrator Binding Synthesis:
                </div>
                <p style={{ fontSize: 12, color: "#d1d5db", margin: 0, lineHeight: 1.5 }}>
                  The freelancer completed the core smart contract logic and backend APIs, but omitted 1 secondary responsive breakpoint specified in initial contract clause §3.2. AI Sentinel recommends an immediate 80% milestone payout ({(amount * 0.8).toFixed(2)} SOL) with a 24-hour window to remediate the remaining 20%.
                </p>
              </div>

              {/* Actions */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <button
                  onClick={handleReset}
                  style={{
                    padding: "10px 18px",
                    borderRadius: 10,
                    background: "rgba(255, 255, 255, 0.05)",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                    color: "#9ca3af",
                    fontSize: 12,
                    cursor: "pointer"
                  }}
                >
                  Return to Normal Flow
                </button>

                <button
                  onClick={handleReleaseFunds}
                  disabled={isProcessing}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "12px 24px",
                    borderRadius: 12,
                    background: "linear-gradient(135deg, #f59e0b 0%, #10b981 100%)",
                    border: "none",
                    color: "#0c0c12",
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: "pointer",
                    boxShadow: "0 0 20px rgba(245, 158, 11, 0.3)"
                  }}
                >
                  <Scale size={16} />
                  {isProcessing ? "Executing Split Settlement..." : `Accept 80/20 Settlement (${(amount * 0.8).toFixed(2)} SOL)`}
                </button>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════
          4. LIVE SOLANA EVENT LOG DRAWER (Compact Real-Time Anchor Ticker)
      ═══════════════════════════════════════════════════════════════════ */}
      <div
        style={{
          background: "#08080d",
          borderTop: "1px solid rgba(255, 255, 255, 0.08)",
          padding: "12px 20px",
          fontFamily: "JetBrains Mono, monospace"
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            cursor: "pointer"
          }}
          onClick={() => setShowTerminal(!showTerminal)}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#00f2ff" }}>
            <Terminal size={14} />
            <span>Solana Anchor PDA Event Stream</span>
            {activeTx && (
              <span
                style={{
                  background: "rgba(0, 242, 255, 0.15)",
                  color: "#00f2ff",
                  padding: "1px 8px",
                  borderRadius: 4,
                  fontSize: 11
                }}
              >
                Tx: {activeTx.hash.slice(0, 8)}... ({activeTx.label})
              </span>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 11, color: "#6b7280" }}>
            <span>Cluster: Devnet</span>
            <span>TPS: 2,842</span>
            <span>{showTerminal ? "Hide Console ▼" : "Expand Console ▲"}</span>
          </div>
        </div>

        {showTerminal && (
          <div
            style={{
              marginTop: 10,
              maxHeight: 110,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 4,
              fontSize: 11,
              paddingTop: 8,
              borderTop: "1px solid rgba(255, 255, 255, 0.05)"
            }}
          >
            {logs.map((log) => (
              <div key={log.id} style={{ display: "flex", gap: 8 }}>
                <span style={{ color: "#6b7280", flexShrink: 0 }}>[{log.time}]</span>
                <span
                  style={{
                    color:
                      log.type === "success"
                        ? "#10b981"
                        : log.type === "tx"
                        ? "#00f2ff"
                        : log.type === "ai"
                        ? "#a78bfa"
                        : log.type === "warn"
                        ? "#f59e0b"
                        : "#9ca3af"
                  }}
                >
                  {log.text}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
