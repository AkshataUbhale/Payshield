import { useState, useEffect, useRef, useId } from "react";
import { useNavigate } from "react-router-dom";
import {
  Shield, Zap, Lock, Globe, ArrowRight, CheckCircle, ChevronRight,
  Activity, Sparkles, Cpu, Play, Pause, Clock, Coins, Scale,
  Database, Check, ExternalLink, FileCheck, Eye, Users, Wallet,
  Send, Layers, HelpCircle, ArrowUpRight
} from "lucide-react";
import SoftAurora from "../components/SoftAurora";
import InteractiveEscrowSimulator from "../components/InteractiveEscrowSimulator";

// ── Laser Flow Lines (SVG animated lasers) ──────────────────────────────────
function LaserFlow() {
  const canvasRef = useRef(null);
  const animRef   = useRef(null);

  useEffect(() => {
    // Respect user reduced-motion preference
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const resize = () => {
      canvas.width  = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const COLORS = ["#00f2ff", "#7940ec", "#3b82f6", "#10b981", "#a855f7"];
    const beams = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      angle: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 1.0,
      length: 60 + Math.random() * 100,
      color: COLORS[i % COLORS.length],
      alpha: 0.25 + Math.random() * 0.4,
      width: 0.8 + Math.random() * 1.2,
      turn: (Math.random() - 0.5) * 0.012,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      beams.forEach(b => {
        b.angle += b.turn;
        b.x += Math.cos(b.angle) * b.speed;
        b.y += Math.sin(b.angle) * b.speed;

        // wrap
        if (b.x < -b.length) b.x = canvas.width + b.length;
        if (b.x > canvas.width + b.length) b.x = -b.length;
        if (b.y < -b.length) b.y = canvas.height + b.length;
        if (b.y > canvas.height + b.length) b.y = -b.length;

        const x2 = b.x - Math.cos(b.angle) * b.length;
        const y2 = b.y - Math.sin(b.angle) * b.length;

        const grad = ctx.createLinearGradient(x2, y2, b.x, b.y);
        grad.addColorStop(0, "transparent");
        grad.addColorStop(0.5, b.color + Math.round(b.alpha * 80).toString(16).padStart(2,"0"));
        grad.addColorStop(1, b.color + "ee");

        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = b.width;
        ctx.lineCap = "round";
        ctx.stroke();
      });

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "absolute", inset: 0,
        width: "100%", height: "100%",
        pointerEvents: "none", borderRadius: "inherit"
      }}
    />
  );
}

// ── Role-Specific Step Data for "How It Works" ──────────────────────────────
const WORKFLOW_STEPS = {
  client: [
    {
      n: 1,
      tag: "STEP 1 OF 5",
      title: "Connect Solana Wallet",
      badge: "Instant Authentication",
      badgeColor: "cyan",
      desc: "Link your Phantom, Solflare, or Backpack wallet in one click. No credit cards, lengthy sign-ups, or invasive KYC requirements.",
      actionLabel: "Client Action: Sign in securely with public key",
      deliverableStatus: "Ready for Smart Contract Initializer",
      codeSnippet: "wallet.connect() -> Pubkey: 8xG7...vQ2p",
      icon: Wallet
    },
    {
      n: 2,
      tag: "STEP 2 OF 5",
      title: "Deploy Escrow Contract",
      badge: "Non-Custodial Lock",
      badgeColor: "purple",
      desc: "Define the freelancer's wallet address, USDC payment amount, milestone scope, and delivery deadline. A dedicated Solana PDA escrow account is deployed on-chain.",
      actionLabel: "Client Action: Deposit funds to program-derived address",
      deliverableStatus: "Funds 100% Program-Guaranteed",
      codeSnippet: "anchor.methods.createEscrow(amount: 1500_USDC)",
      icon: Lock
    },
    {
      n: 3,
      tag: "STEP 3 OF 5",
      title: "Milestone & IPFS Deliverables",
      badge: "IPFS Verified",
      badgeColor: "green",
      desc: "The freelancer submits work deliverables directly pinned to IPFS with cryptographic CID hashing, ensuring work cannot be deleted, tampered with, or swapped.",
      actionLabel: "System Action: Cryptographic CID verification",
      deliverableStatus: "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
      codeSnippet: "ipfs.pin(deliverables) -> CID: QmXoy...6uco",
      icon: Database
    },
    {
      n: 4,
      tag: "STEP 4 OF 5",
      title: "Review & AI Sentinel Verification",
      badge: "AI Guardrail Check",
      badgeColor: "blue",
      desc: "Inspect deliverables inside the PayShield portal. Our automated AI Sentinel validates file integrity, milestone compliance, and contract alignment.",
      actionLabel: "Client Action: Review submission or request revisions",
      deliverableStatus: "Integrity Score: 99.4% Dispute-Free",
      codeSnippet: "aiSentinel.verify(milestoneId, deliverables)",
      icon: Shield
    },
    {
      n: 5,
      tag: "STEP 5 OF 5",
      title: "Sub-Second Payout Release",
      badge: "Instant Solana Settlement",
      badgeColor: "cyan",
      desc: "Approve milestone with one click. The Anchor smart contract releases USDC straight to the freelancer's wallet in under 400 milliseconds.",
      actionLabel: "Client Action: Release funds / Settle escrow",
      deliverableStatus: "Transaction Confirmed: 400ms Finality",
      codeSnippet: "anchor.methods.releasePayment() -> Settle 100%",
      icon: CheckCircle
    }
  ],
  freelancer: [
    {
      n: 1,
      tag: "STEP 1 OF 5",
      title: "Connect Solana Wallet",
      badge: "Direct Wallet Access",
      badgeColor: "cyan",
      desc: "Connect your Solana wallet to receive verified contract invites. You maintain full ownership of your earnings with zero middleman custody.",
      actionLabel: "Freelancer Action: Authenticate your wallet address",
      deliverableStatus: "Connected & Ready for Invites",
      codeSnippet: "wallet.connect() -> Pubkey: 4kL9...mP7e",
      icon: Wallet
    },
    {
      n: 2,
      tag: "STEP 2 OF 5",
      title: "Verify Locked Escrow Funds",
      badge: "0% Non-Payment Risk",
      badgeColor: "green",
      desc: "Before writing a single line of code or design, verify on-chain that 100% of the client's USDC is securely locked in the smart contract escrow.",
      actionLabel: "Freelancer Action: Inspect on-chain balance & terms",
      deliverableStatus: "Escrow Balance: 1,500 USDC Locked",
      codeSnippet: "escrowAccount.isFunded == true (Verified On-Chain)",
      icon: Shield
    },
    {
      n: 3,
      tag: "STEP 3 OF 5",
      title: "Build & Complete Milestones",
      badge: "Guaranteed Payout Terms",
      badgeColor: "purple",
      desc: "Focus on creating your best work with total peace of mind. PayShield protects you from arbitrary client cancellations and payment ghosting.",
      actionLabel: "Freelancer Action: Develop milestone deliverables",
      deliverableStatus: "Milestone 1/1: Scope in Progress",
      codeSnippet: "contract.status = 'IN_PROGRESS' (Locked Scope)",
      icon: Cpu
    },
    {
      n: 4,
      tag: "STEP 4 OF 5",
      title: "Pin Deliverables to IPFS",
      badge: "IPFS Verified",
      badgeColor: "green",
      desc: "Upload work files directly to decentralized IPFS storage. PayShield generates an immutable cryptographic proof of timely submission.",
      actionLabel: "Freelancer Action: Submit deliverable & generate CID",
      deliverableStatus: "Proof of Work CID: QmNno...9a8k",
      codeSnippet: "payShield.submitMilestone(ipfsCid: 'QmNno...9a8k')",
      icon: Database
    },
    {
      n: 5,
      tag: "STEP 5 OF 5",
      title: "Instant Earnings in USDC",
      badge: "0% Platform Cut",
      badgeColor: "cyan",
      desc: "Upon client approval, funds arrive in your Solana wallet instantly. Keep 100% of your earnings with zero 20% platform commission cuts.",
      actionLabel: "Freelancer Action: Instant access to liquid USDC",
      deliverableStatus: "Payout Received: 1,500 USDC (0% Fee)",
      codeSnippet: "wallet.balance += 1500.00_USDC (Sub-second)",
      icon: CheckCircle
    }
  ]
};

