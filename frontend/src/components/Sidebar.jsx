import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard, FileText, Briefcase, Users, Wallet,
  Bell, Settings, LogOut, Shield, ChevronRight,
  PlusCircle, Search, Send, Star, History, AlertTriangle, User,
  MessageSquare, ArrowLeftRight, Activity, Zap
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useWallet } from "../hooks/useWallet";

const FREELANCER_NAV = [
  {
    section: "MAIN",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, to: "/freelancer/dashboard" },
      { label: "Browse Jobs", icon: Search, to: "/freelancer/jobs" },
      { label: "My Contracts", icon: FileText, to: "/freelancer/contracts" },
      { label: "Submit Work", icon: Send, to: "/submit" },
      { label: "Messages", icon: MessageSquare, to: "/chat" },
      { label: "Community Court", icon: Users, to: "/community" },
    ]
  },
  {
    section: "EARNINGS",
    items: [
      { label: "Payments", icon: Wallet, to: "/freelancer/payments" },
      { label: "Wallet", icon: Wallet, to: "/wallet" },
      { label: "Transactions", icon: History, to: "/transactions" },
    ]
  },
  {
    section: "PROFILE",
    items: [
      { label: "My Profile", icon: User, to: "/freelancer/profile" },
      { label: "Reviews", icon: Star, to: "/freelancer/reviews" },
      { label: "Disputes", icon: AlertTriangle, to: "/dispute" },
    ]
  },
];

const CLIENT_NAV = [
  {
    section: "MAIN",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, to: "/client/dashboard" },
      { label: "Post a Job", icon: PlusCircle, to: "/client/post-job" },
      { label: "My Jobs", icon: Briefcase, to: "/client/jobs" },
      { label: "Hire Freelancer", icon: Users, to: "/client/freelancers" },
      { label: "Messages", icon: MessageSquare, to: "/chat" },
      { label: "Community Court", icon: Users, to: "/community" },
    ]
  },
  {
    section: "CONTRACTS",
    items: [
      { label: "Contracts", icon: FileText, to: "/contracts" },
      { label: "Create Escrow", icon: Shield, to: "/create" },
      { label: "Approve Work", icon: FileText, to: "/approve" },
    ]
  },
  {
    section: "ACCOUNT",
    items: [
      { label: "Wallet", icon: Wallet, to: "/wallet" },
      { label: "Transactions", icon: History, to: "/transactions" },
      { label: "Disputes", icon: AlertTriangle, to: "/dispute" },
      { label: "My Profile", icon: User, to: "/client/profile" },
    ]
  },
];

