import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import {
  Users,
  Gavel,
  CheckCircle,
  Clock,
  Scale,
  Shield,
  AlertTriangle,
  ArrowLeft,
  RefreshCw,
  Sparkles,
  ExternalLink,
  Award,
} from "lucide-react";
import { useWallet } from "../hooks/useWallet";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001/api";

export default function CommunityCourt() {
  const navigate = useNavigate();
  const { connected, publicKey } = useWallet();
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [votingId, setVotingId] = useState(null);
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState("cases"); // cases | how_it_works

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 5000);
  };

  useEffect(() => {
    fetchPolls();

    // Connect to SSE for real-time notifications
    let eventSource;
    try {
      eventSource = new EventSource(`${API_BASE_URL}/community/notifications`);
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "NEW_POLL") {
            showToast(`🔔 ${data.title}: ${data.message}`, "info");
            fetchPolls();
          } else if (data.type === "VOTE_CAST") {
            fetchPolls();
          }
        } catch (err) {
          console.error("SSE parse error", err);
        }
      };
    } catch (e) {
      console.warn("SSE connection skipped:", e);
    }

    return () => {
      if (eventSource) eventSource.close();
    };
  }, []);

  const fetchPolls = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/community`);
      const data = await res.json();
      setPolls(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      showToast("Failed to fetch community court polls.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (pollId, voteOption) => {
    if (!connected || !publicKey) {
      showToast("Please connect your Phantom wallet to vote as a community juror.", "error");
      return;
    }

    setVotingId(pollId);
    try {
      const token = sessionStorage.getItem("ps_token");
      const voterKey = typeof publicKey === "string" ? publicKey : publicKey.toBase58();

      const res = await fetch(`${API_BASE_URL}/community/${pollId}/vote`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ vote: voteOption, publicKey: voterKey, voterKey }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to submit vote");
      }

      showToast("✅ Vote cast successfully! +5 Juror Civic Reputation awarded.");
      await fetchPolls();
    } catch (err) {
      showToast(err.message || "Failed to vote.", "error");
    } finally {
      setVotingId(null);
    }
  };

  const calculatePercentages = (votes) => {
    const vClient = votes?.client || 0;
    const vFreelancer = votes?.freelancer || 0;
    const vSplit = votes?.split || 0;
    const total = vClient + vFreelancer + vSplit;
    if (total === 0) return { client: 33, freelancer: 33, split: 34, total: 0 };
    return {
      client: Math.round((vClient / total) * 100),
      freelancer: Math.round((vFreelancer / total) * 100),
      split: Math.round((vSplit / total) * 100),
      total,
    };
  };

  const formatTimeLeft = (expiresAt) => {
    if (!expiresAt) return "Active Session";
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffMs = expiry - now;
    if (diffMs <= 0) return "Voting Concluded";
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h remaining`;
    }
    return `${hours}h ${mins}m remaining`;
  };

  const userPubkeyStr = publicKey ? (typeof publicKey === "string" ? publicKey : publicKey.toBase58()) : null;

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        {/* Topbar */}
        <div className="topbar">
          <div className="topbar-left">
            <span className="topbar-title">Community Court</span>
            <span className="topbar-breadcrumb">Human Arbitration & Decentralized Juror Governance</span>
          </div>
          <div className="topbar-right">
            <button className="btn btn-ghost btn-sm" onClick={() => navigate("/dispute")}>
              <ArrowLeft size={14} style={{ marginRight: 6 }} /> Back to Disputes
            </button>
          </div>
        </div>

        <div className="page-container" style={{ maxWidth: 1040 }}>
          {/* Header Banner */}
          <div
            style={{
              background: "linear-gradient(135deg, rgba(99, 102, 241, 0.12), rgba(16, 185, 129, 0.08))",
              border: "1px solid rgba(99, 102, 241, 0.25)",
              borderRadius: 16,
              padding: "24px 28px",
              marginBottom: 24,
            }}
          >
            <div className="flex-between" style={{ flexWrap: "wrap", gap: 16 }}>
              <div>
                <h1
                  style={{
                    fontSize: 22,
                    fontWeight: 800,
                    margin: 0,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    color: "var(--text-primary)",
                  }}
                >
                  <Users size={26} style={{ color: "var(--accent-blue)" }} />
                  Decentralized Community Court
                </h1>
                <p style={{ color: "var(--text-secondary)", fontSize: 13, marginTop: 6, maxWidth: 620, lineHeight: 1.6 }}>
                  When a client and freelancer disagree with the AI Arbitrator and ML Payment Split recommendation, the case is escalated to PayShield users. Existing platform members vote to establish fair, decentralized community arbitration.
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    background: "rgba(0,0,0,0.3)",
                    border: "1px solid rgba(16, 185, 129, 0.3)",
                    borderRadius: 12,
                    padding: "10px 16px",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <Award size={18} style={{ color: "var(--accent-green)" }} />
                  <div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700 }}>JUROR REWARD</div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: "var(--accent-green)" }}>+5 Reputation / Vote</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
              <button
                className={`btn btn-sm ${activeTab === "cases" ? "btn-primary" : "btn-ghost"}`}
                onClick={() => setActiveTab("cases")}
              >
                <Gavel size={14} style={{ marginRight: 6 }} /> Active Court Cases ({polls.length})
              </button>
              <button
                className={`btn btn-sm ${activeTab === "how_it_works" ? "btn-primary" : "btn-ghost"}`}
                onClick={() => setActiveTab("how_it_works")}
              >
                <Sparkles size={14} style={{ marginRight: 6 }} /> How Human Arbitration Works
              </button>
            </div>
          </div>

          {/* Tab: How it works */}
          {activeTab === "how_it_works" && (
            <div className="card animate-fadeInUp" style={{ marginBottom: 24 }}>
              <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>
                The 3-Tier PayShield Dispute Resolution Architecture
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
                <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, color: "var(--accent-green)" }}>
                    <Scale size={18} />
                    <strong>Tier 1: ML Split Model</strong>
                  </div>
                  <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6, margin: 0 }}>
                    Our trained Random Forest pipeline calculates an objective mathematical split based on completion %, deliverable quality, delay penalties, and evidence strength.
                  </p>
                </div>

                <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, color: "var(--accent-purple)" }}>
                    <Sparkles size={18} />
                    <strong>Tier 2: AI Arbitrator</strong>
                  </div>
                  <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6, margin: 0 }}>
                    Gemini AI Arbitrator audits the contract terms, proof-of-work, and historical Web3 dispute precedents to formulate an impartial legal recommendation.
                  </p>
                </div>

                <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, color: "var(--accent-blue)" }}>
                    <Users size={18} />
                    <strong>Tier 3: Community Court</strong>
                  </div>
                  <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6, margin: 0 }}>
                    If either party contests the AI ruling, the escrow case is put to a democratic community vote among PayShield users to finalize the payout.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tab: Cases List */}
          {activeTab === "cases" && (
            <>
              {loading ? (
                <div className="card text-center" style={{ padding: "3rem", color: "var(--text-muted)" }}>
                  <RefreshCw size={28} className="spinner" style={{ margin: "0 auto 12px", display: "block" }} />
                  Loading active community court cases...
                </div>
              ) : polls.length === 0 ? (
                <div className="card text-center" style={{ padding: "3.5rem" }}>
                  <Gavel size={44} style={{ color: "var(--text-muted)", margin: "0 auto 16px" }} />
                  <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>Court Is Adjourned</h3>
                  <p style={{ color: "var(--text-secondary)", fontSize: 14, maxWidth: 440, margin: "0 auto 20px" }}>
                    There are currently no contested cases in the Community Court.
                  </p>
                  <button className="btn btn-secondary btn-sm" onClick={() => navigate("/dispute")}>
                    Go to Dispute Center
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                  {polls.map((poll) => {
                    const p = calculatePercentages(poll.votes);
                    const hasVoted = connected && userPubkeyStr && Array.isArray(poll.voters) && poll.voters.includes(userPubkeyStr);
                    const isVotingThis = votingId === poll._id;

                    return (
                      <div
                        key={poll._id}
                        className="card animate-fadeInUp"
                        style={{
                          border: "1px solid rgba(99, 102, 241, 0.25)",
                          background: "linear-gradient(180deg, rgba(20, 20, 28, 0.7) 0%, rgba(12, 12, 16, 0.9) 100%)",
                          padding: "24px 28px",
                        }}
                      >
                        {/* Card Header */}
                        <div className="flex-between" style={{ marginBottom: 14 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <span
                              className="badge"
                              style={{
                                background: "rgba(245, 158, 11, 0.15)",
                                color: "var(--accent-amber)",
                                border: "1px solid rgba(245, 158, 11, 0.3)",
                                display: "flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <Clock size={12} /> {formatTimeLeft(poll.expiresAt)}
                            </span>
                            <span className="badge" style={{ background: "rgba(255,255,255,0.06)", color: "var(--text-muted)" }}>
                              Case #{poll.disputeId}
                            </span>
                          </div>

                          <div style={{ fontSize: 15, fontWeight: 800, color: "var(--accent-green)" }}>
                            {poll.projectDetails?.budget || 500} USDC Escrow
                          </div>
                        </div>

                        {/* Project Title & Category */}
                        <div style={{ marginBottom: 16 }}>
                          <h2 style={{ fontSize: 18, fontWeight: 800, color: "var(--text-primary)", marginBottom: 4 }}>
                            {poll.projectDetails?.title}
                          </h2>
                          <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                            Category: <strong>{poll.projectDetails?.category || "Escrow Dispute"}</strong>
                          </div>
                        </div>

                        {/* Claims Grid */}
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                            gap: 14,
                            marginBottom: 16,
                          }}
                        >
                          <div
                            style={{
                              background: "rgba(239, 68, 68, 0.05)",
                              border: "1px solid rgba(239, 68, 68, 0.2)",
                              borderRadius: 10,
                              padding: "14px 16px",
                            }}
                          >
                            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--accent-red)", textTransform: "uppercase" }}>
                              Client's Grievance / Claim
                            </span>
                            <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6, marginTop: 4, margin: 0 }}>
                              {poll.clientClaim || poll.projectDetails?.description}
                            </p>
                          </div>

                          <div
                            style={{
                              background: "rgba(16, 185, 129, 0.05)",
                              border: "1px solid rgba(16, 185, 129, 0.2)",
                              borderRadius: 10,
                              padding: "14px 16px",
                            }}
                          >
                            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--accent-green)", textTransform: "uppercase" }}>
                              Freelancer's Defense / Statement
                            </span>
                            <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6, marginTop: 4, margin: 0 }}>
                              {poll.freelancerExplanation || "Work completed according to sprint parameters."}
                            </p>
                          </div>
                        </div>

                        {/* Evidence */}
                        {poll.evidence && (
                          <div
                            style={{
                              background: "rgba(255,255,255,0.02)",
                              border: "1px solid var(--border)",
                              borderRadius: 8,
                              padding: "10px 14px",
                              marginBottom: 16,
                              fontSize: 12,
                              color: "var(--text-muted)",
                            }}
                          >
                            <strong style={{ color: "var(--text-secondary)" }}>Submitted Evidence:</strong> {poll.evidence}
                          </div>
                        )}

                        {/* Contested AI & ML Outcome */}
                        <div
                          style={{
                            background: "linear-gradient(135deg, rgba(99, 102, 241, 0.08), rgba(99, 102, 241, 0.03))",
                            border: "1px solid rgba(99, 102, 241, 0.25)",
                            borderRadius: 12,
                            padding: "14px 18px",
                            marginBottom: 20,
                          }}
                        >
                          <div className="flex-between" style={{ marginBottom: 6 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#a5b4fc" }}>
                              <Scale size={14} /> Contested AI Arbitrator & ML Split Finding:
                            </div>
                            {poll.mlSplit && (
                              <span className="badge badge-purple" style={{ fontSize: 11 }}>
                                ML Split: {poll.mlSplit.freelancerPercent}% Freelancer / {poll.mlSplit.clientPercent}% Client
                              </span>
                            )}
                          </div>
                          <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6, margin: 0 }}>
                            {poll.aiOutcome}
                          </p>
                        </div>

                        {/* Community Voting Consensus */}
                        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 18 }}>
                          <div className="flex-between" style={{ marginBottom: 10 }}>
                            <h4 style={{ fontSize: 14, fontWeight: 800, margin: 0, color: "var(--text-primary)" }}>
                              Community Jury Vote Consensus ({p.total} {p.total === 1 ? "vote" : "votes"})
                            </h4>
                            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                              Decentralized Escrow Resolution
                            </span>
                          </div>

                          {/* Consensus Percentage Bars */}
                          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
                            {/* Freelancer */}
                            <div>
                              <div className="flex-between" style={{ fontSize: 12, marginBottom: 3 }}>
                                <span style={{ color: "var(--accent-green)", fontWeight: 600 }}>
                                  Pay Freelancer ({poll.votes?.freelancer || 0} votes)
                                </span>
                                <strong>{p.freelancer}%</strong>
                              </div>
                              <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                                <div style={{ height: "100%", width: `${p.freelancer}%`, background: "var(--accent-green)", transition: "width 0.5s ease" }} />
                              </div>
                            </div>

                            {/* 50/50 Split */}
                            <div>
                              <div className="flex-between" style={{ fontSize: 12, marginBottom: 3 }}>
                                <span style={{ color: "var(--accent-blue)", fontWeight: 600 }}>
                                  50/50 Equitable Split ({poll.votes?.split || 0} votes)
                                </span>
                                <strong>{p.split}%</strong>
                              </div>
                              <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                                <div style={{ height: "100%", width: `${p.split}%`, background: "var(--accent-blue)", transition: "width 0.5s ease" }} />
                              </div>
                            </div>

                            {/* Client */}
                            <div>
                              <div className="flex-between" style={{ fontSize: 12, marginBottom: 3 }}>
                                <span style={{ color: "var(--accent-red)", fontWeight: 600 }}>
                                  Refund Client ({poll.votes?.client || 0} votes)
                                </span>
                                <strong>{p.client}%</strong>
                              </div>
                              <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                                <div style={{ height: "100%", width: `${p.client}%`, background: "var(--accent-red)", transition: "width 0.5s ease" }} />
                              </div>
                            </div>
                          </div>

                          {/* Voting Action Buttons */}
                          {hasVoted ? (
                            <div
                              style={{
                                textAlign: "center",
                                padding: "12px",
                                background: "rgba(16, 185, 129, 0.12)",
                                border: "1px solid rgba(16, 185, 129, 0.25)",
                                borderRadius: 10,
                                color: "var(--accent-green)",
                                fontSize: 13,
                                fontWeight: 700,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 8,
                              }}
                            >
                              <CheckCircle size={16} />
                              Your Juror Vote is Recorded · Reputation Points Granted
                            </div>
                          ) : (
                            <div>
                              {!connected && (
                                <p style={{ fontSize: 12, color: "var(--accent-amber)", marginBottom: 8, textAlign: "center" }}>
                                  ⚠️ Connect Phantom wallet to cast your verified community vote.
                                </p>
                              )}
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                                <button
                                  className="btn btn-secondary btn-sm"
                                  style={{ borderColor: "rgba(16, 185, 129, 0.3)", color: "var(--accent-green)" }}
                                  disabled={isVotingThis || !connected}
                                  onClick={() => handleVote(poll._id, "freelancer")}
                                >
                                  {isVotingThis ? "Voting..." : "Vote Freelancer"}
                                </button>
                                <button
                                  className="btn btn-secondary btn-sm"
                                  style={{ borderColor: "rgba(99, 102, 241, 0.3)", color: "#a5b4fc" }}
                                  disabled={isVotingThis || !connected}
                                  onClick={() => handleVote(poll._id, "split")}
                                >
                                  {isVotingThis ? "Voting..." : "Vote 50/50 Split"}
                                </button>
                                <button
                                  className="btn btn-secondary btn-sm"
                                  style={{ borderColor: "rgba(239, 68, 68, 0.3)", color: "var(--accent-red)" }}
                                  disabled={isVotingThis || !connected}
                                  onClick={() => handleVote(poll._id, "client")}
                                >
                                  {isVotingThis ? "Voting..." : "Vote Client"}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {toast && (
        <div
          className={`toast toast-${toast.type}`}
          style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            zIndex: 9999,
            background: toast.type === "error" ? "#7f1d1d" : toast.type === "info" ? "#1e3a8a" : "#064e3b",
            color: "#ffffff",
            padding: "12px 20px",
            borderRadius: 10,
            border: "1px solid rgba(255,255,255,0.2)",
            boxShadow: "0 10px 25px rgba(0,0,0,0.5)",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
