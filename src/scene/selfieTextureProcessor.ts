import * as THREE from "three";
import type { FaceSoundProfile } from "../types/holo";

export interface ProcessedSelfieResult {
  texture: THREE.CanvasTexture;
  previewDataUrl: string;
  base64ForApi: string;
  mimeType: "image/jpeg";
  faceSoundProfile: FaceSoundProfile;
}

export const DEFAULT_FACE_SOUND_PROFILE: FaceSoundProfile = {
  keyLabel: "C Neon Pentatonic",
  warmth: 58,
  brightness: 64,
  symmetry: 88,
  melodyHz: [261.63, 329.63, 392.0, 440.0, 523.25, 392.0, 329.63, 293.66],
  recommendedBpm: 116,
  timbreLabel: "Prism Synth Harp",
  sourceLabel: "Default Prism",
};

export const SANTA_FACE_SOUND_PROFILE: FaceSoundProfile = {
  keyLabel: "G Festive Sleigh Bells",
  warmth: 92,
  brightness: 86,
  symmetry: 94,
  melodyHz: [392.0, 392.0, 392.0, 493.88, 587.33, 440.0, 493.88, 523.25],
  recommendedBpm: 124,
  timbreLabel: "Holiday Brass & Chimes",
  sourceLabel: "Santa's Musical Face",
};

const SONIFICATION_SCALES = [
  { name: "C Major Prism", notes: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25] },
  { name: "A Minor Synth", notes: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 659.25] },
  { name: "F Lydian Glow", notes: [261.63, 293.66, 329.63, 369.99, 440.0, 493.88, 523.25, 587.33] },
  { name: "G Festive Bells", notes: [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99] },
];

/**
 * Deterministic Face-to-Sound sonification: samples facial luminance, warmth,
 * left-right symmetry, and 8 vertical/horizontal contour zones to compose a unique
 * playable 8-step holographic melody from any selfie or portrait.
 */
export function extractFaceSoundProfile(
  canvas: HTMLCanvasElement,
  sourceLabel: string
): FaceSoundProfile {
  const sampleSize = 32;
  const probe = document.createElement("canvas");
  probe.width = sampleSize;
  probe.height = sampleSize;
  const pCtx = probe.getContext("2d")!;
  pCtx.drawImage(canvas, 0, 0, sampleSize, sampleSize);

  const imgData = pCtx.getImageData(0, 0, sampleSize, sampleSize).data;

  let totalLum = 0;
  let totalWarmth = 0;
  let symDiffSum = 0;
  let count = 0;

  // Focus on central face oval
  for (let y = 6; y < 26; y++) {
    for (let x = 6; x < 26; x++) {
      const idx = (y * sampleSize + x) * 4;
      const r = imgData[idx] / 255;
      const g = imgData[idx + 1] / 255;
      const b = imgData[idx + 2] / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      totalLum += lum;
      totalWarmth += r - b * 0.85 + 0.5;
      count++;

      if (x < 16) {
        const mx = sampleSize - 1 - x;
        const mIdx = (y * sampleSize + mx) * 4;
        const mLum =
          (0.299 * imgData[mIdx] + 0.587 * imgData[mIdx + 1] + 0.114 * imgData[mIdx + 2]) / 255;
        symDiffSum += Math.abs(lum - mLum);
      }
    }
  }

  const avgLum = count > 0 ? totalLum / count : 0.5;
  const avgWarmth = count > 0 ? Math.max(0, Math.min(1, totalWarmth / count)) : 0.55;
  const symmetry = Math.round(Math.max(48, Math.min(99, (1 - symDiffSum / Math.max(1, count * 0.5)) * 100)));
  const brightness = Math.round(Math.max(18, Math.min(98, avgLum * 125)));
  const warmth = Math.round(Math.max(15, Math.min(98, avgWarmth * 100)));

  // Pick scale based on warmth & brightness
  const scaleIdx =
    warmth > 72 && brightness > 62
      ? 3
      : brightness > 60
      ? 0
      : warmth > 54
      ? 2
      : 1;
  const chosenScale = SONIFICATION_SCALES[scaleIdx];

  // Sample 8 distinct facial landmarks (brows, eyes, cheeks, nose, mouth corners) -> 8-step melody
  const landmarks: Array<[number, number]> = [
    [11, 11],
    [20, 11],
    [10, 15],
    [16, 15],
    [22, 15],
    [12, 20],
    [16, 22],
    [20, 20],
  ];

  const melodyHz = landmarks.map(([lx, ly], i) => {
    const idx = (ly * sampleSize + lx) * 4;
    const r = imgData[idx];
    const g = imgData[idx + 1];
    const b = imgData[idx + 2];
    const hash = Math.floor(((r * 0.4 + g * 0.35 + b * 0.25) / 255) * chosenScale.notes.length + i * 0.35);
    return chosenScale.notes[hash % chosenScale.notes.length];
  });

  const recommendedBpm = Math.round(98 + (brightness / 100) * 26 + (warmth / 100) * 10);
  const timbreLabel =
    warmth > 68
      ? "Warm Brass & Chimes"
      : brightness > 64
      ? "Crystal Holo Synth"
      : "Deep Velvet Pluck";

  return {
    keyLabel: chosenScale.name,
    warmth,
    brightness,
    symmetry,
    melodyHz,
    recommendedBpm: Math.max(94, Math.min(134, recommendedBpm)),
    timbreLabel,
    sourceLabel,
  };
}

