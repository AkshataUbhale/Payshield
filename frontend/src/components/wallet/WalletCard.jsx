import { Wallet, ExternalLink, Copy, Check, ArrowUpRight, ArrowDownLeft, ArrowLeftRight, Droplet } from "lucide-react";
import { useState } from "react";

export default function WalletCard({
  balance = "0.00",
  solBalance = "0.00",
  network = "Solana Devnet",
  address,
  onAirdrop,
  airdropping = false,
  onSend,
  onReceive,
  onSwap
}) {
  const [copied, setCopied] = useState(false);

  const copyAddr = () => {
    if (address && address !== "Not connected") {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const solNum = parseFloat(solBalance) || 0;
  const usdcNum = parseFloat(balance) || 0;
  const totalUsd = (solNum * 175.40 + usdcNum).toFixed(2);

  return (
    <div style={{
      background: "linear-gradient(145deg, #181826 0%, #12121d 100%)",
      border: "1px solid rgba(121, 64, 236, 0.25)",
      borderRadius: 22,
      padding: "26px 28px",
      position: "relative",
      overflow: "hidden",
      boxShadow: "0 16px 36px -8px rgba(0, 0, 0, 0.6), 0 0 30px rgba(121, 64, 236, 0.15)",
      backdropFilter: "blur(20px)"
    }}>
      {/* Phantom Glow Orb */}
      <div style={{
        position: "absolute", top: -50, right: -50,
        width: 160, height: 160,
        background: "radial-gradient(circle, rgba(121, 64, 236, 0.35), transparent 70%)",
        borderRadius: "50%", pointerEvents: "none",
        filter: "blur(15px)"
      }} />

      {/* Header with Network Badge */}
      <div className="flex-between" style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 42, height: 42, borderRadius: 14,
            background: "linear-gradient(135deg, #7940ec 0%, #a855f7 100%)",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 4px 16px rgba(121, 64, 236, 0.45)"
          }}>
            <Wallet size={20} color="white" />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.01em" }}>
              Portfolio Vault
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
              <div style={{
                width: 7, height: 7, borderRadius: "50%",
                background: "#10b981",
                boxShadow: "0 0 8px #10b981"
              }} />
              <span style={{ fontSize: 11, color: "#6ee7b7", fontWeight: 600, letterSpacing: "0.02em" }}>
                {network}
              </span>
            </div>
          </div>
        </div>

        {onAirdrop && address && address !== "Not connected" && (
          <button
            id="btn-request-airdrop"
            className="btn btn-secondary btn-sm"
            onClick={onAirdrop}
            disabled={airdropping}
            style={{
              fontSize: 12, padding: "6px 14px",
              background: "rgba(121, 64, 236, 0.16)",
              border: "1px solid rgba(121, 64, 236, 0.4)",
              color: "#c4b5fd",
              borderRadius: 9999
            }}
          >
            {airdropping ? <span className="spinner" /> : (
              <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <Droplet size={13} /> +1 SOL Faucet
              </span>
            )}
          </button>
        )}
      </div>

      {/* Aggregate USD Portfolio Valuation */}
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>
          Total Estimated Balance
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <div style={{
            fontSize: 36, fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif",
            color: "#ffffff", letterSpacing: "-0.03em"
          }}>
            ${totalUsd}
          </div>
          <div style={{
            fontSize: 12, fontWeight: 700, color: "#10b981",
            background: "rgba(16, 185, 129, 0.14)",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            padding: "2px 8px", borderRadius: 999
          }}>
            +5.4% 24h
          </div>
        </div>
      </div>

      {/* Token Holdings Breakdown Pills */}
      <div style={{
        display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10,
        marginBottom: 20, padding: "12px",
        background: "rgba(255, 255, 255, 0.03)",
        border: "1px solid rgba(255, 255, 255, 0.06)",
        borderRadius: 14
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{
            width: 28, height: 28, borderRadius: "50%",
            background: "linear-gradient(135deg, #9945FF 0%, #14F195 100%)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 11, fontWeight: 800, color: "#000"
          }}>
            ◎
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>{solBalance} SOL</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>≈ ${(parseFloat(solBalance || 0) * 175).toFixed(2)}</div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{
            width: 28, height: 28, borderRadius: "50%",
            background: "linear-gradient(135deg, #2775CA 0%, #3B82F6 100%)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 11, fontWeight: 800, color: "#fff"
          }}>
            $
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>{balance} USDC</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>≈ ${parseFloat(balance || 0).toFixed(2)}</div>
          </div>
        </div>
      </div>

      {/* Phantom Action Buttons (Deposit / Send / Swap / Receive) */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 18 }}>
        <button
          onClick={onSend}
          className="btn btn-ghost btn-sm"
          style={{
            borderRadius: 12, padding: "10px 8px",
            background: "rgba(255, 255, 255, 0.04)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            display: "flex", flexDirection: "column", gap: 4, height: "auto"
          }}
        >
          <ArrowUpRight size={16} color="#a78bfa" />
          <span style={{ fontSize: 11, fontWeight: 600, color: "#e2e8f0" }}>Send</span>
        </button>

        <button
          onClick={onReceive}
          className="btn btn-ghost btn-sm"
          style={{
            borderRadius: 12, padding: "10px 8px",
            background: "rgba(255, 255, 255, 0.04)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            display: "flex", flexDirection: "column", gap: 4, height: "auto"
          }}
        >
          <ArrowDownLeft size={16} color="#34d399" />
          <span style={{ fontSize: 11, fontWeight: 600, color: "#e2e8f0" }}>Receive</span>
        </button>

        <button
          onClick={onSwap}
          className="btn btn-ghost btn-sm"
          style={{
            borderRadius: 12, padding: "10px 8px",
            background: "rgba(121, 64, 236, 0.12)",
            border: "1px solid rgba(121, 64, 236, 0.3)",
            display: "flex", flexDirection: "column", gap: 4, height: "auto"
          }}
        >
          <ArrowLeftRight size={16} color="#c4b5fd" />
          <span style={{ fontSize: 11, fontWeight: 600, color: "#c4b5fd" }}>Swap</span>
        </button>
      </div>

      {/* Address Pill with 1-Click Copy */}
      {address && (
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          background: "rgba(0, 0, 0, 0.3)",
          border: "1px solid rgba(255, 255, 255, 0.06)",
          borderRadius: 12, padding: "6px 12px"
        }}>
          <div style={{
            flex: 1, fontSize: 12, fontFamily: "'Courier New', monospace",
            color: "var(--text-secondary)",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
          }}>
            {address}
          </div>
          <button
            id="btn-copy-address"
            onClick={copyAddr}
            title={copied ? "Copied!" : "Copy Full Address"}
            style={{
              background: copied ? "rgba(16, 185, 129, 0.2)" : "rgba(121, 64, 236, 0.18)",
              border: copied ? "1px solid rgba(16, 185, 129, 0.4)" : "1px solid rgba(121, 64, 236, 0.35)",
              borderRadius: 8, padding: "6px 10px", cursor: "pointer",
              color: copied ? "#6ee7b7" : "#c4b5fd", fontSize: 11, fontWeight: 600,
              display: "flex", alignItems: "center", gap: 4, transition: "all 0.2s ease"
            }}
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      )}
    </div>
  );
}