export default function Sidebar({ walletAddress }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, updateUser } = useAuth();
  const { shortAddress, connected } = useWallet();

  const role = user?.role || localStorage.getItem("userRole") || "freelancer";
  const navGroups = role === "client" ? CLIENT_NAV : FREELANCER_NAV;

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + "/");

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const toggleRole = async () => {
    const nextRole = role === "client" ? "freelancer" : "client";
    if (typeof updateUser === "function") {
      updateUser({ role: nextRole });
    }
    localStorage.setItem("userRole", nextRole);
    try {
      const token = sessionStorage.getItem("ps_token");
      const pubkey = user?.walletAddress || (typeof walletAddress === "string" ? walletAddress : null);
      if (pubkey || token) {
        await api.saveUserRole({ role: nextRole, publicKey: pubkey }, token);
      }
    } catch (e) {
      console.warn("Could not sync role change to backend:", e);
    }
    navigate(nextRole === "client" ? "/client/dashboard" : "/freelancer/dashboard");
  };

  const displayAddr = shortAddress || (walletAddress && typeof walletAddress === "string"
    ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
    : (user?.walletAddress && typeof user.walletAddress === "string"
        ? `${user.walletAddress.slice(0, 6)}...${user.walletAddress.slice(-4)}`
        : null));

  return (
    <div className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo" style={{ cursor: "pointer" }} onClick={() => navigate("/")}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "linear-gradient(135deg, #7940ec 0%, #a855f7 100%)",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 4px 16px rgba(121, 64, 236, 0.45)"
          }}>
            <Shield size={18} color="white" />
          </div>
          <div>
            <div className="sidebar-logo-text" style={{
              background: "linear-gradient(135deg, #ffffff 0%, #c4b5fd 100%)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
              fontSize: 20, fontWeight: 800, letterSpacing: "-0.03em"
            }}>
              PayShield
            </div>
          </div>
        </div>
        <div className="sidebar-logo-badge" style={{
          marginTop: 6,
          color: "#9d9db5",
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: "0.1em"
        }}>
          {role === "client" ? "CLIENT PORTAL" : "FREELANCER PORTAL"}
        </div>
      </div>

      {/* Role Switcher Toggle */}
      <div style={{ padding: "0 12px 14px" }}>
        <button
          id="btn-sidebar-role-toggle"
          type="button"
          onClick={toggleRole}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            padding: "9px 12px",
            background: role === "client"
              ? "linear-gradient(135deg, rgba(6, 182, 212, 0.12), rgba(121, 64, 236, 0.08))"
              : "linear-gradient(135deg, rgba(121, 64, 236, 0.16), rgba(147, 51, 234, 0.08))",
            border: role === "client"
              ? "1px solid rgba(6, 182, 212, 0.3)"
              : "1px solid rgba(121, 64, 236, 0.35)",
            borderRadius: 12,
            color: role === "client" ? "#67e8f9" : "#c4b5fd",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
            transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2)"
          }}
        >
          <ArrowLeftRight size={13} />
          <span>{role === "client" ? "Switch to Freelancer ⚡" : "Switch to Client 💼"}</span>
        </button>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        {navGroups.map(group => (
          <div key={group.section}>
            <div className="nav-section-label" style={{ color: "#67677e", fontSize: 10, letterSpacing: "0.12em" }}>{group.section}</div>
            {group.items.map(item => (
              <div
                key={item.to}
                className={`nav-item${isActive(item.to) ? " active" : ""}`}
                onClick={() => navigate(item.to)}
              >
                <item.icon size={16} className="nav-icon" />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.badge && (
                  <span
                    style={{
                      fontSize: 9,
                      fontWeight: 800,
                      color: "#00f2ff",
                      background: "rgba(0, 242, 255, 0.15)",
                      border: "1px solid rgba(0, 242, 255, 0.4)",
                      padding: "1px 5px",
                      borderRadius: 4,
                      letterSpacing: "0.05em"
                    }}
                  >
                    {item.badge}
                  </span>
                )}
                {isActive(item.to) && <ChevronRight size={12} style={{ opacity: 0.7, marginLeft: 4 }} />}
              </div>
            ))}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer" style={{ borderColor: "rgba(255, 255, 255, 0.08)" }}>
        {/* Wallet status */}
        {displayAddr && (
          <div
            className="wallet-badge"
            style={{
              marginBottom: 12,
              background: "rgba(121, 64, 236, 0.12)",
              border: "1px solid rgba(121, 64, 236, 0.3)",
              borderRadius: 12,
              color: "#c4b5fd"
            }}
            onClick={() => navigate("/wallet")}
          >
            <div className="wallet-dot" />
            <span style={{ fontFamily: "'Courier New',monospace", fontSize: 12 }}>{displayAddr}</span>
          </div>
        )}

        {/* User */}
        {user && (
          <div style={{
            display: "flex", alignItems: "center", gap: 10,
            padding: "10px 12px", borderRadius: 12, marginBottom: 6,
            background: "rgba(255, 255, 255, 0.03)",
            border: "1px solid rgba(255, 255, 255, 0.05)"
          }}>
            <div style={{
              width: 32, height: 32, borderRadius: "50%",
              background: "linear-gradient(135deg, #7940ec 0%, #a855f7 100%)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 13, fontWeight: 700, color: "white", flexShrink: 0,
              boxShadow: "0 2px 8px rgba(121, 64, 236, 0.35)"
            }}>
              {user.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                {user.name}
              </div>
              <div style={{ fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                {role}
              </div>
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
          <div
            className="nav-item"
            style={{ flex: 1, padding: "8px 10px", fontSize: 13, justifyContent: "center" }}
            onClick={() => navigate("/settings")}
          >
            <Settings size={14} /> Settings
          </div>
          <div
            className="nav-item"
            style={{ flex: 1, padding: "8px 10px", fontSize: 13, justifyContent: "center", color: "#fca5a5", background: "rgba(239, 68, 68, 0.08)" }}
            onClick={handleLogout}
          >
            <LogOut size={14} /> Logout
          </div>
        </div>
      </div>
    </div>
  );
}