// ── Accessible How It Works Section Component ───────────────────────────────
function AccessibleHowItWorks() {
  const [role, setRole] = useState("client"); // 'client' | 'freelancer'
  const [activeStep, setActiveStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const intervalRef = useRef(null);

  const steps = WORKFLOW_STEPS[role];
  const currentStep = steps[activeStep] || steps[0];

  // Auto-advance every 4.5 seconds when playing
  useEffect(() => {
    if (!isPlaying) {
      clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = setInterval(() => {
      setActiveStep(prev => (prev + 1) % steps.length);
    }, 4500);

    return () => clearInterval(intervalRef.current);
  }, [isPlaying, steps.length, role]);

  const handleStepSelect = (index) => {
    setActiveStep(index);
  };

  const togglePlayPause = () => {
    setIsPlaying(prev => !prev);
  };

  // Keyboard navigation for step tabs
  const handleKeyDown = (e, index) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      const nextIndex = (index + 1) % steps.length;
      setActiveStep(nextIndex);
      document.getElementById(`step-tab-${nextIndex}`)?.focus();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      const prevIndex = (index - 1 + steps.length) % steps.length;
      setActiveStep(prevIndex);
      document.getElementById(`step-tab-${prevIndex}`)?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveStep(0);
      document.getElementById("step-tab-0")?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveStep(steps.length - 1);
      document.getElementById(`step-tab-${steps.length - 1}`)?.focus();
    }
  };

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto" }}>
      {/* Role Toggle + Accessibility Live Region */}
      <div style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        marginBottom: 36
      }}>
        {/* Role Toggle Switch */}
        <div
          role="radiogroup"
          aria-label="Select workflow perspective"
          style={{
            display: "inline-flex",
            background: "rgba(19, 19, 28, 0.9)",
            padding: 4,
            borderRadius: 9999,
            border: "1px solid rgba(0, 242, 255, 0.25)",
            boxShadow: "0 0 20px rgba(0, 0, 0, 0.5)"
          }}
        >
          <button
            type="button"
            role="radio"
            aria-checked={role === "client"}
            onClick={() => { setRole("client"); setActiveStep(0); }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 22px",
              borderRadius: 9999,
              fontSize: 14,
              fontWeight: 700,
              cursor: "pointer",
              border: "none",
              transition: "all 0.25s ease",
              background: role === "client" ? "linear-gradient(135deg, #00f2ff, #3b82f6)" : "transparent",
              color: role === "client" ? "#041520" : "#a1a1aa",
              boxShadow: role === "client" ? "0 0 16px rgba(0, 242, 255, 0.45)" : "none"
            }}
          >
            <Users size={16} aria-hidden="true" />
            Client Flow (Buyer)
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={role === "freelancer"}
            onClick={() => { setRole("freelancer"); setActiveStep(0); }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 22px",
              borderRadius: 9999,
              fontSize: 14,
              fontWeight: 700,
              cursor: "pointer",
              border: "none",
              transition: "all 0.25s ease",
              background: role === "freelancer" ? "linear-gradient(135deg, #a855f7, #7940ec)" : "transparent",
              color: role === "freelancer" ? "#ffffff" : "#a1a1aa",
              boxShadow: role === "freelancer" ? "0 0 16px rgba(168, 85, 247, 0.45)" : "none"
            }}
          >
            <Cpu size={16} aria-hidden="true" />
            Freelancer Flow (Talent)
          </button>
        </div>

        {/* Play/Pause Control + Step Indicator */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            type="button"
            onClick={togglePlayPause}
            aria-label={isPlaying ? "Pause automatic step progression" : "Play automatic step progression"}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 14px",
              borderRadius: 10,
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              color: "#e2e8f0",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.2s ease"
            }}
          >
            {isPlaying ? (
              <>
                <Pause size={14} color="#00f2ff" aria-hidden="true" />
                <span>Pause Auto-Play</span>
              </>
            ) : (
              <>
                <Play size={14} color="#10b981" aria-hidden="true" />
                <span>Resume Auto-Play</span>
              </>
            )}
          </button>

          <span
            aria-live="polite"
            style={{
              fontSize: 12,
              color: "var(--text-muted)",
              fontFamily: "JetBrains Mono, monospace",
              background: "rgba(0,0,0,0.4)",
              padding: "6px 12px",
              borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.06)"
            }}
          >
            Step {activeStep + 1} of {steps.length}
          </span>
        </div>
      </div>

      {/* Screen Reader Announcement for Role Change */}
      <div className="sr-only" aria-live="assertive">
        Showing {role === "client" ? "Client" : "Freelancer"} workflow. Current step {activeStep + 1}: {currentStep.title}.
      </div>

      {/* Stepper Interactive Layout */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr",
        gap: 24,
        background: "rgba(14, 18, 30, 0.85)",
        backdropFilter: "blur(20px)",
        border: "1px solid rgba(0, 242, 255, 0.2)",
        borderRadius: 20,
        padding: "32px 28px",
        boxShadow: "0 20px 40px rgba(0, 0, 0, 0.6)"
      }}>
        {/* Step Navigation Bar (Tablist) */}
        <div
          role="tablist"
          aria-label={`${role === "client" ? "Client" : "Freelancer"} step progression roadmap`}
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${steps.length}, 1fr)`,
            gap: 8,
            borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
            paddingBottom: 20
          }}
        >
          {steps.map((s, i) => {
            const isActive = i === activeStep;
            const isPast = i < activeStep;
            const Icon = s.icon;

            return (
              <button
                key={s.n}
                id={`step-tab-${i}`}
                role="tab"
                aria-selected={isActive}
                aria-controls={`step-panel-${i}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => handleStepSelect(i)}
                onKeyDown={(e) => handleKeyDown(e, i)}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  padding: "12px 8px",
                  borderRadius: 12,
                  background: isActive
                    ? "linear-gradient(180deg, rgba(0, 242, 255, 0.12), rgba(121, 64, 236, 0.08))"
                    : "rgba(255, 255, 255, 0.02)",
                  border: isActive
                    ? "1px solid #00f2ff"
                    : isPast
                    ? "1px solid rgba(16, 185, 129, 0.4)"
                    : "1px solid rgba(255, 255, 255, 0.06)",
                  cursor: "pointer",
                  transition: "all 0.25s ease",
                  textAlign: "center",
                  position: "relative"
                }}
              >
                {/* Step indicator circle */}
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: isActive
                    ? "#00f2ff"
                    : isPast
                    ? "#10b981"
                    : "rgba(255, 255, 255, 0.08)",
                  color: isActive ? "#050505" : "#ffffff",
                  fontSize: 13,
                  fontWeight: 800,
                  marginBottom: 8,
                  boxShadow: isActive ? "0 0 14px rgba(0, 242, 255, 0.6)" : "none"
                }}>
                  {isPast ? <Check size={16} aria-hidden="true" /> : s.n}
                </div>

                <span style={{
                  fontSize: 12,
                  fontWeight: isActive ? 700 : 500,
                  color: isActive ? "#ffffff" : isPast ? "#10b981" : "var(--text-muted)",
                  lineHeight: 1.3
                }}>
                  {s.title}
                </span>

                {/* Active Underline Glow Indicator */}
                {isActive && (
                  <div style={{
                    position: "absolute",
                    bottom: -21,
                    left: 0,
                    right: 0,
                    height: 2,
                    background: "#00f2ff",
                    boxShadow: "0 0 8px #00f2ff"
                  }} />
                )}
              </button>
            );
          })}
        </div>

        {/* Active Step Detailed Content Panel */}
        <div
          id={`step-panel-${activeStep}`}
          role="tabpanel"
          aria-labelledby={`step-tab-${activeStep}`}
          style={{
            display: "grid",
            gridTemplateColumns: "1.1fr 0.9fr",
            gap: 28,
            alignItems: "center",
            paddingTop: 12
          }}
        >
          {/* Left: Step details & description */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <span style={{
                fontFamily: "JetBrains Mono, monospace",
                fontSize: 11,
                fontWeight: 700,
                color: "#00f2ff",
                background: "rgba(0, 242, 255, 0.12)",
                padding: "4px 10px",
                borderRadius: 6,
                border: "1px solid rgba(0, 242, 255, 0.3)"
              }}>
                {currentStep.tag}
              </span>

              <span style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: currentStep.badgeColor === "green"
                  ? "rgba(16, 185, 129, 0.15)"
                  : currentStep.badgeColor === "purple"
                  ? "rgba(168, 85, 247, 0.15)"
                  : "rgba(0, 242, 255, 0.15)",
                color: currentStep.badgeColor === "green"
                  ? "#10b981"
                  : currentStep.badgeColor === "purple"
                  ? "#c084fc"
                  : "#38bdf8",
                border: `1px solid ${
                  currentStep.badgeColor === "green"
                    ? "rgba(16, 185, 129, 0.35)"
                    : currentStep.badgeColor === "purple"
                    ? "rgba(168, 85, 247, 0.35)"
                    : "rgba(0, 242, 255, 0.35)"
                }`,
                borderRadius: 6,
                padding: "4px 10px",
                fontSize: 11,
                fontWeight: 700
              }}>
                <Sparkles size={12} aria-hidden="true" />
                {currentStep.badge}
              </span>
            </div>

            <h3 style={{
              fontSize: 26,
              fontWeight: 800,
              color: "#ffffff",
              marginBottom: 14,
              letterSpacing: "-0.02em"
            }}>
              {currentStep.title}
            </h3>

            <p style={{
              fontSize: 15,
              color: "#cbd5e1",
              lineHeight: 1.75,
              marginBottom: 20,
              maxWidth: 520
            }}>
              {currentStep.desc}
            </p>

            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "12px 16px",
              background: "rgba(255, 255, 255, 0.03)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              borderRadius: 10,
              color: "#94a3b8",
              fontSize: 13
            }}>
              <Activity size={16} color="#00f2ff" aria-hidden="true" />
              <span>{currentStep.actionLabel}</span>
            </div>
          </div>

          {/* Right: Interactive Web3 Visual Artifact & Terminal Card */}
          <div style={{
            background: "rgba(8, 10, 18, 0.95)",
            border: "1px solid rgba(0, 242, 255, 0.25)",
            borderRadius: 16,
            padding: 22,
            boxShadow: "0 10px 30px rgba(0, 0, 0, 0.5)",
            position: "relative",
            overflow: "hidden"
          }}>
            {/* Terminal Header */}
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
              paddingBottom: 12,
              marginBottom: 16
            }}>
              <div style={{ display: "flex", gap: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#ef4444", display: "inline-block" }} />
                <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#f59e0b", display: "inline-block" }} />
                <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
              </div>
              <span style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "JetBrains Mono, monospace" }}>
                solana-anchor-engine://escrow_v2
              </span>
            </div>

            {/* Terminal Execution Snippet */}
            <div style={{
              background: "rgba(0, 0, 0, 0.6)",
              borderRadius: 8,
              padding: "14px 16px",
              fontFamily: "JetBrains Mono, monospace",
              fontSize: 12,
              color: "#38bdf8",
              marginBottom: 16,
              border: "1px solid rgba(56, 189, 248, 0.2)"
            }}>
              <span style={{ color: "#a855f7" }}>$ </span>
              {currentStep.codeSnippet}
            </div>

            {/* Live Verification Status Card */}
            <div style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              padding: 14,
              background: "rgba(16, 185, 129, 0.06)",
              border: "1px solid rgba(16, 185, 129, 0.3)",
              borderRadius: 10
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#10b981", textTransform: "uppercase", letterSpacing: 0.5 }}>
                  Cryptographic Verification
                </span>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981", boxShadow: "0 0 8px #10b981" }} />
              </div>
              <p style={{ fontSize: 12, color: "#e2e8f0", fontFamily: "JetBrains Mono, monospace", wordBreak: "break-all" }}>
                {currentStep.deliverableStatus}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Accessible Comparison Matrix ("The Advantage of Truth") ─────────────────