/**
 * Generates a luminous, faceted geometric Santa Musical Face portrait texture
 * with twinkling eyes, rosy polygonal cheeks, and a sculpted holographic beard.
 */
export function createSantaPortraitTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const cx = size / 2;
  const cy = size / 2;

  // Deep festive midnight backdrop
  ctx.fillStyle = "#16070B";
  ctx.fillRect(0, 0, size, size);

  const aura = ctx.createRadialGradient(cx, cy, 24, cx, cy, 230);
  aura.addColorStop(0, "rgba(251, 191, 36, 0.48)");
  aura.addColorStop(0.55, "rgba(225, 29, 72, 0.28)");
  aura.addColorStop(1, "rgba(22, 7, 11, 0)");
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, size, size);

  // Geometric crimson hat brim band across upper forehead
  ctx.fillStyle = "#E11D48";
  ctx.beginPath();
  ctx.moveTo(cx - 145, cy - 115);
  ctx.lineTo(cx, cy - 220);
  ctx.lineTo(cx + 145, cy - 115);
  ctx.closePath();
  ctx.fill();

  // White faceted fur trim along hat brow
  ctx.fillStyle = "#F8FAFC";
  ctx.beginPath();
  ctx.moveTo(cx - 155, cy - 108);
  ctx.lineTo(cx - 80, cy - 132);
  ctx.lineTo(cx, cy - 118);
  ctx.lineTo(cx + 80, cy - 132);
  ctx.lineTo(cx + 155, cy - 108);
  ctx.lineTo(cx + 135, cy - 78);
  ctx.lineTo(cx, cy - 92);
  ctx.lineTo(cx - 135, cy - 78);
  ctx.closePath();
  ctx.fill();

  // Warm geometric face octagon
  ctx.fillStyle = "#FCD5B5";
  ctx.beginPath();
  ctx.moveTo(cx - 112, cy - 82);
  ctx.lineTo(cx + 112, cy - 82);
  ctx.lineTo(cx + 126, cy + 16);
  ctx.lineTo(cx + 92, cy + 92);
  ctx.lineTo(cx - 92, cy + 92);
  ctx.lineTo(cx - 126, cy + 16);
  ctx.closePath();
  ctx.fill();

  // Rosy geometric cheeks
  ctx.fillStyle = "rgba(244, 63, 94, 0.58)";
  ctx.beginPath();
  ctx.arc(cx - 72, cy + 16, 26, 0, Math.PI * 2);
  ctx.arc(cx + 72, cy + 16, 26, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy geometric eyebrows
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(cx - 92, cy - 42);
  ctx.lineTo(cx - 24, cy - 52);
  ctx.lineTo(cx - 28, cy - 34);
  ctx.lineTo(cx - 88, cy - 28);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + 92, cy - 42);
  ctx.lineTo(cx + 24, cy - 52);
  ctx.lineTo(cx + 28, cy - 34);
  ctx.lineTo(cx + 88, cy - 28);
  ctx.closePath();
  ctx.fill();

  // Twinkling geometric eyes with gold rims
  [-54, 54].forEach((offsetX) => {
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx + offsetX, cy - 12, 24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#0F172A";
    ctx.beginPath();
    ctx.arc(cx + offsetX, cy - 12, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#E0F2FE";
    ctx.beginPath();
    ctx.arc(cx + offsetX + 4, cy - 16, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Sculpted jolly button nose
  ctx.fillStyle = "#FB7185";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 18, 20, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted crystalline multi-faceted Santa beard
  ctx.fillStyle = "#F8FAFC";
  ctx.beginPath();
  ctx.moveTo(cx - 126, cy + 28);
  ctx.lineTo(cx - 96, cy + 124);
  ctx.lineTo(cx - 42, cy + 178);
  ctx.lineTo(cx, cy + 206);
  ctx.lineTo(cx + 42, cy + 178);
  ctx.lineTo(cx + 96, cy + 124);
  ctx.lineTo(cx + 126, cy + 28);
  ctx.lineTo(cx + 68, cy + 56);
  ctx.lineTo(cx, cy + 44);
  ctx.lineTo(cx - 68, cy + 56);
  ctx.closePath();
  ctx.fill();

  // Beard geometric facet lines
  ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 44);
  ctx.lineTo(cx, cy + 204);
  ctx.moveTo(cx - 68, cy + 56);
  ctx.lineTo(cx - 42, cy + 176);
  ctx.moveTo(cx + 68, cy + 56);
  ctx.lineTo(cx + 42, cy + 176);
  ctx.stroke();

  // Sweeping geometric mustache
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(cx, cy + 36);
  ctx.quadraticCurveTo(cx - 52, cy + 18, cx - 102, cy + 54);
  ctx.quadraticCurveTo(cx - 48, cy + 70, cx, cy + 50);
  ctx.quadraticCurveTo(cx + 48, cy + 70, cx + 102, cy + 54);
  ctx.quadraticCurveTo(cx + 52, cy + 18, cx, cy + 36);
  ctx.fill();

  // Jolly open musical smile
  ctx.fillStyle = "#9F1239";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 78, 34, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle golden holiday wireframe lattice overlay
  ctx.strokeStyle = "rgba(251, 191, 36, 0.22)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 230, cy + Math.sin(a) * 230);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Re-encodes a guest selfie onto an offscreen canvas (inherently stripping EXIF metadata),
 * generates a 3D hologram texture with optional radial Background Privacy Masking,
 * computes a deterministic Face Sound Signature, and produces a compact JPEG base64 payload.
 */
export function buildHologramTextureFromSource(
  source: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement,
  options: {
    backgroundMask: boolean;
    maxAnisotropy: number;
    sourceLabel?: string;
  }
): ProcessedSelfieResult {
  const srcWidth =
    source instanceof HTMLVideoElement
      ? source.videoWidth
      : source instanceof HTMLImageElement
      ? source.naturalWidth
      : source.width;
  const srcHeight =
    source instanceof HTMLVideoElement
      ? source.videoHeight
      : source instanceof HTMLImageElement
      ? source.naturalHeight
      : source.height;

  const side = Math.min(srcWidth, srcHeight);
  const sx = (srcWidth - side) / 2;
  const sy = (srcHeight - side) / 2;

  // 1. Clean raw square copy for Gemini security & safety inspection (unmasked so AI catches real background leaks!)
  const apiSize = 640;
  const apiCanvas = document.createElement("canvas");
  apiCanvas.width = apiSize;
  apiCanvas.height = apiSize;
  const apiCtx = apiCanvas.getContext("2d")!;
  apiCtx.drawImage(source, sx, sy, side, side, 0, 0, apiSize, apiSize);
  const rawDataUrl = apiCanvas.toDataURL("image/jpeg", 0.86);
  const base64ForApi = rawDataUrl.split(",")[1] ?? "";

  // Extract Face Sound Signature directly from the clean portrait
  const faceSoundProfile = extractFaceSoundProfile(apiCanvas, options.sourceLabel ?? "Guest Selfie");

  // 2. Hologram texture canvas (applies Background Privacy Mask if enabled)
  const texSize = 512;
  const texCanvas = document.createElement("canvas");
  texCanvas.width = texSize;
  texCanvas.height = texSize;
  const ctx = texCanvas.getContext("2d")!;

  ctx.fillStyle = "#050911";
  ctx.fillRect(0, 0, texSize, texSize);

  if (options.backgroundMask) {
    // Tight subject-centered oval crop that blacks out room background, screens, signage & bystanders
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(texSize * 0.5, texSize * 0.48, texSize * 0.34, texSize * 0.41, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(source, sx, sy, side, side, 0, 0, texSize, texSize);
    ctx.restore();

    // Soft radial feather so masked edge dissolves cleanly into holographic light
    const grad = ctx.createRadialGradient(
      texSize * 0.5,
      texSize * 0.48,
      texSize * 0.22,
      texSize * 0.5,
      texSize * 0.48,
      texSize * 0.43
    );
    grad.addColorStop(0, "rgba(5, 9, 17, 0)");
    grad.addColorStop(0.72, "rgba(5, 9, 17, 0.35)");
    grad.addColorStop(1, "rgba(5, 9, 17, 0.98)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, texSize, texSize);
  } else {
    ctx.drawImage(source, sx, sy, side, side, 0, 0, texSize, texSize);
  }

  const texture = new THREE.CanvasTexture(texCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = options.maxAnisotropy;
  texture.needsUpdate = true;

  return {
    texture,
    previewDataUrl: rawDataUrl,
    base64ForApi,
    mimeType: "image/jpeg",
    faceSoundProfile,
  };
}

export function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load guest portrait image."));
    img.src = url;
  });
}
