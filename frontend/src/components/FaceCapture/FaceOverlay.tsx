import React from "react";

interface Props {
  detected: boolean;
  completed: boolean;
}

/**
 * SVG oval alignment guide drawn on top of the video feed.
 */
export default function FaceOverlay({ detected, completed }: Props) {
  const color = completed ? "#22c55e" : detected ? "#63b3ed" : "rgba(255,255,255,0.35)";

  return (
    <svg
      viewBox="0 0 640 480"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
      }}
    >
      {/* Dark vignette outside the oval */}
      <defs>
        <mask id="oval-mask">
          <rect width="640" height="480" fill="white" />
          <ellipse cx="320" cy="230" rx="155" ry="195" fill="black" />
        </mask>
      </defs>
      <rect width="640" height="480" fill="rgba(0,0,0,0.45)" mask="url(#oval-mask)" />

      {/* Guide oval */}
      <ellipse
        cx="320" cy="230" rx="155" ry="195"
        fill="none"
        stroke={color}
        strokeWidth={detected || completed ? 3 : 1.5}
        style={{ filter: detected || completed ? `drop-shadow(0 0 8px ${color})` : undefined }}
      />

      {/* Corner hint text */}
      <text x="320" y="468" textAnchor="middle" fill="rgba(255,255,255,0.45)" fontSize="13">
        {completed ? "Liveness OK — hold still" : detected ? "Face aligned" : "Centre your face in the oval"}
      </text>
    </svg>
  );
}