const COMPARISON_DATA = [
  {
    metric: "Settlement Speed",
    traditional: "14+ Days (Bank & Platform Holds)",
    traditionalIcon: Clock,
    traditionalStatus: "bad",
    payshield: "Instant Sub-Second Finality (<400ms)",
    payshieldIcon: Zap,
    payshieldDetail: "Direct on-chain Solana USDC transfer",
  },
  {
    metric: "Platform Commission",
    traditional: "10% to 20% Freelancer Fee Cut",
    traditionalIcon: Coins,
    traditionalStatus: "bad",
    payshield: "0% Platform Fee Lock",
    payshieldIcon: Lock,
    payshieldDetail: "Pay only Solana micro-gas (~$0.00025)",
  },
  {
    metric: "Dispute Arbitration",
    traditional: "Opaque Centralized Blackbox Support",
    traditionalIcon: Scale,
    traditionalStatus: "bad",
    payshield: "AI Sentinel + Multi-Sig Arbitrators",
    payshieldIcon: Shield,
    payshieldDetail: "Deterministic evidence check & on-chain verdicts",
  },
  {
    metric: "Deliverable Verification",
    traditional: "Proprietary Servers (Link Rot & Loss)",
    traditionalIcon: Database,
    traditionalStatus: "bad",
    payshield: "IPFS Cryptographic Pinning (CID)",
    payshieldIcon: FileCheck,
    payshieldDetail: "Immutable, permanent proof of delivery",
  },
  {
    metric: "Capital Custody",
    traditional: "Intermediary Controls & Can Freeze",
    traditionalIcon: Lock,
    traditionalStatus: "bad",
    payshield: "Non-Custodial Anchor Smart Contract",
    payshieldIcon: CheckCircle,
    payshieldDetail: "Program-derived authority, your keys your money",
  },
];

