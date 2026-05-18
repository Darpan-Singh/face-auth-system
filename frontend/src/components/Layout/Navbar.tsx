import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.brand}>🔐 FaceAuth</Link>
      <div style={styles.right}>
        {user ? (
          <>
            <span style={styles.name}>{user.name}</span>
            <span style={styles.role}>{user.role}</span>
            <button style={styles.logoutBtn} onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <Link to="/login" style={styles.link}>Login</Link>
        )}
      </div>
    </nav>
  );
}

const styles: Record<string, React.CSSProperties> = {
  nav: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "0 24px", height: 56,
    background: "rgba(15,23,42,0.95)",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
    position: "sticky", top: 0, zIndex: 100,
    backdropFilter: "blur(12px)",
  },
  brand: { fontSize: 18, fontWeight: 700, color: "#7dd3fc", textDecoration: "none" },
  right: { display: "flex", alignItems: "center", gap: 14 },
  name: { fontSize: 14, color: "#e2e8f0" },
  role: {
    fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.8,
    background: "rgba(99,102,241,0.2)", color: "#a5b4fc",
    padding: "2px 8px", borderRadius: 20,
  },
  logoutBtn: {
    padding: "6px 14px", borderRadius: 6,
    background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)",
    color: "#fca5a5", cursor: "pointer", fontSize: 13, fontWeight: 500,
  },
  link: { color: "#7dd3fc", textDecoration: "none", fontSize: 14 },
};
