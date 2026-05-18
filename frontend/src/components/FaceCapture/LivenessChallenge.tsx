import React from "react";
import type { LivenessState } from "../../types";

interface Props {
  state: LivenessState;
}

const MESSAGES: Record<string, string> = {
  blink: "Blink twice slowly",
  look_left: "Turn your head slightly LEFT",
  look_right: "Turn your head slightly RIGHT",
  done: "Liveness confirmed ✓",
};

const ICONS: Record<string, string> = {
  blink: "👁",
  look_left: "←",
  look_right: "→",
  done: "✅",
};

export default function LivenessChallenge({ state }: Props) {
  const steps = ["blink", "look_left", "look_right"];
  const currentIdx = steps.indexOf(state.challenge);

  return (
    <div style={styles.container}>
      <div style={styles.title}>Liveness Check</div>

      <div style={styles.steps}>
        {steps.map((step, i) => (
          <div
            key={step}
            style={{
              ...styles.step,
              ...(i < currentIdx || state.completed ? styles.stepDone : {}),
              ...(i === currentIdx && !state.completed ? styles.stepActive : {}),
            }}
          >
            <span style={styles.stepIcon}>{ICONS[step]}</span>
            <span style={styles.stepLabel}>{MESSAGES[step]}</span>
          </div>
        ))}
      </div>

      <div
        style={{
          ...styles.challengeBox,
          ...(state.completed ? styles.challengeBoxDone : {}),
        }}
      >
        <span style={styles.bigIcon}>{ICONS[state.challenge]}</span>
        <p style={styles.challengeText}>{MESSAGES[state.challenge]}</p>
        {state.challenge === "blink" && (
          <p style={styles.subText}>Blinks: {state.blinkCount} / 2</p>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    background: "rgba(15,23,42,0.95)",
    border: "1px solid rgba(99,179,237,0.3)",
    borderRadius: 12,
    padding: "16px 20px",
    marginBottom: 12,
  },
  title: { fontSize: 13, fontWeight: 600, color: "#94a3b8", marginBottom: 10, textTransform: "uppercase", letterSpacing: 1 },
  steps: { display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" },
  step: {
    display: "flex", alignItems: "center", gap: 6,
    padding: "4px 10px", borderRadius: 20,
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.1)",
    fontSize: 12, color: "#64748b",
  },
  stepDone: { background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.4)", color: "#86efac" },
  stepActive: { background: "rgba(99,179,237,0.15)", border: "1px solid rgba(99,179,237,0.5)", color: "#7dd3fc", fontWeight: 600 },
  stepIcon: { fontSize: 14 },
  stepLabel: {},
  challengeBox: {
    display: "flex", flexDirection: "column", alignItems: "center",
    padding: "12px", borderRadius: 10,
    background: "rgba(99,179,237,0.08)", border: "1px solid rgba(99,179,237,0.25)",
  },
  challengeBoxDone: { background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.3)" },
  bigIcon: { fontSize: 28, marginBottom: 6 },
  challengeText: { fontSize: 15, fontWeight: 600, color: "#e2e8f0" },
  subText: { fontSize: 12, color: "#7dd3fc", marginTop: 4 },
};