// ── Feature cards with Laser Flow ───────────────────────────────────────────
const FEATURES = [
  {
    icon: Lock,
    title: "Non-Custodial Solana Escrow",
    desc: "Funds are locked in an immutable Anchor smart contract on Solana. Neither PayShield nor intermediaries can seize or freeze your capital.",
    tag: "PDA Smart Contract",
    color: "purple",
  },
  {
    icon: Globe,
    title: "Instant Borderless USDC",
    desc: "Hire and get paid across 140+ countries without SWIFT delays, wire fees, or currency exchange penalties. 400ms finality.",
    tag: "Global Liquidity",
    color: "blue",
  },
  {
    icon: Database,
    title: "IPFS Content Verification",
    desc: "Every milestone submission is cryptographically hashed and pinned to IPFS, providing permanent, tamper-proof proof of work.",
    tag: "Decentralized Pinning",
    color: "cyan",
  },
  {
    icon: Scale,
    title: "Autonomous AI & Arbitration",
    desc: "Transparent, decentralized dispute resolution backed by AI Sentinel deliverable audits and community arbitrator multi-sigs.",
    tag: "Fair Resolution",
    color: "green",
  },
];

const STATS = [
  { value: "$2.4M+", label: "Total Escrowed", sub: "100% On-Chain" },
  { value: "1,200+", label: "Contracts Settled", sub: "Zero Frozen Funds" },
  { value: "99.4%",  label: "Dispute-Free Rate", sub: "AI Sentinel Verified" },
  { value: "<400ms", label: "Solana Finality", sub: "Sub-Second Payouts" },
];

