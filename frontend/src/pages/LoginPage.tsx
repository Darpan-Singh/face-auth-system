import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { loginWithFace, loginWithPassword } from "../api/auth";
import FaceCapture from "../components/FaceCapture/FaceCapture";
import type { Role } from "../types";

type Tab = "face" | "password";

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [tab, setTab] = useState<Tab>("face");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<{ msg: string; ok: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [showFaceCapture, setShowFaceCapture] = useState(false);

  const redirect = (role: Role) =>
    navigate(role === "admin" ? "/admin/dashboard" : "/employee/dashboard", { replace: true });

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const resp = await loginWithPassword(email, password);
      login(resp);
      redirect(resp.role);
    } catch {
      setStatus({ msg: "Invalid credentials. Please try again.", ok: false });
    } finally {
      setLoading(false);
    }
  };

  const handleFaceCapture = async (frames: string[]) => {
    setStatus({ msg: "Verifying identity…", ok: true });
    setLoading(true);
    try {
      const resp = await loginWithFace(frames[0], true);
      login(resp);
      setStatus({ msg: `Welcome back, ${resp.name}!`, ok: true });
      setTimeout(() => redirect(resp.role), 800);
    } catch (err: unknown) {
      const msg =
        err instanceof Error && "response" in err
          ? (err as any).response?.data?.detail ?? "Face not recognised"
          : "Authentication failed";
      setStatus({ msg, ok: false });
      setShowFaceCapture(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>Sign In</h1>
        <p style={styles.sub}>Secure face & password authentication</p>

        {/* Tabs */}
        <div style={styles.tabs}>
          {(["face", "password"] as Tab[]).map((t) => (
            <button
              key={t}
              style={{ ...styles.tab, ...(tab === t ? styles.tabActive : {}) }}
              onClick={() => { setTab(t); setShowFaceCapture(false); setStatus(null); }}
            >
              {t === "face" ? "🔍 Face ID" : "🔑 Password"}
            </button>
          ))}
        </div>

        {/* Status */}
        {status && (
          <div style={{ ...styles.alert, ...(status.ok ? styles.alertOk : styles.alertErr) }}>
            {status.msg}
          </div>
        )}

        {/* Face login */}
        {tab === "face" && (
          <div style={styles.faceSection}>
            {!showFaceCapture ? (
              <button
                style={styles.primaryBtn}
                onClick={() => { setShowFaceCapture(true); setStatus(null); }}
                disabled={loading}
              >
                🔍 Start Face Login
              </button>
            ) : (
              <FaceCapture
                mode="login"
                onCapture={handleFaceCapture}
                onError={(msg) => { setStatus({ msg, ok: false }); setShowFaceCapture(false); }}
              />
            )}
            <p style={styles.hint}>Complete the liveness challenge to authenticate</p>
          </div>
        )}

        {/* Password login */}
        {tab === "password" && (
          <form style={styles.form} onSubmit={handlePasswordLogin}>
            <label style={styles.label}>Email</label>
            <input
              style={styles.input}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
              autoComplete="email"
            />
            <label style={styles.label}>Password</label>
            <input
              style={styles.input}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
            <button style={styles.primaryBtn} type="submit" disabled={loading}>
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f172a", padding: 16 },
  card: { width: "100%", maxWidth: 520, background: "rgba(30,41,59,0.9)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: "36px 32px", backdropFilter: "blur(20px)" },
  title: { fontSize: 26, fontWeight: 700, color: "#f1f5f9", marginBottom: 4 },
  sub: { fontSize: 14, color: "#64748b", marginBottom: 24 },
  tabs: { display: "flex", gap: 8, marginBottom: 20 },
  tab: { flex: 1, padding: "9px 0", borderRadius: 8, border: "1px solid rgba(255,255,255,0.1)", background: "transparent", color: "#64748b", cursor: "pointer", fontSize: 14, fontWeight: 500 },
  tabActive: { background: "rgba(99,102,241,0.2)", border: "1px solid rgba(99,102,241,0.5)", color: "#a5b4fc" },
  alert: { padding: "10px 14px", borderRadius: 8, fontSize: 13, marginBottom: 14 },
  alertOk: { background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)", color: "#86efac" },
  alertErr: { background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#fca5a5" },
  faceSection: { display: "flex", flexDirection: "column", alignItems: "center", gap: 16 },
  hint: { fontSize: 12, color: "#475569" },
  form: { display: "flex", flexDirection: "column", gap: 10 },
  label: { fontSize: 13, color: "#94a3b8", fontWeight: 500 },
  input: { padding: "10px 14px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.05)", color: "#e2e8f0", fontSize: 14, outline: "none" },
  primaryBtn: { marginTop: 4, padding: "12px 0", borderRadius: 8, border: "none", background: "linear-gradient(135deg,#3b82f6,#6366f1)", color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer", letterSpacing: 0.3 },
};
