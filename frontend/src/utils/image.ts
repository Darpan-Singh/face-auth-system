/**
 * Capture a JPEG frame from a <video> element and return a base64 string.
 */
export function captureFrameBase64(
  video: HTMLVideoElement,
  quality = 0.92,
  maxDim = 640
): string {
  const { videoWidth: vw, videoHeight: vh } = video;
  const scale = Math.min(1, maxDim / Math.max(vw, vh));
  const w = Math.round(vw * scale);
  const h = Math.round(vh * scale);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(video, 0, 0, w, h);
  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  return dataUrl.split(",")[1]; // strip data URI prefix
}

/** Capture multiple frames spaced `intervalMs` apart. */
export async function captureFrames(
  video: HTMLVideoElement,
  count: number,
  intervalMs = 400
): Promise<string[]> {
  const frames: string[] = [];
  for (let i = 0; i < count; i++) {
    frames.push(captureFrameBase64(video));
    if (i < count - 1) await new Promise((r) => setTimeout(r, intervalMs));
  }
  return frames;
}
