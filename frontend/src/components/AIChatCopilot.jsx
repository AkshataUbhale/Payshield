import { useState } from "react";

/**
 * AIChatCopilot — Global floating AI assistant widget
 * Appears on every authenticated page. Supports natural language queries
 * to the PayShield AI Agent (Solana RPC, GitHub PoW, Platform Rules).
 */
export default function AIChatCopilot() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Floating Action Button */}
      <button
        id="ai-copilot-fab"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: "fixed",
          bottom: 28,
          right: 28,
          zIndex: 9999,
          width: 58,
          height: 58,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #6366f1, #3b82f6)",
          border: "none",
          color: "white",
          fontSize: 26,
          cursor: "pointer",
          boxShadow: "0 6px 28px rgba(99, 102, 241, 0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: "transform 0.2s ease, box-shadow 0.2s ease",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = "scale(1.1)";
          e.currentTarget.style.boxShadow = "0 8px 36px rgba(99, 102, 241, 0.7)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = "scale(1)";
          e.currentTarget.style.boxShadow = "0 6px 28px rgba(99, 102, 241, 0.5)";
        }}
        title="PayShield AI Copilot"
      >
        {isOpen ? "✕" : "🤖"}
      </button>

      {/* Chat Drawer */}
      {isOpen && (
        <div
          id="ai-copilot-drawer"
          style={{
            position: "fixed",
            bottom: 100,
            right: 28,
            zIndex: 9998,
            width: 400,
            maxHeight: "70vh",
            borderRadius: 20,
            background: "#0f1320",
            border: "1px solid rgba(99, 102, 241, 0.25)",
            boxShadow: "0 12px 48px rgba(0, 0, 0, 0.6), 0 0 60px rgba(99, 102, 241, 0.08)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            fontFamily: "'Inter', -apple-system, sans-serif",
            animation: "copilotSlideUp 0.25s ease-out",
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: "16px 20px",
              background: "linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(59, 130, 246, 0.1))",
              borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: "linear-gradient(135deg, #6366f1, #3b82f6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 16,
                flexShrink: 0,
              }}
            >
              🤖
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#f0f4ff" }}>
                PayShield AI Copilot
              </div>
              <div style={{ fontSize: 11, color: "#64748b" }}>
                Solana RPC · GitHub MCP · RAG Knowledge
              </div>
            </div>
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: "#10b981",
                boxShadow: "0 0 8px rgba(16, 185, 129, 0.6)",
              }}
            />
          </div>

          {/* RAG Global Search Iframe */}
          <div
            style={{
              flex: 1,
              width: "100%",
              height: "500px",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <iframe 
              src="http://localhost:7860/" 
              style={{ width: "100%", height: "100%", border: "none" }}
              title="RAG Global Search"
            />
          </div>
        </div>
      )}

      {/* Inline Keyframe Animations */}
      <style>{`
        @keyframes copilotSlideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.96); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes copilotPulse {
          0%, 100% { opacity: 0.3; }
          50%      { opacity: 1; }
        }
        .copilot-dot {
          animation: copilotPulse 1.2s infinite;
          font-size: 10px;
          color: #6366f1;
        }
      `}</style>
    </>
  );
}
