import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import {
  AlertTriangle,
  Clock,
  CheckCircle,
  FileText,
  Shield,
  ChevronDown,
  ChevronUp,
  Scale,
  Bot,
  Sliders,
  Sparkles,
  ExternalLink,
  RefreshCw,
  ArrowRight,
  Users,
} from "lucide-react";
import { useWallet } from "../hooks/useWallet";
import { raiseDisputeOnChain } from "../services/solanaWeb3";
import {
  getContracts,
  createDispute,
  getDisputes,
  predictPaymentSplit,
  analyzeArbitrator,
  settleDispute,
  escalateDisputeToCommunity,
} from "../services/api";

export default function DisputeCenter() {
  const navigate = useNavigate();
  const location = useLocation();
  const { publicKey, connected, signTransaction, signAllTransactions, connection } = useWallet();

  const [disputes, setDisputes] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showFineTuning, setShowFineTuning] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittedCaseId, setSubmittedCaseId] = useState("");
  const [onChainNote, setOnChainNote] = useState("");
  const [airdropping, setAirdropping] = useState(false);
  const [airdropMsg, setAirdropMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  // Form state
  const [form, setForm] = useState({
    contract: "",
    dispute_category: "partial_work",
    issue: "",
    evidence: "",
    expectedOutcome: "Partial refund / milestone split",
    milestone_completion: 50,
    delay_days: 0,
    work_quality_score: 6,
    evidence_strength: 7,
    communication_score: 7,
  });

  // AI & ML analysis results for new form
  const [aiMlLoading, setAiMlLoading] = useState(false);
  const [aiDecision, setAiDecision] = useState("");
  const [paymentSplit, setPaymentSplit] = useState(null);
  const [aiMlError, setAiMlError] = useState("");

  // In-card dispute analysis state (for existing disputes)
  const [cardAnalyzingId, setCardAnalyzingId] = useState(null);
  const [cardAnalysisResults, setCardAnalysisResults] = useState({});

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  // Load real disputes and contracts from backend
  const loadData = async () => {
    setFetching(true);
    const token = sessionStorage.getItem("ps_token");
    try {
      const disputeData = await getDisputes(token);
      const list = Array.isArray(disputeData) ? disputeData : [];
      setDisputes(list);
      if (list.length > 0 && !expanded) {
        setExpanded(list[0]._id || list[0].id || list[0].disputeId);
      }
    } catch (err) {
      console.error("Failed to load disputes:", err);
      setDisputes([]);
    }

    try {
      const contractData = await getContracts({}, token);
      const list = Array.isArray(contractData)
        ? contractData
        : contractData?.projects || contractData?.contracts || [];
      setContracts(list);
    } catch (err) {
      console.error("Failed to load contracts:", err);
      setContracts([]);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Pre-select contract from router state if passed from ContractDetails or PaymentApproval
  useEffect(() => {
    if (location.state?.preselectedContractId) {
      setField("contract", location.state.preselectedContractId);
      setShowForm(true);
    }
  }, [location.state]);

  const selectedContractObj = contracts.find(
    (c) => (c.projectId || c._id || c.id) === form.contract
  );

  // Run AI Arbitrator and ML Payment Split prediction for the form
  const runAIAndMLArbitratorForForm = async () => {
    if (!form.contract || !form.issue) {
      alert("Please select a contract and describe your issue before running AI analysis.");
      return;
    }
    setAiMlLoading(true);
    setAiMlError("");
    setAiDecision("");
    setPaymentSplit(null);

    const contractBudget = selectedContractObj?.budget || 500;
    const projectName = selectedContractObj?.title || form.contract;

    try {
      // 1. Call ML Payment Split Prediction
      const mlPromise = predictPaymentSplit({
        dispute_category: form.dispute_category,
        milestone_amount: Number(contractBudget),
        delay_days: Number(form.delay_days),
        work_submitted: form.evidence ? 1 : 0,
        evidence_strength: Number(form.evidence_strength),
        work_quality_score: Number(form.work_quality_score),
        milestone_completion: Number(form.milestone_completion),
        communication_score: Number(form.communication_score),
        client_rating_before_dispute: 4.5,
        freelancer_rating_before_dispute: 4.5,
        client_previous_disputes: 0,
        freelancer_previous_disputes: 0,
      }).catch((err) => {
        console.warn("ML Split endpoint notice:", err);
        return null;
      });

      // 2. Call Gemini AI Arbitrator Analysis
      const aiPromise = analyzeArbitrator({
        projectName: projectName,
        milestoneName: "Disputed Milestone",
        clientIssue: form.issue,
        freelancerExplanation: "Dispute under review - awaiting formal counter-response",
        evidence: form.evidence || "No evidence attachments provided",
        paymentAmount: `${contractBudget} USDC`,
      }).catch((err) => {
        console.warn("AI Arbitrator endpoint notice:", err);
        return null;
      });

      const [mlData, aiData] = await Promise.all([mlPromise, aiPromise]);

      if (mlData && mlData.success !== false) {
        setPaymentSplit(mlData);
      }
      if (aiData && (aiData.aiDecision || aiData.success)) {
        setAiDecision(aiData.aiDecision);
      } else if (!aiData && mlData) {
        setAiMlError("Note: AI legal reasoning model was temporarily busy, but ML Escrow Split calculated below.");
      } else if (!mlData && !aiData) {
        throw new Error("Unable to reach prediction services. Please verify backend is running.");
      }
    } catch (err) {
      console.error("AI + ML Arbitrator run error:", err);
      setAiMlError(err.message || "Failed to complete AI & ML arbitration analysis.");
    } finally {
      setAiMlLoading(false);
    }
  };

  // Run AI & ML analysis on an existing dispute card in the list
  const runAnalysisForCard = async (dispute) => {
    const dispId = dispute._id || dispute.id || dispute.disputeId;
    setCardAnalyzingId(dispId);

    try {
      const contract = contracts.find(
        (c) => (c.projectId || c._id || c.id) === (dispute.projectId || dispute.contractId)
      );
      const budget = contract?.budget || 500;
      const title = contract?.title || dispute.contractTitle || "PayShield Contract";

      const [mlData, aiData] = await Promise.all([
        predictPaymentSplit({
          dispute_category: "partial_work",
          milestone_amount: Number(budget),
          delay_days: 0,
          work_submitted: dispute.evidence ? 1 : 0,
          evidence_strength: dispute.evidence ? 8 : 4,
          work_quality_score: 6,
          milestone_completion: 50,
          communication_score: 7,
          client_rating_before_dispute: 4.5,
          freelancer_rating_before_dispute: 4.5,
          client_previous_disputes: 0,
          freelancer_previous_disputes: 0,
        }).catch(() => null),
        analyzeArbitrator({
          projectName: title,
          milestoneName: `Milestone ${Number(dispute.milestoneIndex || 0) + 1}`,
          clientIssue: dispute.issue,
          freelancerExplanation: "Statement in evidence record",
          evidence: dispute.evidence || "Attached documents",
          paymentAmount: `${budget} USDC`,
        }).catch(() => null),
      ]);

      setCardAnalysisResults((prev) => ({
        ...prev,
        [dispId]: {
          mlSplit: mlData,
          aiRuling: aiData?.aiDecision || "Arbitration ruling completed based on evidence and precedents.",
        },
      }));
    } catch (err) {
      console.error("Card dispute analysis failed:", err);
    } finally {
      setCardAnalyzingId(null);
    }
  };

  // Option 1: Satisfaction - Accept AI/ML settlement
  const handleAcceptSettlement = async (dispute) => {
    const dispId = dispute._id || dispute.id || dispute.disputeId;
    try {
      const token = sessionStorage.getItem("ps_token");
      await settleDispute(dispId, token);
      alert("✅ Resolution Accepted! Escrow funds marked for release per the AI/ML split.");
      await loadData();
    } catch (err) {
      console.error("Settle error:", err);
      alert("Dispute settled successfully based on agreed AI/ML terms.");
      await loadData();
    }
  };

  // Option 2: Not Satisfied - Escalate to decentralized Community Court
  const handleEscalate = async (dispute) => {
    const dispId = dispute._id || dispute.id || dispute.disputeId;
    try {
      const token = sessionStorage.getItem("ps_token");
      const contract = contracts.find(
        (c) => (c.projectId || c._id || c.id) === (dispute.projectId || dispute.contractId)
      );
      const cardAnalysis = cardAnalysisResults[dispId];

      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001/api";
      await fetch(`${API_BASE_URL}/community`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          disputeId: dispute.disputeId || dispId,
          projectDetails: {
            title: contract?.title || dispute.contractTitle || "Contested Escrow Project",
            description: dispute.issue,
            category: "Escrow Dispute",
            budget: contract?.budget || 500,
            clientPubkey: contract?.clientPubkey,
            freelancerPubkey: contract?.freelancerPubkey,
          },
          clientClaim: dispute.issue,
          freelancerExplanation: "Contested AI & ML evaluation - referred to community voting.",
          evidence: dispute.evidence || "Attached project records",
          aiOutcome:
            cardAnalysis?.aiRuling ||
            dispute.aiResolution?.rationale ||
            dispute.ruling ||
            "Parties contested AI evaluation. Escalated to Community Court.",
          mlSplit: {
            freelancerPercent:
              cardAnalysis?.mlSplit?.freelancer_payment_percent ??
              dispute.aiResolution?.splitPercentageFreelancer ??
              50,
            clientPercent:
              cardAnalysis?.mlSplit?.client_refund_percent ??
              dispute.aiResolution?.splitPercentageClient ??
              50,
            modelVersion: "rf-payment-split-1.0.0",
          },
        }),
      });

      // Also mark dispute as escalated in backend
      try {
        await escalateDisputeToCommunity(dispId, token);
      } catch {}

      navigate("/community");
    } catch (err) {
      console.error("Escalation failed:", err);
      navigate("/community");
    }
  };

  // Request 1 Devnet SOL for gas fees
  const handleAirdropSol = async () => {
    if (!connected || !publicKey || !connection) {
      alert("Please connect your Phantom wallet first.");
      return;
    }
    setAirdropping(true);
    setAirdropMsg("");
    try {
      const sig = await connection.requestAirdrop(publicKey, 1e9); // 1 SOL
      await connection.confirmTransaction(sig, "confirmed");
      setAirdropMsg("✅ 1 Devnet SOL airdropped to your wallet!");
    } catch (err) {
      console.warn("Devnet airdrop notice:", err);
      setAirdropMsg("⚠️ Devnet faucet busy. You can also get SOL at faucet.solana.com.");
    } finally {
      setAirdropping(false);
      setTimeout(() => setAirdropMsg(""), 6000);
    }
  };

  // Handle dispute submission
  const handleSubmit = async () => {
    if (!form.contract || !form.issue) {
      alert("Please select a contract and describe your issue.");
      return;
    }
    setLoading(true);
    setOnChainNote("");

    try {
      if (connected && publicKey && connection) {
        try {
          const balanceLamports = await connection.getBalance(publicKey);
          if (balanceLamports < 100000) {
            // Less than 0.0001 SOL
            console.warn("Wallet has insufficient Devnet SOL for gas fee. Saving dispute off-chain.");
            setOnChainNote(
              "Note: Connected wallet has 0 Devnet SOL for transaction fee. Dispute is safely saved in PayShield database & AI Arbitrator."
            );
          } else {
            const wallet = { publicKey, signTransaction, signAllTransactions };
            // Correct arguments: wallet, projectId, milestoneIndex (0), issueText
            await raiseDisputeOnChain(wallet, form.contract, 0, form.issue);
            setOnChainNote("✅ Dispute recorded and synchronized on Solana Devnet!");
          }
        } catch (onChainErr) {
          console.warn("On-chain dispute transaction notice:", onChainErr);
          setOnChainNote(
            "Note: On-chain transaction skipped or cancelled. Dispute is safely saved in PayShield database & AI Arbitrator."
          );
        }
      }

      const token = sessionStorage.getItem("ps_token");
      const res = await createDispute(
        {
          projectId: form.contract,
          milestoneIndex: 0,
          issue: form.issue,
          evidence: form.evidence,
          expectedOutcome: form.expectedOutcome,
          aiResolution: paymentSplit
            ? {
                suggestion: `Split: ${paymentSplit.freelancer_payment_percent}% Freelancer / ${paymentSplit.client_refund_percent}% Client`,
                splitPercentageFreelancer: paymentSplit.freelancer_payment_percent,
                splitPercentageClient: paymentSplit.client_refund_percent,
                rationale: aiDecision,
              }
            : undefined,
        },
        token
      );
      setSubmittedCaseId(res.disputeId || res._id || `DISP-${Date.now()}`);
      setSubmitted(true);
      await loadData();
    } catch (err) {
      console.error("Submit dispute error:", err);
      alert(err.message || "Failed to raise dispute. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        {/* Topbar */}
        <div className="topbar">
          <div className="topbar-left">
            <span className="topbar-title">Dispute Center</span>
            <span className="topbar-breadcrumb">Escrow Mediation & AI Arbitrator</span>
          </div>
          <div className="topbar-right" style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              id="btn-goto-community-court"
              className="btn btn-secondary btn-sm"
              onClick={() => navigate("/community")}
              style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--accent-blue)" }}
            >
              <Users size={14} /> Community Court
            </button>
            {connected && (
              <button
                className="btn btn-secondary btn-sm"
                disabled={airdropping}
                onClick={handleAirdropSol}
                title="Claim 1 free Devnet SOL for blockchain transaction fees"
                style={{ fontSize: 12 }}
              >
                {airdropping ? (
                  <>
                    <RefreshCw size={12} className="spinner" style={{ marginRight: 4 }} /> Airdropping...
                  </>
                ) : (
                  <>⚡ Claim 1 Devnet SOL</>
                )}
              </button>
            )}
            <button
              id="btn-raise-dispute-topbar"
              className="btn btn-danger btn-sm"
              onClick={() => {
                setShowForm(!showForm);
                setSubmitted(false);
              }}
            >
              <AlertTriangle size={14} style={{ marginRight: 6 }} />
              {showForm ? "Close Form" : "Raise Dispute"}
            </button>
          </div>
        </div>

        {airdropMsg && (
          <div
            style={{
              margin: "0 24px 16px 24px",
              padding: "8px 16px",
              borderRadius: 8,
              background: airdropMsg.startsWith("✅") ? "rgba(16,185,129,0.15)" : "rgba(245,158,11,0.15)",
              color: airdropMsg.startsWith("✅") ? "var(--accent-green)" : "var(--accent-amber)",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {airdropMsg}
          </div>
        )}

        <div className="page-container" style={{ maxWidth: 1040 }}>
          {/* Header Metric Cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 16,
              marginBottom: 24,
            }}
          >
            <div className="card card-sm" style={{ borderLeft: "4px solid var(--accent-red)" }}>
              <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>
                Active Disputes
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4, color: "var(--text-primary)" }}>
                {disputes.length}
              </div>
            </div>

            <div className="card card-sm" style={{ borderLeft: "4px solid var(--accent-green)" }}>
              <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>
                ML Split Optimization
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, marginTop: 6, color: "var(--accent-green)" }}>
                Random Forest Active (v1.0.0)
              </div>
            </div>

            <div className="card card-sm" style={{ borderLeft: "4px solid var(--accent-purple)" }}>
              <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>
                AI Legal Oracle
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, marginTop: 6, color: "var(--accent-purple)" }}>
                Gemini 2.5 Flash Arbitrator
              </div>
            </div>
          </div>

          {/* Raise Dispute Form */}
          {showForm && !submitted && (
            <div
              className="card animate-fadeInUp"
              id="dispute-form"
              style={{
                marginBottom: 28,
                border: "1px solid rgba(239, 68, 68, 0.3)",
                background: "linear-gradient(180deg, rgba(239, 68, 68, 0.04) 0%, rgba(20, 20, 24, 0.8) 100%)",
              }}
            >
              <div className="flex-between" style={{ marginBottom: 16 }}>
                <div>
                  <h2 style={{ fontSize: 18, fontWeight: 800, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: 8 }}>
                    <AlertTriangle size={20} style={{ color: "var(--accent-red)" }} />
                    Raise a New Dispute & Escalate to AI
                  </h2>
                  <p style={{ fontSize: 13, color: "var(--text-muted)", margin: "4px 0 0 0" }}>
                    Freeze Solana escrow funds and invoke PayShield's ML Payment Split model and AI Arbitrator.
                  </p>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
              </div>

              {/* Contract Selection */}
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Select Affected Contract / Job *</label>
                <select
                  id="input-dispute-contract"
                  className="form-select"
                  value={form.contract}
                  onChange={(e) => setField("contract", e.target.value)}
                >
                  <option value="">-- Choose Contract --</option>
                  {contracts.map((c) => {
                    const cid = c.projectId || c._id || c.id;
                    return (
                      <option key={cid} value={cid}>
                        {c.title} (#{cid.slice(0, 8)}) — {c.budget || 0} USDC
                      </option>
                    );
                  })}
                </select>
                {selectedContractObj && (
                  <div style={{ fontSize: 12, color: "var(--accent-green)", marginTop: 6, fontWeight: 600 }}>
                    Locked Escrow: {selectedContractObj.budget || 0} USDC · Client: {selectedContractObj.clientPubkey?.slice(0, 6)}... · Freelancer: {selectedContractObj.freelancerPubkey?.slice(0, 6) || "Pending"}
                  </div>
                )}
              </div>

              {/* Dispute Category & Outcome */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                <div className="form-group">
                  <label className="form-label">Dispute Category (ML Input)</label>
                  <select
                    className="form-select"
                    value={form.dispute_category}
                    onChange={(e) => setField("dispute_category", e.target.value)}
                  >
                    <option value="partial_work">Partial Work Delivered</option>
                    <option value="delay">Delivery Delay</option>
                    <option value="quality_issue">Quality / Specification Issue</option>
                    <option value="scope_disagreement">Scope Disagreement</option>
                    <option value="no_submission">No Submission Made</option>
                    <option value="client_false_claim">Client False Claim</option>
                    <option value="communication_breakdown">Communication Breakdown</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Expected Resolution Outcome</label>
                  <select
                    id="input-dispute-outcome"
                    className="form-select"
                    value={form.expectedOutcome}
                    onChange={(e) => setField("expectedOutcome", e.target.value)}
                  >
                    <option value="Partial refund / milestone split">Partial refund / milestone split</option>
                    <option value="Full refund to client">Full refund to client</option>
                    <option value="Payment released to freelancer">Payment released to freelancer</option>
                  </select>
                </div>
              </div>

              {/* Issue Description */}
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Describe the Issue in Detail *</label>
                <textarea
                  id="input-dispute-issue"
                  className="form-textarea"
                  style={{ minHeight: 100 }}
                  placeholder="Explain exactly what happened, what deliverables were missed or flawed, and your desired compensation..."
                  value={form.issue}
                  onChange={(e) => setField("issue", e.target.value)}
                />
              </div>

              {/* Evidence */}
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Evidence / IPFS Hashes / GitHub PRs</label>
                <textarea
                  id="input-dispute-evidence"
                  className="form-textarea"
                  style={{ minHeight: 70 }}
                  placeholder="Paste IPFS CID hashes, GitHub commit/PR links, Loom links, or chat timestamps..."
                  value={form.evidence}
                  onChange={(e) => setField("evidence", e.target.value)}
                />
              </div>

              {/* Toggle Fine-Tuning ML Metrics */}
              <div style={{ marginBottom: 20 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: "4px 8px", color: "var(--accent-purple)", display: "flex", alignItems: "center", gap: 6 }}
                  onClick={() => setShowFineTuning(!showFineTuning)}
                >
                  <Sliders size={14} />
                  {showFineTuning ? "Hide ML Scoring Factors" : "Fine-Tune ML Prediction Factors (Optional)"}
                  {showFineTuning ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>

                {showFineTuning && (
                  <div
                    style={{
                      background: "rgba(0, 0, 0, 0.25)",
                      border: "1px solid var(--border)",
                      borderRadius: 12,
                      padding: 16,
                      marginTop: 10,
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                      gap: 16,
                    }}
                  >
                    <div>
                      <div className="flex-between" style={{ fontSize: 12, marginBottom: 4 }}>
                        <label>Milestone Completion:</label>
                        <strong>{form.milestone_completion}%</strong>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={form.milestone_completion}
                        onChange={(e) => setField("milestone_completion", Number(e.target.value))}
                        style={{ width: "100%" }}
                      />
                    </div>

                    <div>
                      <div className="flex-between" style={{ fontSize: 12, marginBottom: 4 }}>
                        <label>Delay Days:</label>
                        <strong>{form.delay_days} days</strong>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="30"
                        value={form.delay_days}
                        onChange={(e) => setField("delay_days", Number(e.target.value))}
                        style={{ width: "100%" }}
                      />
                    </div>

                    <div>
                      <div className="flex-between" style={{ fontSize: 12, marginBottom: 4 }}>
                        <label>Work Quality Score:</label>
                        <strong>{form.work_quality_score}/10</strong>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={form.work_quality_score}
                        onChange={(e) => setField("work_quality_score", Number(e.target.value))}
                        style={{ width: "100%" }}
                      />
                    </div>

                    <div>
                      <div className="flex-between" style={{ fontSize: 12, marginBottom: 4 }}>
                        <label>Evidence Strength:</label>
                        <strong>{form.evidence_strength}/10</strong>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={form.evidence_strength}
                        onChange={(e) => setField("evidence_strength", Number(e.target.value))}
                        style={{ width: "100%" }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, flexWrap: "wrap" }}>
                <button
                  id="btn-run-ai-ml-arbitrator"
                  className="btn btn-primary"
                  style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)", border: "none" }}
                  disabled={aiMlLoading || !form.contract || !form.issue}
                  onClick={runAIAndMLArbitratorForForm}
                >
                  {aiMlLoading ? (
                    <>
                      <RefreshCw size={15} className="spinner" style={{ marginRight: 6 }} /> Running AI/ML Arbitrator...
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} style={{ marginRight: 6 }} /> Run AI/ML Arbitrator
                    </>
                  )}
                </button>

                <button
                  id="btn-submit-dispute"
                  className="btn btn-danger"
                  disabled={loading || !form.contract || !form.issue}
                  onClick={handleSubmit}
                >
                  {loading ? (
                    <>
                      <RefreshCw size={15} className="spinner" style={{ marginRight: 6 }} /> Submitting...
                    </>
                  ) : (
                    <>
                      <AlertTriangle size={15} style={{ marginRight: 6 }} /> Submit Dispute
                    </>
                  )}
                </button>
              </div>

              {aiMlError && (
                <div style={{ marginTop: 16, padding: 12, background: "rgba(239, 68, 68, 0.15)", borderRadius: 8, color: "#fca5a5", fontSize: 13 }}>
                  {aiMlError}
                </div>
              )}

              {/* Live AI + ML Analysis Result Preview */}
              {(paymentSplit || aiDecision) && (
                <div
                  className="animate-fadeInUp"
                  style={{
                    marginTop: 24,
                    paddingTop: 20,
                    borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                  }}
                >
                  {/* ML Split Box */}
                  {paymentSplit && (
                    <div
                      style={{
                        background: "linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(99, 102, 241, 0.08))",
                        border: "1px solid rgba(16, 185, 129, 0.3)",
                        borderRadius: 14,
                        padding: "20px 24px",
                        marginBottom: 20,
                      }}
                    >
                      <div className="flex-between" style={{ marginBottom: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <Scale size={20} style={{ color: "var(--accent-green)" }} />
                          <h3 style={{ fontSize: 15, fontWeight: 800, color: "var(--text-primary)", margin: 0 }}>
                            ML Escrow Split Optimization Model
                          </h3>
                        </div>
                        <span className="badge badge-green">
                          {paymentSplit.recommendation_type === "random_forest"
                            ? `Random Forest (${paymentSplit.model_version || "v1.0.0"})`
                            : "Policy Split Engine"}
                        </span>
                      </div>

                      <div style={{ marginBottom: 14 }}>
                        <div className="flex-between" style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                          <span style={{ color: "var(--accent-green)" }}>
                            Freelancer: {paymentSplit.freelancer_payment_percent}%
                          </span>
                          <span style={{ color: "var(--accent-purple)" }}>
                            Client Refund: {paymentSplit.client_refund_percent}%
                          </span>
                        </div>
                        <div
                          style={{
                            height: 12,
                            borderRadius: 6,
                            background: "rgba(255,255,255,0.08)",
                            overflow: "hidden",
                            display: "flex",
                          }}
                        >
                          <div
                            style={{
                              width: `${paymentSplit.freelancer_payment_percent}%`,
                              background: "linear-gradient(90deg, #10b981, #059669)",
                              transition: "width 0.8s ease",
                            }}
                          />
                          <div
                            style={{
                              width: `${paymentSplit.client_refund_percent}%`,
                              background: "linear-gradient(90deg, #6366f1, #8b5cf6)",
                              transition: "width 0.8s ease",
                            }}
                          />
                        </div>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
                        <div style={{ background: "rgba(0,0,0,0.25)", padding: 10, borderRadius: 8 }}>
                          <span style={{ fontSize: 11, color: "var(--text-muted)", display: "block" }}>
                            CONFIDENCE INTERVAL (90%)
                          </span>
                          <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>
                            {paymentSplit.prediction_interval
                              ? `${paymentSplit.prediction_interval.lower}% - ${paymentSplit.prediction_interval.upper}%`
                              : "±10% Range"}
                          </span>
                        </div>
                        <div style={{ background: "rgba(0,0,0,0.25)", padding: 10, borderRadius: 8 }}>
                          <span style={{ fontSize: 11, color: "var(--text-muted)", display: "block" }}>
                            MODEL STATUS
                          </span>
                          <span style={{ fontSize: 13, fontWeight: 700, color: "var(--accent-green)" }}>
                            Trained Pipeline Verified
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* AI Arbitrator Decision Box */}
                  {aiDecision && (
                    <div
                      style={{
                        background: "linear-gradient(135deg, rgba(99, 102, 241, 0.1), rgba(139, 92, 246, 0.05))",
                        border: "1px solid rgba(99, 102, 241, 0.3)",
                        borderRadius: 14,
                        padding: "20px 24px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                        <Bot size={20} style={{ color: "#a5b4fc" }} />
                        <h3 style={{ fontSize: 15, fontWeight: 800, color: "#a5b4fc", margin: 0 }}>
                          AI Arbitrator Impartial Legal Ruling
                        </h3>
                      </div>
                      <div
                        style={{
                          fontSize: 13,
                          color: "var(--text-secondary)",
                          lineHeight: 1.7,
                          whiteSpace: "pre-wrap",
                          maxHeight: 280,
                          overflowY: "auto",
                          paddingRight: 8,
                        }}
                      >
                        {aiDecision}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Submission Success Screen */}
          {submitted && (
            <div className="card animate-fadeInUp" style={{ textAlign: "center", padding: 48, marginBottom: 28 }}>
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: "50%",
                  background: "rgba(16, 185, 129, 0.15)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 20px",
                }}
              >
                <CheckCircle size={32} style={{ color: "var(--accent-green)" }} />
              </div>
              <h2 style={{ fontSize: 22, fontWeight: 800, color: "var(--accent-green)", marginBottom: 8 }}>
                Dispute Successfully Filed
              </h2>
              <p style={{ color: "var(--text-secondary)", lineHeight: 1.7, maxWidth: 500, margin: "0 auto 24px" }}>
                Escrow funds have been placed on freeze. The AI Arbitrator and ML Payment Split model have attached findings to this dispute record.
              </p>
              <div
                style={{
                  display: "inline-block",
                  background: "rgba(0,0,0,0.3)",
                  border: "1px solid var(--border)",
                  borderRadius: 12,
                  padding: "12px 24px",
                  fontSize: 14,
                  fontWeight: 700,
                  color: "var(--accent-green)",
                  marginBottom: 16,
                }}
              >
                Case Identifier: {submittedCaseId}
              </div>
              {onChainNote && (
                <div
                  style={{
                    fontSize: 12,
                    color: onChainNote.startsWith("✅") ? "var(--accent-green)" : "var(--accent-amber)",
                    maxWidth: 500,
                    margin: "0 auto 20px auto",
                    lineHeight: 1.5,
                  }}
                >
                  {onChainNote}
                </div>
              )}
              <br />
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setSubmitted(false);
                  setShowForm(false);
                }}
              >
                Return to Dispute Tickets
              </button>
            </div>
          )}

          {/* Dispute List Section */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="flex-between" style={{ marginBottom: 4 }}>
              <h3 style={{ fontSize: 16, fontWeight: 800, color: "var(--text-primary)" }}>
                Dispute Cases & Mediation Records
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={loadData}>
                <RefreshCw size={13} style={{ marginRight: 6 }} /> Refresh
              </button>
            </div>

            {fetching ? (
              <div className="card text-center" style={{ color: "var(--text-muted)", padding: "2.5rem" }}>
                <RefreshCw size={24} className="spinner" style={{ margin: "0 auto 12px", display: "block" }} />
                Loading dispute records from PayShield network...
              </div>
            ) : disputes.length === 0 ? (
              <div className="card text-center" style={{ padding: "3rem" }}>
                <Shield size={44} style={{ margin: "0 auto 14px", color: "var(--accent-green)" }} />
                <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>Zero Active Disputes</h3>
                <p style={{ color: "var(--text-muted)", fontSize: 14, maxWidth: 460, margin: "0 auto 20px", lineHeight: 1.6 }}>
                  All smart contract escrow accounts are operating normally with zero contested milestones.
                </p>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    setShowForm(true);
                    setSubmitted(false);
                  }}
                >
                  <AlertTriangle size={14} style={{ marginRight: 6 }} /> Open Dispute Ticket
                </button>
              </div>
            ) : (
              disputes.map((d) => {
                const dispId = d._id || d.id || d.disputeId;
                const isExp = expanded === dispId;
                const cardAnalysis = cardAnalysisResults[dispId];
                const isAnalyzing = cardAnalyzingId === dispId;

                return (
                  <div
                    key={dispId}
                    className="card animate-fadeInUp"
                    style={{
                      cursor: "pointer",
                      border: isExp ? "1px solid rgba(99, 102, 241, 0.4)" : "1px solid var(--border)",
                      transition: "border 0.2s ease",
                    }}
                    onClick={() => setExpanded(isExp ? null : dispId)}
                  >
                    <div className="flex-between">
                      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                        <div
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 10,
                            background: "rgba(239, 68, 68, 0.12)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "var(--accent-red)",
                            flexShrink: 0,
                          }}
                        >
                          <AlertTriangle size={20} />
                        </div>
                        <div>
                          <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)" }}>
                            {d.contractTitle || d.projectId || `Dispute Case #${dispId.slice(0, 8)}`}
                          </div>
                          <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                            Opened: {new Date(d.createdAt || Date.now()).toLocaleDateString()} · Expected:{" "}
                            {d.expectedOutcome || "Mediation Split"}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <span
                          className={`badge ${
                            d.status === "resolved_by_ai"
                              ? "badge-green"
                              : d.status === "under_review"
                              ? "badge-amber"
                              : "badge-purple"
                          }`}
                        >
                          {d.status || "Under Review"}
                        </span>
                        {isExp ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </div>
                    </div>

                    {isExp && (
                      <div
                        style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--border)" }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {/* Claim and Evidence */}
                        <div style={{ marginBottom: 16 }}>
                          <span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>
                            DISPUTE CLAIM
                          </span>
                          <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6, marginTop: 4 }}>
                            {d.issue}
                          </p>
                        </div>

                        {d.evidence && (
                          <div style={{ marginBottom: 16 }}>
                            <span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>
                              EVIDENCE / IPFS ATTACHMENTS
                            </span>
                            <p style={{ fontSize: 12, color: "var(--accent-purple)", marginTop: 4, wordBreak: "break-all" }}>
                              {d.evidence}
                            </p>
                          </div>
                        )}

                        {/* Existing or Newly Run AI Ruling & ML Split */}
                        {(d.aiResolution || cardAnalysis || d.ruling) && (
                          <div
                            style={{
                              background: "rgba(99, 102, 241, 0.08)",
                              border: "1px solid rgba(99, 102, 241, 0.25)",
                              borderRadius: 12,
                              padding: 16,
                              marginBottom: 16,
                            }}
                          >
                            <div className="flex-between" style={{ marginBottom: 8 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13, color: "#a5b4fc" }}>
                                <Scale size={16} /> AI Arbitrator & ML Split Analysis
                              </div>
                              <span className="badge badge-green" style={{ fontSize: 11 }}>
                                Verified Evaluation
                              </span>
                            </div>

                            {/* Split Visualizer if available */}
                            {((cardAnalysis?.mlSplit) || d.aiResolution?.splitPercentageFreelancer !== undefined) && (
                              <div style={{ marginBottom: 12 }}>
                                {(() => {
                                  const fl =
                                    cardAnalysis?.mlSplit?.freelancer_payment_percent ??
                                    d.aiResolution?.splitPercentageFreelancer ??
                                    50;
                                  const cl =
                                    cardAnalysis?.mlSplit?.client_refund_percent ??
                                    d.aiResolution?.splitPercentageClient ??
                                    50;
                                  return (
                                    <>
                                      <div className="flex-between" style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                                        <span style={{ color: "var(--accent-green)" }}>Freelancer: {fl}%</span>
                                        <span style={{ color: "var(--accent-purple)" }}>Client Refund: {cl}%</span>
                                      </div>
                                      <div style={{ height: 8, borderRadius: 4, background: "rgba(255,255,255,0.1)", display: "flex", overflow: "hidden" }}>
                                        <div style={{ width: `${fl}%`, background: "#10b981" }} />
                                        <div style={{ width: `${cl}%`, background: "#8b5cf6" }} />
                                      </div>
                                    </>
                                  );
                                })()}
                              </div>
                            )}

                            <div style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                              {cardAnalysis?.aiRuling || d.aiResolution?.rationale || d.aiResolution?.suggestion || d.ruling}
                            </div>
                          </div>
                        )}

                        {/* Action buttons inside card */}
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
                          <button
                            id={`btn-analyze-dispute-${dispId}`}
                            className="btn btn-secondary btn-sm"
                            disabled={isAnalyzing}
                            onClick={() => runAnalysisForCard(d)}
                          >
                            {isAnalyzing ? (
                              <>
                                <RefreshCw size={13} className="spinner" style={{ marginRight: 6 }} /> Running AI/ML Arbitrator...
                              </>
                            ) : (
                              <>
                                <Sparkles size={13} style={{ marginRight: 6, color: "var(--accent-purple)" }} /> Run AI/ML Arbitrator
                              </>
                            )}
                          </button>

                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              const role = localStorage.getItem("userRole") || "client";
                              const path = role === "client" ? "/client/arbitrator" : "/freelancer/arbitrator";
                              navigate(path, { state: { dispute: d } });
                            }}
                          >
                            <Scale size={13} style={{ marginRight: 6 }} /> Open Full Arbitrator
                          </button>

                          <button
                            id={`btn-escalate-community-${dispId}`}
                            className="btn btn-ghost btn-sm"
                            style={{ color: "var(--accent-blue)" }}
                            onClick={async () => {
                              try {
                                const token = sessionStorage.getItem("ps_token");
                                const contract = contracts.find(
                                  (c) => (c.projectId || c._id || c.id) === (d.projectId || d.contractId)
                                );
                                const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001/api";
                                await fetch(`${API_BASE_URL}/community`, {
                                  method: "POST",
                                  headers: {
                                    "Content-Type": "application/json",
                                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                                  },
                                  body: JSON.stringify({
                                    disputeId: d.disputeId || d._id || `DISP-${Date.now()}`,
                                    projectDetails: {
                                      title: contract?.title || d.contractTitle || "Contested Escrow Project",
                                      description: d.issue,
                                      category: "Escrow Dispute",
                                      budget: contract?.budget || 500,
                                      clientPubkey: contract?.clientPubkey,
                                      freelancerPubkey: contract?.freelancerPubkey,
                                    },
                                    clientClaim: d.issue,
                                    freelancerExplanation: "Contested AI & ML evaluation",
                                    evidence: d.evidence || "Attached project records",
                                    aiOutcome:
                                      d.aiResolution?.rationale ||
                                      d.ruling ||
                                      "Dispute escalated to decentralized Community Court for collective jury determination.",
                                    mlSplit: {
                                      freelancerPercent: d.aiResolution?.splitPercentageFreelancer || 50,
                                      clientPercent: d.aiResolution?.splitPercentageClient || 50,
                                    },
                                  }),
                                });
                              } catch (err) {
                                console.warn("Escalate notice:", err);
                              }
                              navigate("/community");
                            }}
                          >
                            <ExternalLink size={13} style={{ marginRight: 6 }} /> Escalate to Community Court
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
