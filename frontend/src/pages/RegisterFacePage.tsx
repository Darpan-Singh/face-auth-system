import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { registerFace } from "../api/auth";
import FaceCapture from "../components/FaceCapture/FaceCapture";

export default function RegisterFacePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState<{ msg: string; ok: boolean } | null>(null);
  const [done, setDone] = useState(false);

  const handleCapture = async (frames: string[]) => {
    if (!user) return;
    setStatus({ msg: `Processing ${frames.length} face images…`, ok: true });
    try {
      await registerFace(user.sub, frames);
      setStatus({ msg: "Face registered successfully! Redirecting…", ok: true });
      setDone(true);
      setTimeout(() => {
        navigate(user.role === "admin" ? "/admin/dashboard" : "/employee/dashboard", { replace: true });
      }, 1500);
    } catch (err: unknown) {
      const msg =
        err instanceof Error && "response" in err
          ? (err as any).response?.data?.detail ?? "Registration failed"
          : "Face registration failed";
      setStatus({ msg, ok: false });
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>Register Your Face</h1>
        <p style={styles.sub}>
          We'll capture 8 frames of your face to build a secure biometric profile.
          Ensure good lighting and keep your face centred.
        </p>

        {status && (
          <div style={{ ...styles.alert, ...(status.ok ? styles.alertOk : styles.alertErr) }}>
            {status.msg}
          </div>
        )}

        {!done && (
          <FaceCapture
            mode="register"
            frameCount={8}
            onCapture={handleCapture}
            onError={(msg) => setStatus({ msg, ok: false })}
          />
        )}

        <p style={styles.tip}>
          💡 Tip: Move your head slightly during capture for better coverage
        </p>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f172a", padding: 16 },
  card: { width: "100%", maxWidth: 560, background: "rgba(30,41,59,0.9)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: "36px 32px", backdropFilter: "blur(20px)" },
  title: { fontSize: 24, fontWeight: 700, color: "#f1f5f9", marginBottom: 8 },
  sub: { fontSize: 14, color: "#64748b", marginBottom: 20, lineHeight: 1.6 },
  alert: { padding: "10px 14px", borderRadius: 8, fontSize: 13, marginBottom: 16 },
  alertOk: { background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)", color: "#86efac" },
  alertErr: { background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#fca5a5" },
  tip: { fontSize: 12, color: "#475569", marginTop: 16, textAlign: "center" },
};
