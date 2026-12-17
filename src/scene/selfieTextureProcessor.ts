import * as THREE from "three";

export interface ProcessedSelfieResult {
  texture: THREE.CanvasTexture;
  previewDataUrl: string;
  base64ForApi: string;
  mimeType: "image/jpeg";
}

/**
 * Re-encodes a guest selfie onto an offscreen canvas (inherently stripping EXIF metadata),
 * generates a 3D hologram texture with optional radial Background Privacy Masking,
 * and produces a compact JPEG base64 payload for server-side Gemini auditing.
 */
export function buildHologramTextureFromSource(
  source: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement,
  options: {
    backgroundMask: boolean;
    maxAnisotropy: number;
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
