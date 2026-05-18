/**
 * Unified face capture component used for both login and registration.
 *
 * mode="login"      — liveness challenge → single frame capture → callback
 * mode="register"   — no liveness → captures N frames automatically → callback
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useWebcam } from "../../hooks/useWebcam";
import { useLiveness } from "../../hooks/useLiveness";
import FaceOverlay from "./FaceOverlay";
import LivenessChallenge from "./LivenessChallenge";
import { captureFrameBase64, captureFrames } from "../../utils/image";

interface Props {
  mode: "login" | "register";
  frameCount?: number;   // for register mode
  onCapture: (frames: string[]) => void;
  onError?: (msg: string) => void;
}

export default function FaceCapture({ mode, frameCount = 8, onCapture, onError }: Props) {
  const { videoRef, canvasRef, ready, error } = useWebcam();
  const [status, setStatus] = useState<string>("Starting camera…");
  const [capturing, setCapturing] = useState(false);
  const [livenessReady, setLivenessReady] = useState(mode === "register");

  const onLivenessComplete = useCallback(() => {
    setLivenessReady(true);
    setStatus("Liveness confirmed — capturing…");
  }, []);

  const { state: livenessState } = useLiveness({
    videoRef,
    canvasRef,
    enabled: ready && mode === "login" && !livenessReady,
    onComplete: onLivenessComplete,
  });

  // Auto-capture after liveness passes (login) or once camera is ready (register)
  const hasCapturedRef = useRef(false);

  const doCapture = useCallback(async () => {
    if (!videoRef.current || hasCapturedRef.current) return;
    hasCapturedRef.current = true;
    setCapturing(true);

    try {
      if (mode === "login") {
        const frame = captureFrameBase64(videoRef.current);
        setStatus("Frame captured — verifying…");
        onCapture([frame]);
      } else {
        setStatus(`Capturing ${frameCount} frames…`);
        const frames = await captureFrames(videoRef.current, frameCount, 350);
        setStatus("Frames captured — processing…");
        onCapture(frames);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Capture failed";
      onError?.(msg);
      setCapturing(false);
      hasCapturedRef.current = false;
    }
  }, [mode, frameCount, onCapture, onError, videoRef]);

  useEffect(() => {
    if (!ready) return;
    if (mode === "register") {
      setStatus("Camera ready — click Capture to register face");
    } else if (!livenessReady) {
      setStatus("Complete the liveness challenge…");
    }
  }, [ready, mode, livenessReady]);

  useEffect(() => {
    if (livenessReady && mode === "login" && !capturing) {
      doCapture();
    }
  }, [livenessReady, mode, capturing, doCapture]);

  if (error) {
    return (
      <div style={styles.error}>
        <span>⚠ Camera error: {error}</span>
      </div>
    );
  }

  return (
    <div style={styles.root}>
      {/* Video + overlays */}
      <div style={styles.videoWrapper}>
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          style={{ ...styles.video, transform: "scaleX(-1)" }}
        />
        {/* MediaPipe mesh canvas */}
        <canvas
          ref={canvasRef}
          style={{ ...styles.overlay, transform: "scaleX(-1)" }}
        />
        <FaceOverlay
          detected={mode === "login" ? livenessState.blinkCount > 0 : ready}
          completed={livenessReady && (mode === "register" || !!capturing)}
        />
      </div>

      {/* Liveness challenge UI (login only) */}
      {mode === "login" && !livenessReady && (
        <LivenessChallenge state={livenessState} />
      )}

      {/* Status */}
      <p style={styles.status}>{status}</p>

      {/* Manual capture button (register mode) */}
      {mode === "register" && ready && !capturing && (
        <button style={styles.btn} onClick={doCapture}>
          📷 Capture Face ({frameCount} frames)
        </button>
      )}

      {capturing && (
        <div style={styles.capturing}>
          <span style={styles.spinner} /> Processing…
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: { display: "flex", flexDirection: "column", alignItems: "center", gap: 12 },
  videoWrapper: { position: "relative", width: 480, maxWidth: "100%", borderRadius: 12, overflow: "hidden", background: "#000" },
  video: { width: "100%", display: "block", maxHeight: 360, objectFit: "cover" },
  overlay: { position: "absolute", inset: 0, width: "100%", height: "100%" },
  status: { fontSize: 13, color: "#94a3b8", textAlign: "center" },
  error: { padding: 16, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.4)", borderRadius: 8, color: "#fca5a5" },
  btn: {
    padding: "11px 28px", borderRadius: 8, border: "none", cursor: "pointer",
    background: "linear-gradient(135deg,#3b82f6,#6366f1)", color: "#fff",
    fontSize: 15, fontWeight: 600, letterSpacing: 0.3,
  },
  capturing: { display: "flex", alignItems: "center", gap: 8, color: "#7dd3fc", fontSize: 14 },
  spinner: {
    width: 16, height: 16, border: "2px solid rgba(125,211,252,0.3)",
    borderTop: "2px solid #7dd3fc", borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
    display: "inline-block",
  },
};
