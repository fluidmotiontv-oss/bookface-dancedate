import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Camera, Check, Loader2, ShieldAlert, Upload, User, X } from "lucide-react";
import { SAMPLE_GUEST_PRESETS, type SampleGuestPreset } from "../data/shapeDateMatches";
import type { SelfieAnalysisResult } from "../types/holo";

interface CameraIngestSheetProps {
  isOpen: boolean;
  guestAlias: string;
  onChangeGuestAlias: (alias: string) => void;
  consentVerified: boolean;
  onToggleConsent: (val: boolean) => void;
  isAnalyzing: boolean;
  analysisError: string | null;
  lastPreviewUrl: string | null;
  analysisResult: SelfieAnalysisResult | null;
  onClose: () => void;
  onIngestElement: (source: HTMLImageElement | HTMLVideoElement, aliasOverride?: string) => Promise<void>;
  onIngestSample: (preset: SampleGuestPreset) => Promise<void>;
  onOpenSafetyAudit: () => void;
}

type IngestMode = "webcam" | "upload" | "samples";

export function CameraIngestSheet({
  isOpen,
  guestAlias,
  onChangeGuestAlias,
  consentVerified,
  onToggleConsent,
  isAnalyzing,
  analysisError,
  lastPreviewUrl,
  analysisResult,
  onClose,
  onIngestElement,
  onIngestSample,
  onOpenSafetyAudit,
}: CameraIngestSheetProps) {
  const [mode, setMode] = useState<IngestMode>("samples");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  useEffect(() => {
    if (!isOpen || mode !== "webcam") {
      stopCamera();
      return;
    }

    let cancelled = false;
    setCameraError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError("Camera access is not supported in this browser. Upload a photo or pick a sample guest below.");
      return;
    }

    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 720 } },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
          setCameraReady(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCameraError(
            "Camera permission was blocked or no camera was detected. You can upload a guest selfie or test with a Studio Sample Guest."
          );
        }
      });

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const handleCaptureWebcam = async () => {
    if (!videoRef.current || !cameraReady) return;
    await onIngestElement(videoRef.current);
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.onload = async () => {
        await onIngestElement(img);
        URL.revokeObjectURL(objectUrl);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
      };
      img.src = objectUrl;
    } catch {
      URL.revokeObjectURL(objectUrl);
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="D9FMTV Hologram Camera"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0B101D] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              D9FMTV Hologram Camera
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Ingest a guest selfie · Transform into a 3D holohead · Audit security & safety risks
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close D9FMTV Camera"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/10 text-slate-400 transition-colors hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Source Selector Tabs */}
          <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
            <button
              type="button"
              onClick={() => setMode("webcam")}
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === "webcam" ? "bg-cyan-500 text-slate-950" : "text-slate-300 hover:text-white"
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Live Camera</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("upload")}
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === "upload" ? "bg-cyan-500 text-slate-950" : "text-slate-300 hover:text-white"
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Photo</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("samples")}
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === "samples" ? "bg-cyan-500 text-slate-950" : "text-slate-300 hover:text-white"
              }`}
            >
              <User className="h-3.5 w-3.5" />
              <span>Sample Guests</span>
            </button>
          </div>

          {/* Guest Alias + Consent Gate */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-300">Guest Display Alias</span>
              <input
                type="text"
                value={guestAlias}
                maxLength={28}
                onChange={(e) => onChangeGuestAlias(e.target.value)}
                placeholder="Enter first name or handle"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </label>

            <label className="flex items-start gap-2.5 pt-5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={consentVerified}
                onChange={(e) => onToggleConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#07090F] accent-cyan-500"
              />
              <span>
                Guest confirmed consent for ephemeral RAM-only hologram projection (zero server storage).
              </span>
            </label>
          </div>

          {/* Mode Views */}
          {mode === "webcam" && (
            <div className="space-y-3">
              <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-white/10 bg-[#07090F]">
                {cameraError ? (
                  <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                    <AlertTriangle className="h-7 w-7 text-amber-400" />
                    <p className="mt-3 max-w-md text-sm text-slate-300">{cameraError}</p>
                    <button
                      type="button"
                      onClick={() => setMode("samples")}
                      className="mt-4 rounded-md bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                    >
                      Try Sample Guests Instead
                    </button>
                  </div>
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="h-full w-full -scale-x-100 object-cover"
                    />
                    {/* Oval framing reticle */}
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="h-44 w-36 rounded-full border border-dashed border-cyan-400/70" />
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                disabled={!cameraReady || !consentVerified || isAnalyzing}
                onClick={handleCaptureWebcam}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Transforming & Auditing Selfie…</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4" />
                    <span>Capture & Project 3D Avatar</span>
                  </>
                )}
              </button>
            </div>
          )}

          {mode === "upload" && (
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleFileSelected(e.target.files?.[0])}
              />
              <button
                type="button"
                disabled={!consentVerified || isAnalyzing}
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-white/20 bg-[#07090F] px-6 py-10 text-center transition-colors hover:border-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isAnalyzing ? (
                  <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
                ) : (
                  <Upload className="h-8 w-8 text-cyan-400" />
                )}
                <span className="mt-3 text-sm font-medium text-white">
                  {isAnalyzing ? "Analyzing & projecting hologram…" : "Select a guest selfie (JPEG, PNG, WebP)"}
                </span>
                <span className="mt-1 text-xs text-slate-400">
                  EXIF metadata is stripped automatically before projecting onto the 3D geometric holohead.
                </span>
              </button>
            </div>
          )}

          {mode === "samples" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {SAMPLE_GUEST_PRESETS.map((preset) => (
                <div
                  key={preset.id}
                  className="flex flex-col overflow-hidden rounded-lg border border-white/10 bg-[#07090F]"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-slate-900">
                    {failedImages[preset.id] ? (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-cyan-950 p-4 text-center">
                        <User className="h-10 w-10 text-cyan-400" />
                        <span className="mt-2 text-sm font-medium text-slate-200">{preset.label}</span>
                      </div>
                    ) : (
                      <img
                        src={preset.imageUrl}
                        alt={`${preset.label} sample selfie portrait`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [preset.id]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h3 className="font-display text-base font-semibold text-white">
                        {preset.label}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">{preset.hint}</p>
                    </div>
                    <button
                      type="button"
                      disabled={!consentVerified || isAnalyzing}
                      onClick={() => onIngestSample(preset)}
                      className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-md bg-cyan-500 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {isAnalyzing ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Analyzing…</span>
                        </>
                      ) : (
                        <span>Ingest & Transform</span>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error Notice */}
          {analysisError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200">
              <div className="flex items-center gap-2 font-semibold text-rose-100">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>AI Analysis Notice</span>
              </div>
              <p className="mt-1 text-rose-200/90">{analysisError}</p>
              <p className="mt-1 text-slate-300">
                Your 3D holographic projection is still live on the stage using local processing.
              </p>
            </div>
          )}

          {/* Live Transformation Summary once a selfie is ingested */}
          {lastPreviewUrl && analysisResult && (
            <div className="border-t border-white/10 pt-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={lastPreviewUrl}
                    alt="Ingested guest selfie thumbnail"
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 rounded-lg border border-cyan-400/40 object-cover"
                  />
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Check className="h-4 w-4 text-emerald-400" />
                      <span>Projected as {analysisResult.avatarBlueprint.personaTitle}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {analysisResult.safetyAudit.concerns.length} safety observations ·{" "}
                      {analysisResult.safetyAudit.overallRisk.toUpperCase()} risk rating
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenSafetyAudit}
                    className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-200 hover:bg-amber-500/20 whitespace-nowrap"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>Review Safety Concerns</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-md bg-white px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200 whitespace-nowrap"
                  >
                    View 3D Stage
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
