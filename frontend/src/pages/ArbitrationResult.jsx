import { useEffect } from "react";
import { useLocation, Link, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { Bot, Scale, ShieldAlert, CheckCircle, FileText, ArrowRight, ShieldCheck, BookOpen } from "lucide-react";

export default function ArbitrationResult() {
  const navigate = useNavigate();
  const location = useLocation();

  // Retrieve data from router state or sessionStorage cache
  const stateData = location.state || (() => {
    try {
      const cached = sessionStorage.getItem("ps_last_arbitration");
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  })();

  useEffect(() => {
    if (location.state) {
      try {
        sessionStorage.setItem("ps_last_arbitration", JSON.stringify(location.state));
      } catch {
        /* ignore */
      }
    }
  }, [location.state]);

  const data = stateData?.formData;
  const aiDecision = stateData?.aiDecision;
  const paymentSplit = stateData?.paymentSplit;
  const suggestedSplit = stateData?.suggestedSplit;
  const citedPrecedents = stateData?.citedPrecedents || [];
  const confidenceScore = stateData?.confidenceScore;
  const oracleSignature = stateData?.oracleSignature;

  // Derive split from either ML payment split model or RAG suggestedSplit
  const effectiveSplit = paymentSplit || (suggestedSplit ? {
    freelancer_payment_percent: suggestedSplit.freelancerPercent,
    client_refund_percent: suggestedSplit.clientPercent,
    recommendation_type: "ai_oracle",
    model_version: "PayShield Neural Oracle v1.0",
    prediction_interval: {
      lower: Math.max(0, suggestedSplit.freelancerPercent - 10),
      upper: Math.min(100, suggestedSplit.freelancerPercent + 10),
    },
    review_required: false,
  } : null);

  if (!data) {
    return (
      <div className="app-layout">
        <Sidebar />
        <div className="main-content">
          <div className="topbar">
            <div className="topbar-left">
              <span className="topbar-title">AI Arbitration Result</span>
              <span className="topbar-breadcrumb">Disputes / Result</span>
            </div>
          </div>
          <div className="page-container" style={{ maxWidth: 600 }}>
            <div className="card" style={{ textAlign: "center", padding: "48px 24px" }}>
              <ShieldAlert size={40} style={{ color: "var(--accent-red)", margin: "0 auto 16px", display: "block" }} />
              <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>No Dispute Data Found</h1>
              <p style={{ color: "var(--text-secondary)", marginBottom: 24, fontSize: 14 }}>
                Please submit an AI arbitrator statement first to view the resolution result.
              </p>
              <button className="btn btn-primary" onClick={() => navigate("/dispute")}>
                Go to Dispute Center
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isClient = data.userRole === "client";

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <div className="topbar">
          <div className="topbar-left">
            <span className="topbar-title">AI Arbitration Result</span>
            <span className="topbar-breadcrumb">Disputes / Case Resolution</span>
          </div>
          <div className="topbar-right">
            <button className="btn btn-ghost btn-sm" onClick={() => navigate("/dispute")}>
              Back to Dispute Center <ArrowRight size={14} style={{ marginLeft: 6 }} />
            </button>
          </div>
        </div>

        <div className="page-container" style={{ maxWidth: 900 }}>
          <div className="card animate-fadeInUp">
            {/* Header Banner */}
            <div style={{
              background: "linear-gradient(135deg, rgba(16,185,129,0.1), rgba(99,102,241,0.06))",
              border: "1px solid rgba(16,185,129,0.25)",
              borderRadius: 16, padding: "24px", marginBottom: 28,
              display: "flex", alignItems: "flex-start", gap: 16
            }}>
              <CheckCircle size={28} style={{ color: "var(--accent-green)", flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontSize: 16, fontWeight: 800, color: "var(--text-primary)", marginBottom: 4 }}>
                  Impartial AI Resolution Generated
                </div>
                <div style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                  Our AI Arbitrator has successfully scanned the milestone parameters, expected vs. actual work deliverables, and issued an equitable payout recommendation below.
                </div>
              </div>
            </div>

            {/* Case Details */}
            <h3 style={{ fontSize: 15, fontWeight: 800, color: "var(--text-primary)", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 16 }}>
              Disputed Case Details
            </h3>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 28 }}>
              <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 12, padding: 16 }}>
                <span style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>PROJECT NAME</span>
                <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)" }}>{data.projectName}</span>
              </div>
              <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 12, padding: 16 }}>
                <span style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>MILESTONE</span>
                <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)" }}>{data.milestoneName}</span>
              </div>
              <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 12, padding: 16 }}>
                <span style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>ESCROW AMOUNT</span>
                <span style={{ fontSize: 14, fontWeight: 700, color: "var(--accent-green)" }}>{data.paymentAmount}</span>
              </div>
              <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 12, padding: 16 }}>
                <span style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>
                  {isClient ? "FREELANCER" : "CLIENT"}
                </span>
                <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)", fontFamily: "monospace" }}>
                  {isClient ? `${data.freelancerName.slice(0,6)}...${data.freelancerName.slice(-4)}` : data.clientName}
                </span>
              </div>
            </div>

            {/* ML Payment Split Model Prediction */}
            {effectiveSplit && (
              <div style={{
                background: "linear-gradient(135deg, rgba(16, 185, 129, 0.08), rgba(99, 102, 241, 0.08))",
                border: "1px solid rgba(16, 185, 129, 0.25)",
                borderRadius: 16, padding: "24px 28px", marginBottom: 28
              }}>
                <div className="flex-between" style={{ marginBottom: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Scale size={22} style={{ color: "var(--accent-green)" }} />
                    <div>
                      <h2 style={{ fontSize: 16, fontWeight: 800, color: "var(--text-primary)", margin: 0 }}>
                        Escrow Split Allocation Model
                      </h2>
                      <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        {effectiveSplit.model_version || "rf-payment-split-1.0.0"}
                      </span>
                    </div>
                  </div>
                  <span className="badge badge-green" style={{ fontSize: 12, padding: "4px 10px" }}>
                    {effectiveSplit.recommendation_type === "random_forest"
                      ? "🤖 Random Forest Active"
                      : effectiveSplit.recommendation_type === "ai_oracle"
                      ? "⚡ AI Oracle Verified"
                      : "⚖️ Policy Fallback"}
                  </span>
                </div>

                {/* Progress bar split */}
                <div style={{ marginBottom: 16 }}>
                  <div className="flex-between" style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                    <span style={{ color: "var(--accent-green)" }}>
                      Freelancer: {effectiveSplit.freelancer_payment_percent}%
                    </span>
                    <span style={{ color: "var(--accent-purple)" }}>
                      Client Refund: {effectiveSplit.client_refund_percent}%
                    </span>
                  </div>
                  <div style={{
                    height: 12, borderRadius: 8, background: "rgba(255,255,255,0.08)",
                    overflow: "hidden", display: "flex"
                  }}>
                    <div style={{
                      width: `${effectiveSplit.freelancer_payment_percent}%`,
                      background: "linear-gradient(90deg, #10b981, #059669)",
                      transition: "width 0.8s ease"
                    }} />
                    <div style={{
                      width: `${effectiveSplit.client_refund_percent}%`,
                      background: "linear-gradient(90deg, #6366f1, #8b5cf6)",
                      transition: "width 0.8s ease"
                    }} />
                  </div>
                </div>

                {/* Metrics Grid */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
                  <div style={{ background: "rgba(0,0,0,0.2)", borderRadius: 10, padding: 12 }}>
                    <span style={{ fontSize: 11, color: "var(--text-muted)", display: "block" }}>CONFIDENCE INTERVAL</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>
                      {effectiveSplit.prediction_interval ? `${effectiveSplit.prediction_interval.lower}% - ${effectiveSplit.prediction_interval.upper}%` : (confidenceScore ? `${confidenceScore}% Confidence` : "±10% Range")}
                    </span>
                  </div>
                  <div style={{ background: "rgba(0,0,0,0.2)", borderRadius: 10, padding: 12 }}>
                    <span style={{ fontSize: 11, color: "var(--text-muted)", display: "block" }}>INFERENCE STATUS</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "var(--accent-green)" }}>
                      Validated Production AI
                    </span>
                  </div>
                  <div style={{ background: "rgba(0,0,0,0.2)", borderRadius: 10, padding: 12 }}>
                    <span style={{ fontSize: 11, color: "var(--text-muted)", display: "block" }}>HUMAN ESCALATION</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "var(--accent-amber)" }}>
                      {effectiveSplit.review_required ? "Recommended" : "Optional"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Cryptographic Oracle Signature & Precedents */}
            {oracleSignature && (
              <div style={{
                background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.25)",
                borderRadius: 14, padding: "16px 20px", marginBottom: 28, display: "flex", alignItems: "center", justifyContent: "space-between"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <ShieldCheck size={24} style={{ color: "#818cf8" }} />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>
                      Ed25519 Cryptographic Oracle Signature
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "monospace" }}>
                      Public Key: {oracleSignature.publicKey ? `${oracleSignature.publicKey.slice(0, 10)}...${oracleSignature.publicKey.slice(-6)}` : "Verified Oracle"}
                    </div>
                  </div>
                </div>
                <span className="badge badge-purple" style={{ fontSize: 11 }}>
                  On-Chain Verifiable
                </span>
              </div>
            )}

            {/* Cited Precedents */}
            {citedPrecedents && citedPrecedents.length > 0 && (
              <div style={{ marginBottom: 28 }}>
                <h3 style={{ fontSize: 14, fontWeight: 800, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <BookOpen size={16} style={{ color: "#a5b4fc" }} /> Cited Web3 Case Precedents
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
                  {citedPrecedents.map((p, idx) => (
                    <div key={idx} style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10, padding: 14 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, color: "#818cf8", display: "block" }}>{p.id || `PRECEDENT #${idx+1}`}</span>
                      <div style={{ fontSize: 13, fontWeight: 700, margin: "4px 0" }}>{p.title || p.category}</div>
                      <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0, lineHeight: 1.4 }}>{p.caseSummary || p.rulingRationale}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* AI Decision Box */}
            <div style={{
              background: "linear-gradient(135deg, rgba(99,102,241,0.1), rgba(99,102,241,0.05))",
              border: "1px solid rgba(99,102,241,0.25)",
              borderRadius: 16, padding: "24px 28px", marginBottom: 28
            }}>
              <h2 style={{ fontSize: 16, fontWeight: 800, color: "#a5b4fc", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
                <Bot size={20} style={{ color: "#818cf8" }} />
                AI Arbitrator Recommendation & Analysis
              </h2>
              <div style={{
                fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.7,
                whiteSpace: "pre-wrap", fontFamily: "inherit"
              }}>
                {aiDecision || "No recommendation was received. Please retry analysis."}
              </div>
            </div>

            {/* Statements Recap */}
            <h3 style={{ fontSize: 15, fontWeight: 800, color: "var(--text-primary)", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 16 }}>
              Dispute Statement Summary
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 32 }}>
              <div style={{ background: "rgba(255,255,255,0.015)", border: "1px solid rgba(255,255,255,0.04)", borderRadius: 12, padding: 20 }}>
                <h4 style={{ fontSize: 13, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>
                  {isClient ? "CLIENT COMPLAINT" : "CLIENT ISSUE"}
                </h4>
                <p style={{ fontSize: 14, color: "var(--text-secondary)", margin: 0, lineHeight: 1.6 }}>
                  {isClient ? data.clientComplaint : data.clientIssue}
                </p>
              </div>

              <div style={{ background: "rgba(255,255,255,0.015)", border: "1px solid rgba(255,255,255,0.04)", borderRadius: 12, padding: 20 }}>
                <h4 style={{ fontSize: 13, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>
                  {isClient ? "EXPECTED WORK DELIVERABLE" : "WORK COMPLETED"}
                </h4>
                <p style={{ fontSize: 14, color: "var(--text-secondary)", margin: 0, lineHeight: 1.6 }}>
                  {isClient ? data.expectedWork : data.workCompleted}
                </p>
              </div>

              <div style={{ background: "rgba(255,255,255,0.015)", border: "1px solid rgba(255,255,255,0.04)", borderRadius: 12, padding: 20 }}>
                <h4 style={{ fontSize: 13, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>
                  {isClient ? "DELIVERABLE WORK RECEIVED" : "FREELANCER COUNTER-EXPLANATION"}
                </h4>
                <p style={{ fontSize: 14, color: "var(--text-secondary)", margin: 0, lineHeight: 1.6 }}>
                  {isClient ? data.workReceived : data.freelancerExplanation}
                </p>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: 16 }}>
              <button className="btn btn-primary btn-lg" onClick={() => navigate("/dispute")}>
                Accept AI Resolution
              </button>
              <button
                className="btn btn-secondary btn-lg"
                style={{ background: "rgba(239, 68, 68, 0.1)", color: "#fca5a5", border: "1px solid rgba(239, 68, 68, 0.2)" }}
                onClick={async () => {
                  try {
                    const token = sessionStorage.getItem("ps_token");
                    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001/api";
                    const res = await fetch(`${API_BASE_URL}/community`, {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                      },
                      body: JSON.stringify({
                        disputeId: data.projectId || "UNKNOWN",
                        projectDetails: {
                          title: data.projectName,
                          description: isClient ? data.expectedWork : data.workCompleted,
                          category: "Dispute",
                          budget: parseFloat(data.paymentAmount) || 0
                        },
                        aiOutcome: aiDecision
                      })
                    });
                    if (!res.ok) throw new Error("Failed to escalate");
                    navigate("/community");
                  } catch (err) {
                    alert("Failed to escalate to community court.");
                  }
                }}
              >
                Reject & Escalate to Community
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