// ── Main Component ───────────────────────────────────────────────────────────
export default function LandingPage() {
  const navigate = useNavigate();
  const handleConnectWallet = () => navigate("/login");

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)", position: "relative", overflowX: "hidden" }}>

      {/* ── Accessible Skip to Main Content Link ── */}
      <a
        href="#main-content"
        className="sr-only"
        style={{
          position: "fixed",
          top: 10,
          left: 10,
          zIndex: 9999,
          background: "#00f2ff",
          color: "#050505",
          padding: "12px 20px",
          borderRadius: 8,
          fontWeight: 800,
          textDecoration: "none"
        }}
      >
        Skip to main content
      </a>

      {/* ── Navbar ── */}
      <nav
        aria-label="Primary navigation"
        style={{
          position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "0 40px", height: 68,
          background: "rgba(10,14,26,0.88)",
          backdropFilter: "blur(16px)",
          borderBottom: "1px solid rgba(255,255,255,0.08)"
        }}
      >
        <div
          role="button"
          tabIndex={0}
          aria-label="PayShield Home"
          style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}
          onClick={() => navigate("/")}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") navigate("/"); }}
        >
          <div style={{
            width: 34, height: 34, borderRadius: 9,
            background: "linear-gradient(135deg,#00f2ff,#7940ec)",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 0 15px rgba(0, 242, 255, 0.4)"
          }}>
            <Shield size={18} color="white" aria-hidden="true" />
          </div>
          <span style={{
            fontSize: 18, fontWeight: 800, fontFamily: "'Space Grotesk',sans-serif",
            background: "linear-gradient(135deg,#ffffff,#c4b5fd)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
          }}>
            PayShield
          </span>
        </div>

        {/* Nav Links & Actions */}
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <button
            id="btn-nav-why"
            onClick={() => {
              document.getElementById("why-payshield")?.scrollIntoView({ behavior: "smooth" });
            }}
            style={{
              background: "transparent",
              border: "none",
              color: "#cbd5e1",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              padding: "6px 12px",
              borderRadius: 8,
              transition: "color 0.2s"
            }}
            onMouseOver={(e) => (e.currentTarget.style.color = "#00f2ff")}
            onMouseOut={(e) => (e.currentTarget.style.color = "#cbd5e1")}
          >
            Why PayShield
          </button>

          <button
            id="btn-nav-how"
            onClick={() => {
              document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
            }}
            style={{
              background: "transparent",
              border: "none",
              color: "#cbd5e1",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              padding: "6px 12px",
              borderRadius: 8,
              transition: "color 0.2s"
            }}
            onMouseOver={(e) => (e.currentTarget.style.color = "#00f2ff")}
            onMouseOut={(e) => (e.currentTarget.style.color = "#cbd5e1")}
          >
            How It Works
          </button>

          <button
            id="btn-nav-simulator"
            onClick={() => {
              const el = document.getElementById("interactive-simulation");
              if (el) el.scrollIntoView({ behavior: "smooth" });
              else navigate("/command-center");
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 14px",
              borderRadius: 10,
              background: "rgba(0, 242, 255, 0.12)",
              border: "1px solid rgba(0, 242, 255, 0.4)",
              color: "#00f2ff",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              transition: "all 0.2s ease"
            }}
            onMouseOver={(e) => (e.currentTarget.style.background = "rgba(0, 242, 255, 0.22)")}
            onMouseOut={(e) => (e.currentTarget.style.background = "rgba(0, 242, 255, 0.12)")}
          >
            <Sparkles size={14} aria-hidden="true" />
            Live Simulation
            <span style={{ background: "#00f2ff", color: "#0c0c12", padding: "1px 5px", borderRadius: 4, fontSize: 9, fontWeight: 800 }}>TRY</span>
          </button>

          <button
            id="btn-nav-connect"
            className="btn btn-primary btn-sm"
            onClick={handleConnectWallet}
            aria-label="Connect Solana Wallet and enter PayShield"
          >
            <Shield size={14} aria-hidden="true" /> Connect Wallet
          </button>
        </div>
      </nav>

      {/* ═══════════════════════════════════════════════════════════════════
          MAIN CONTENT AREA
      ═══════════════════════════════════════════════════════════════════ */}
      <main id="main-content">

        {/* ═════════════════════════════════════════════════════════════════
            HERO SECTION
        ═════════════════════════════════════════════════════════════════ */}
        <section
          aria-labelledby="hero-title"
          style={{
            position: "relative",
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            paddingTop: 68,
          }}
        >
          {/* Soft Aurora WebGL Background */}
          <div style={{ position: "absolute", inset: 0, opacity: 0.8, zIndex: 0 }} aria-hidden="true">
            <SoftAurora
              speed={0.6}
              scale={1.2}
              brightness={1.1}
              color1="#7940ec"
              color2="#3b82f6"
              noiseFrequency={2.5}
              noiseAmplitude={1.0}
              bandHeight={0.6}
              bandSpread={0.8}
              octaveDecay={0.5}
              layerOffset={0.3}
              colorSpeed={0.4}
              enableMouseInteraction={true}
              mouseInfluence={0.25}
            />
          </div>

          {/* Gradient overlay for contrast */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute", inset: 0, zIndex: 1,
              background: "radial-gradient(ellipse 70% 70% at 50% 50%, transparent 20%, var(--bg-primary) 95%)",
              pointerEvents: "none"
            }}
          />

          {/* Hero content */}
          <div style={{
            position: "relative", zIndex: 2,
            textAlign: "center",
            padding: "0 40px",
            maxWidth: 860,
          }}>
            {/* Badge */}
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              background: "rgba(0, 242, 255, 0.12)", border: "1px solid rgba(0, 242, 255, 0.35)",
              borderRadius: 20, padding: "6px 16px", marginBottom: 28,
              fontSize: 12, fontWeight: 700, color: "#00f2ff"
            }}>
              <span style={{
                width: 7, height: 7, borderRadius: "50%",
                background: "#10b981",
                boxShadow: "0 0 8px rgba(16,185,129,0.9)",
                display: "inline-block"
              }} aria-hidden="true" />
              Powered by Solana Anchor Smart Contracts &amp; AI Sentinel
            </div>

            <h1
              id="hero-title"
              style={{
                fontSize: "clamp(36px, 6vw, 72px)",
                fontWeight: 900, letterSpacing: "-2px",
                lineHeight: 1.08, marginBottom: 24,
                color: "#ffffff"
              }}
            >
              Freelance Payments,{" "}
              <span className="gradient-text">Secured by Blockchain</span>
            </h1>

            <p style={{
              fontSize: 18, color: "#cbd5e1",
              maxWidth: 580, lineHeight: 1.7, marginBottom: 40, margin: "0 auto 40px"
            }}>
              PayShield creates non-custodial smart escrow contracts between clients and
              freelancers — eliminating middleman fees, payment ghosting, and frozen balances.
            </p>

            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center", marginBottom: 64 }}>
              <button
                id="btn-hero-connect"
                className="btn btn-primary btn-lg"
                onClick={handleConnectWallet}
                aria-label="Connect Solana Wallet and Launch PayShield"
              >
                <Shield size={18} aria-hidden="true" /> Connect Solana Wallet
              </button>
              <button
                id="btn-hero-simulator"
                onClick={() => {
                  const el = document.getElementById("interactive-simulation");
                  if (el) el.scrollIntoView({ behavior: "smooth" });
                  else navigate("/command-center");
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "12px 24px",
                  borderRadius: 14,
                  background: "rgba(0, 242, 255, 0.15)",
                  border: "1px solid #00f2ff",
                  color: "#00f2ff",
                  fontSize: 15,
                  fontWeight: 700,
                  cursor: "pointer",
                  boxShadow: "0 0 20px rgba(0, 242, 255, 0.3)",
                  transition: "all 0.2s ease"
                }}
              >
                <Sparkles size={18} aria-hidden="true" /> Launch Interactive Sandbox
              </button>
            </div>

            {/* Stats bar */}
            <div style={{
              display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 24,
              background: "rgba(14,18,30,0.85)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 16, padding: "22px 36px",
              maxWidth: 760, margin: "0 auto",
              boxShadow: "0 10px 30px rgba(0,0,0,0.5)"
            }}>
              {STATS.map(s => (
                <div key={s.label}>
                  <div style={{
                    fontSize: 26, fontWeight: 900,
                    fontFamily: "Space Grotesk, sans-serif",
                    color: "#ffffff", letterSpacing: "-1px"
                  }}>
                    {s.value}
                  </div>
                  <div style={{ fontSize: 13, color: "#94a3b8", fontWeight: 600, marginTop: 2 }}>
                    {s.label}
                  </div>
                  <div style={{ fontSize: 11, color: "#00f2ff", marginTop: 2, fontFamily: "JetBrains Mono, monospace" }}>
                    {s.sub}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ═════════════════════════════════════════════════════════════════
            INTERACTIVE ESCROW SANDBOX SECTION
        ═════════════════════════════════════════════════════════════════ */}
        <section
          id="interactive-simulation"
          aria-labelledby="simulator-title"
          style={{
            position: "relative",
            padding: "80px 24px",
            maxWidth: 1200,
            margin: "0 auto",
            zIndex: 2
          }}
        >
          <div style={{ textAlign: "center", marginBottom: 36 }}>
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              background: "rgba(0, 242, 255, 0.12)", border: "1px solid rgba(0, 242, 255, 0.35)",
              borderRadius: 20, padding: "4px 14px", fontSize: 12, fontWeight: 700,
              color: "#00f2ff", marginBottom: 12
            }}>
              <Sparkles size={14} aria-hidden="true" /> NO WALLET REQUIRED TO TEST
            </div>
            <h2 id="simulator-title" style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-0.03em", marginBottom: 10, color: "#ffffff" }}>
              🎮 Live Interactive <span className="gradient-text">Escrow Sandbox</span>
            </h2>
            <p style={{ fontSize: 15, color: "#cbd5e1", maxWidth: 620, margin: "0 auto" }}>
              Test how PayShield locks funds, pins IPFS deliverables, executes automated AI Sentinel verifications, and settles instant USDC payments.
            </p>
          </div>

          <InteractiveEscrowSimulator embedded={true} />
        </section>

        {/* ═════════════════════════════════════════════════════════════════
            WHY PAYSHIELD — ADVANTAGE OF TRUTH & ARCHITECTURE PILLARS
        ═════════════════════════════════════════════════════════════════ */}
        <section
          id="why-payshield"
          aria-labelledby="why-title"
          style={{
            position: "relative",
            padding: "100px 40px",
            overflow: "hidden",
          }}
        >
          {/* Laser Flow canvas */}
          <LaserFlow />

          {/* Dark gradient overlay */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute", inset: 0,
              background: "linear-gradient(180deg, var(--bg-primary) 0%, rgba(10,14,26,0.9) 40%, rgba(10,14,26,0.9) 60%, var(--bg-primary) 100%)",
              pointerEvents: "none", zIndex: 0
            }}
          />

          <div style={{ position: "relative", zIndex: 1, maxWidth: 1140, margin: "0 auto" }}>
            <div style={{ textAlign: "center", marginBottom: 54 }}>
              <div style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                background: "rgba(121, 64, 236, 0.15)", border: "1px solid rgba(121, 64, 236, 0.35)",
                borderRadius: 20, padding: "4px 14px", fontSize: 12, fontWeight: 700,
                color: "#c084fc", marginBottom: 12
              }}>
                <Shield size={14} aria-hidden="true" /> THE ADVANTAGE OF TRUTH
              </div>
              <h2 id="why-title" style={{ fontSize: 38, fontWeight: 800, marginBottom: 14, color: "#ffffff" }}>
                Why Choose <span className="gradient-text">PayShield</span>?
              </h2>
              <p style={{ fontSize: 16, color: "#cbd5e1", maxWidth: 640, margin: "0 auto", lineHeight: 1.7 }}>
                Traditional freelance platforms charge 20% fees, hold funds for weeks, and arbitrate with opaque blackbox customer service. PayShield changes the game with Solana smart contracts.
              </p>
            </div>

            {/* ── Side-by-Side Advantage Comparison Table ── */}
            <div style={{
              background: "rgba(14, 18, 30, 0.9)",
              backdropFilter: "blur(24px)",
              border: "1px solid rgba(0, 242, 255, 0.25)",
              borderRadius: 20,
              overflow: "hidden",
              marginBottom: 50,
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.6)"
            }}>
              <div style={{
                display: "grid",
                gridTemplateColumns: "1.2fr 1.4fr 1.6fr",
                background: "rgba(19, 23, 38, 0.95)",
                borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
                padding: "18px 24px",
                fontFamily: "Space Grotesk, sans-serif"
              }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1 }}>
                  Feature / Metric
                </div>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#f87171", textTransform: "uppercase", letterSpacing: 1 }}>
                  Traditional (Upwork / Fiverr)
                </div>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#00f2ff", textTransform: "uppercase", letterSpacing: 1, display: "flex", alignItems: "center", gap: 6 }}>
                  <Shield size={14} aria-hidden="true" /> PayShield Escrow
                </div>
              </div>

              {/* Rows */}
              <div>
                {COMPARISON_DATA.map((row, idx) => {
                  const TradIcon = row.traditionalIcon;
                  const PayIcon = row.payshieldIcon;

                  return (
                    <div
                      key={row.metric}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1.2fr 1.4fr 1.6fr",
                        padding: "20px 24px",
                        borderBottom: idx < COMPARISON_DATA.length - 1 ? "1px solid rgba(255, 255, 255, 0.06)" : "none",
                        background: idx % 2 === 0 ? "transparent" : "rgba(255, 255, 255, 0.015)",
                        alignItems: "center"
                      }}
                    >
                      {/* Metric Name */}
                      <div style={{ fontSize: 15, fontWeight: 700, color: "#ffffff" }}>
                        {row.metric}
                      </div>

                      {/* Traditional Status */}
                      <div style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        color: "#fca5a5",
                        fontSize: 14,
                        fontWeight: 600
                      }}>
                        <div style={{
                          width: 28, height: 28, borderRadius: 6,
                          background: "rgba(239, 68, 68, 0.15)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          color: "#ef4444", flexShrink: 0
                        }}>
                          <TradIcon size={16} aria-hidden="true" />
                        </div>
                        <span>{row.traditional}</span>
                      </div>

                      {/* PayShield Status */}
                      <div style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        color: "#e2e8f0",
                        fontSize: 14
                      }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 8,
                          background: "rgba(0, 242, 255, 0.15)",
                          border: "1px solid rgba(0, 242, 255, 0.4)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          color: "#00f2ff", flexShrink: 0,
                          boxShadow: "0 0 12px rgba(0, 242, 255, 0.3)"
                        }}>
                          <PayIcon size={16} aria-hidden="true" />
                        </div>
                        <div>
                          <div style={{ color: "#00f2ff", fontWeight: 800 }}>
                            {row.payshield}
                          </div>
                          <div style={{ color: "#94a3b8", fontSize: 12, marginTop: 2 }}>
                            {row.payshieldDetail}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── 4 Architecture Pillars ── */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 24 }}>
              {FEATURES.map(f => (
                <div
                  key={f.title}
                  tabIndex={0}
                  role="article"
                  aria-label={`${f.title}: ${f.desc}`}
                  style={{
                    background: "rgba(14,18,30,0.85)",
                    backdropFilter: "blur(14px)",
                    border: "1px solid rgba(99,102,241,0.2)",
                    borderRadius: 16,
                    padding: 28,
                    transition: "all 0.3s ease",
                    cursor: "default"
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = "rgba(0,242,255,0.5)";
                    e.currentTarget.style.boxShadow = "0 0 32px rgba(0,242,255,0.2)";
                    e.currentTarget.style.transform = "translateY(-2px)";
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = "rgba(99,102,241,0.2)";
                    e.currentTarget.style.boxShadow = "none";
                    e.currentTarget.style.transform = "none";
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
                    <div className={`stat-icon ${f.color}`} style={{ marginBottom: 0 }}>
                      <f.icon size={22} aria-hidden="true" />
                    </div>
                    <span style={{
                      fontSize: 11, fontWeight: 700, fontFamily: "JetBrains Mono, monospace",
                      background: "rgba(255,255,255,0.06)", padding: "4px 10px", borderRadius: 6,
                      color: "#94a3b8", border: "1px solid rgba(255,255,255,0.1)"
                    }}>
                      {f.tag}
                    </span>
                  </div>
                  <h3 style={{ fontSize: 19, fontWeight: 800, marginBottom: 10, color: "#ffffff" }}>{f.title}</h3>
                  <p style={{ fontSize: 14, color: "#cbd5e1", lineHeight: 1.75 }}>{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ═════════════════════════════════════════════════════════════════
            HOW IT WORKS — ACCESSIBLE INTERACTIVE DUAL-ROLE STEPPER
        ═════════════════════════════════════════════════════════════════ */}
        <section
          id="how-it-works"
          aria-labelledby="how-title"
          style={{
            padding: "100px 40px",
            background: "rgba(255,255,255,0.015)",
            borderTop: "1px solid rgba(255,255,255,0.06)",
            borderBottom: "1px solid rgba(255,255,255,0.06)"
          }}
        >
          <div style={{ maxWidth: 1140, margin: "0 auto" }}>
            <div style={{ textAlign: "center", marginBottom: 48 }}>
              <div style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                background: "rgba(0, 242, 255, 0.12)", border: "1px solid rgba(0, 242, 255, 0.35)",
                borderRadius: 20, padding: "4px 14px", fontSize: 12, fontWeight: 700,
                color: "#00f2ff", marginBottom: 12
              }}>
                <Cpu size={14} aria-hidden="true" /> STEP-BY-STEP PROTOCOL
              </div>
              <h2 id="how-title" style={{ fontSize: 38, fontWeight: 800, marginBottom: 12, color: "#ffffff" }}>
                How PayShield Works
              </h2>
              <p style={{ fontSize: 16, color: "#cbd5e1", maxWidth: 560, margin: "0 auto", lineHeight: 1.7 }}>
                Explore the end-to-end escrow journey tailored for both Clients and Freelancers. Completely transparent and on-chain.
              </p>
            </div>

            {/* Interactive Accessible Stepper */}
            <AccessibleHowItWorks />
          </div>
        </section>

        {/* ═════════════════════════════════════════════════════════════════
            CALL TO ACTION SECTION
        ═════════════════════════════════════════════════════════════════ */}
        <section
          aria-labelledby="cta-title"
          style={{ padding: "100px 40px", textAlign: "center" }}
        >
          <div style={{
            maxWidth: 680, margin: "0 auto",
            background: "linear-gradient(135deg,rgba(99,102,241,0.15),rgba(0,242,255,0.08))",
            border: "1px solid rgba(0,242,255,0.3)",
            borderRadius: 24, padding: "56px 40px",
            boxShadow: "0 20px 60px rgba(0, 0, 0, 0.6)"
          }}>
            <div style={{
              width: 60, height: 60, borderRadius: "50%",
              background: "rgba(16,185,129,0.18)",
              border: "1px solid rgba(16,185,129,0.4)",
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 20px"
            }}>
              <CheckCircle size={32} color="#10b981" aria-hidden="true" />
            </div>
            <h2 id="cta-title" style={{ fontSize: 32, fontWeight: 800, marginBottom: 14, color: "#ffffff" }}>
              Ready to Upgrade to Trustless Escrow?
            </h2>
            <p style={{ color: "#cbd5e1", marginBottom: 32, lineHeight: 1.7, fontSize: 16 }}>
              Join hundreds of clients and freelancers already protecting their payments, time, and intellectual property with PayShield on Solana.
            </p>
            <button
              id="btn-cta-launch"
              className="btn btn-primary btn-lg"
              onClick={() => navigate("/login")}
              style={{ width: "100%", maxWidth: 360, margin: "0 auto" }}
              aria-label="Launch PayShield App"
            >
              <Shield size={18} aria-hidden="true" /> Launch PayShield App
            </button>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer
        role="contentinfo"
        style={{
          borderTop: "1px solid rgba(255,255,255,0.06)",
          padding: "24px 60px",
          display: "flex", justifyContent: "space-between", alignItems: "center"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Shield size={16} color="var(--accent-purple)" aria-hidden="true" />
          <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-muted)" }}>PayShield © 2025</span>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          {["Privacy", "Terms", "Docs", "GitHub"].map(l => (
            <span
              key={l}
              tabIndex={0}
              role="link"
              style={{ fontSize: 13, color: "var(--text-muted)", cursor: "pointer" }}
              onKeyDown={(e) => { if (e.key === "Enter") navigate("/"); }}
            >
              {l}
            </span>
          ))}
        </div>
      </footer>
    </div>
  );
}

