/**
 * MediaPipe Face Mesh liveness detection hook.
 *
 * Challenge flow:
 *   1. blink      — detect EAR < 0.22 twice
 *   2. look_left  — nose tip moves left of centre
 *   3. look_right — nose tip moves right of centre
 *   4. done       — all challenges passed; provides `captureReady=true`
 */
import { useRef, useState, useCallback, useEffect } from "react";
import type { LivenessChallenge, LivenessState } from "../types";

// MediaPipe landmark indices
const LEFT_EYE = [362, 385, 387, 263, 373, 380] as const;
const RIGHT_EYE = [33, 160, 158, 133, 153, 144] as const;
const NOSE_TIP = 4;

function dist(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function eyeAspectRatio(lm: { x: number; y: number }[]): number {
  const v1 = dist(lm[1], lm[5]);
  const v2 = dist(lm[2], lm[4]);
  const h = dist(lm[0], lm[3]);
  return (v1 + v2) / (2 * h + 1e-6);
}

interface UseLivenessOptions {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  enabled: boolean;
  onComplete: () => void;
}

export function useLiveness({
  videoRef,
  canvasRef,
  enabled,
  onComplete,
}: UseLivenessOptions) {
  const [state, setState] = useState<LivenessState>({
    challenge: "blink",
    blinkCount: 0,
    completed: false,
  });
  const stateRef = useRef(state);
  stateRef.current = state;

  const eyeClosedRef = useRef(false);
  const noseLeftRef = useRef(false);
  const noseRightRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const mpRef = useRef<any>(null);

  const processResults = useCallback(
    (results: any) => {
      if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) return;
      const lm = results.multiFaceLandmarks[0];
      const current = stateRef.current;

      // Draw mesh on canvas
      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (canvas && video) {
        const ctx = canvas.getContext("2d")!;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Draw face outline dots
        ctx.fillStyle = "rgba(99,179,237,0.7)";
        for (let i = 0; i < lm.length; i += 4) {
          ctx.beginPath();
          ctx.arc(lm[i].x * canvas.width, lm[i].y * canvas.height, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (current.completed) return;

      const leftEAR = eyeAspectRatio(LEFT_EYE.map((i) => lm[i]));
      const rightEAR = eyeAspectRatio(RIGHT_EYE.map((i) => lm[i]));
      const avgEAR = (leftEAR + rightEAR) / 2;
      const noseX = lm[NOSE_TIP].x; // 0 = left edge, 1 = right edge

      if (current.challenge === "blink") {
        const closed = avgEAR < 0.22;
        if (closed && !eyeClosedRef.current) {
          eyeClosedRef.current = true;
        } else if (!closed && eyeClosedRef.current) {
          eyeClosedRef.current = false;
          const newCount = current.blinkCount + 1;
          if (newCount >= 2) {
            setState((s) => ({ ...s, blinkCount: newCount, challenge: "look_left" }));
          } else {
            setState((s) => ({ ...s, blinkCount: newCount }));
          }
        }
      } else if (current.challenge === "look_left") {
        // Video is mirrored so nose going right on screen = looking left
        if (noseX > 0.62 && !noseLeftRef.current) {
          noseLeftRef.current = true;
          setState((s) => ({ ...s, challenge: "look_right" }));
        }
      } else if (current.challenge === "look_right") {
        if (noseX < 0.38 && !noseRightRef.current) {
          noseRightRef.current = true;
          setState((s) => ({ ...s, challenge: "done", completed: true }));
          onComplete();
        }
      }
    },
    [canvasRef, videoRef, onComplete]
  );

  useEffect(() => {
    if (!enabled) return;

    let faceMesh: any;
    let camera: any;

    const load = async () => {
      const { FaceMesh } = await import("@mediapipe/face_mesh");
      const { Camera } = await import("@mediapipe/camera_utils");

      faceMesh = new FaceMesh({
        locateFile: (file: string) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
      });
      faceMesh.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      faceMesh.onResults(processResults);
      mpRef.current = faceMesh;

      if (videoRef.current) {
        camera = new Camera(videoRef.current, {
          onFrame: async () => {
            if (videoRef.current) await faceMesh.send({ image: videoRef.current });
          },
          width: 640,
          height: 480,
        });
        await camera.start();
      }
    };

    load().catch(console.error);

    return () => {
      camera?.stop();
      faceMesh?.close();
      mpRef.current = null;
    };
  }, [enabled, processResults, videoRef]);

  const reset = useCallback(() => {
    eyeClosedRef.current = false;
    noseLeftRef.current = false;
    noseRightRef.current = false;
    setState({ challenge: "blink", blinkCount: 0, completed: false });
  }, []);

  return { state, reset };
}
