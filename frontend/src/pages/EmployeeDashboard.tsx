import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { getEmployee } from "../api/employees";
import type { Employee } from "../types";

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [emp, setEmp] = useState<Employee | null>(null);

  useEffect(() => {
    if (user) getEmployee(user.sub).then(setEmp).catch(console.error);
  }, [user]);

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.avatar}>{user?.name?.[0]?.toUpperCase() ?? "?"}</div>
        <h1 style={styles.name}>{user?.name}</h1>
        <p style={styles.email}>{user?.email}</p>
        <span style={styles.role}>{user?.role}</span>

        {emp && (
          <div style={styles.info}>
            <div style={styles.infoRow}>
              <span style={styles.infoLabel}>Face Registered</span>
              <span style={{ ...styles.badge, ...(emp.face_registered ? styles.badgeOk : styles.badgeWarn) }}>
                {emp.face_registered ? "✓ Registered" : "✗ Not registered"}
              </span>
            </div>
            <div style={styles.infoRow}>
              <span style={styles.infoLabel}>Member Since</span>
              <span style={styles.infoVal}>{new Date(emp.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        )}

        {emp && !emp.face_registered && (
          <Link to="/register-face" style={styles.registerBtn}>
            🔍 Register Your Face
          </Link>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f172a" },
  card: { width: "100%", maxWidth: 380, background: "rgba(30,41,59,0.9)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: "40px 32px", textAlign: "center", backdropFilter: "blur(20px)" },
  avatar: { width: 72, height: 72, borderRadius: "50%", background: "linear-gradient(135deg,#3b82f6,#6366f1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 700, color: "#fff", margin: "0 auto 16px" },
  name: { fontSize: 22, fontWeight: 700, color: "#f1f5f9", marginBottom: 4 },
  email: { fontSize: 14, color: "#64748b", marginBottom: 12 },
  role: { fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.8, background: "rgba(99,102,241,0.2)", color: "#a5b4fc", padding: "3px 10px", borderRadius: 20 },
  info: { marginTop: 24, display: "flex", flexDirection: "column", gap: 12 },
  infoRow: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  infoLabel: { fontSize: 13, color: "#64748b" },
  infoVal: { fontSize: 13, color: "#cbd5e1" },
  badge: { padding: "2px 10px", borderRadius: 12, fontSize: 11, fontWeight: 600 },
  badgeOk: { background: "rgba(34,197,94,0.15)", color: "#86efac" },
  badgeWarn: { background: "rgba(251,191,36,0.15)", color: "#fcd34d" },
  registerBtn: { display: "block", marginTop: 24, padding: "12px 0", borderRadius: 8, background: "linear-gradient(135deg,#3b82f6,#6366f1)", color: "#fff", fontSize: 14, fontWeight: 600, textDecoration: "none" },
};
