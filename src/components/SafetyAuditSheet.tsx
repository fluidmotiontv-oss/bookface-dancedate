import { AlertOctagon, AlertTriangle, CheckCircle2, Info, Shield, Trash2, X } from "lucide-react";
import type {
  PrivacyShieldState,
  SafetyCategory,
  SafetyControlKey,
  SafetySeverity,
  SelfieAnalysisResult,
} from "../types/holo";

interface SafetyAuditSheetProps {
  isOpen: boolean;
  analysisResult: SelfieAnalysisResult | null;
  privacyShield: PrivacyShieldState;
  hasGuestSelfie: boolean;
  onClose: () => void;
  onApplyMitigation: (control: SafetyControlKey) => void;
  onPurgeSelfie: () => void;
  onOpenCamera: () => void;
}

const CATEGORY_LABELS: Record<SafetyCategory, string> = {
  pii_leak: "Exposed Identity / Badge",
  bystander_consent: "Bystander Consent",
  location_clue: "Location / Venue Clue",
  biometric_likeness: "Biometric & Deepfake Risk",
  device_screen: "Visible Screen / Data",
  content_safety: "Content Safety",
};

const CONTROL_BUTTON_LABELS: Record<SafetyControlKey, string> = {
  background_mask: "Enable Background Crop",
  face_abstract: "Boost Face Abstraction (60%)",
  ephemeral_only: "Confirm Ephemeral RAM Mode",
  consent_gate: "Mark Consent Verified",
};

function SeverityIndicator({ severity }: { severity: SafetySeverity }) {
  if (severity === "high") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400">
        <AlertOctagon className="h-3.5 w-3.5" />
        <span>High Risk</span>
      </span>
    );
  }
  if (severity === "medium") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
        <AlertTriangle className="h-3.5 w-3.5" />
        <span>Medium Risk</span>
      </span>
    );
  }
  if (severity === "low") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
        <Info className="h-3.5 w-3.5" />
        <span>Low Risk</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
      <CheckCircle2 className="h-3.5 w-3.5" />
      <span>Verified Safe</span>
    </span>
  );
}

export function SafetyAuditSheet({
  isOpen,
  analysisResult,
  privacyShield,
  hasGuestSelfie,
  onClose,
  onApplyMitigation,
  onPurgeSelfie,
  onOpenCamera,
}: SafetyAuditSheetProps) {
  if (!isOpen) return null;

  const audit = analysisResult?.safetyAudit ?? null;

  const isControlSatisfied = (control: SafetyControlKey): boolean => {
    if (control === "background_mask") return privacyShield.backgroundMask;
    if (control === "face_abstract") return privacyShield.faceAbstraction >= 0.55;
    if (control === "ephemeral_only") return privacyShield.ephemeralOnly;
    return privacyShield.consentVerified;
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="D9FMTV Security and Safety Audit"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0B101D] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Security & Safety Concerns
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Visual privacy scan · Biometric & likeness protection · Ephemeral session audit
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Safety Audit"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/10 text-slate-400 transition-colors hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {!audit ? (
            <div className="py-10 text-center">
              <Shield className="mx-auto h-10 w-10 text-cyan-400" />
              <h3 className="mt-4 font-display text-lg font-semibold text-white">
                No Guest Selfie Audited Yet
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
                Capture or select a guest selfie through the D9FMTV Camera to scan for exposed badges,
                visible screens, venue clues, unconsented bystanders, and biometric avatar risks.
              </p>
              <button
                type="button"
                onClick={onOpenCamera}
                className="mt-5 rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
              >
                Open D9FMTV Camera
              </button>
            </div>
          ) : (
            <>
              {/* Overall Risk Summary */}
              <div className="space-y-3 border-b border-white/10 pb-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-sm">
                    <SeverityIndicator severity={audit.overallRisk} />
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-xs text-slate-400">
                      {audit.concerns.length} checks completed
                    </span>
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span className="text-xs text-emerald-400">Zero Server Storage</span>
                  </div>

                  {hasGuestSelfie && (
                    <button
                      type="button"
                      onClick={onPurgeSelfie}
                      className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Purge Guest Selfie</span>
                    </button>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-slate-200">{audit.summary}</p>
                <p className="text-xs leading-relaxed text-slate-400">
                  Biometric Notice: {audit.biometricNotice}
                </p>
              </div>

              {/* Individual Findings List */}
              <div className="divide-y divide-white/10">
                {audit.concerns.map((concern) => {
                  const mitigated = isControlSatisfied(concern.recommendedControl);
                  return (
                    <div key={concern.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <SeverityIndicator severity={concern.severity} />
                          <span aria-hidden="true">·</span>
                          <span>{CATEGORY_LABELS[concern.category] ?? concern.category}</span>
                        </div>

                        {concern.severity !== "safe" && (
                          <button
                            type="button"
                            onClick={() => onApplyMitigation(concern.recommendedControl)}
                            disabled={mitigated}
                            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                              mitigated
                                ? "bg-emerald-500/15 text-emerald-300 cursor-default"
                                : "border border-cyan-400/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20"
                            }`}
                          >
                            {mitigated
                              ? "Protection Active"
                              : CONTROL_BUTTON_LABELS[concern.recommendedControl]}
                          </button>
                        )}
                      </div>

                      <h3 className="mt-2 text-sm font-semibold text-white">{concern.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-300">{concern.detail}</p>
                      <p className="mt-1.5 text-xs text-slate-400">
                        Recommended Action: {concern.mitigation}
                      </p>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* Built-in Architectural Safeguards */}
          <div className="border-t border-white/10 pt-5">
            <h3 className="text-xs font-semibold text-slate-300">
              Active D9FMTV Architectural Safeguards
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 text-xs text-slate-400 sm:grid-cols-2">
              <div>
                <span className="font-medium text-slate-200">EXIF & GPS Stripping</span>
                <p className="mt-0.5">
                  All camera captures and uploaded photos are re-encoded in-browser before projection, stripping device EXIF and GPS tags.
                </p>
              </div>
              <div>
                <span className="font-medium text-slate-200">Stateless AI Inspection</span>
                <p className="mt-0.5">
                  Server-side Gemini analysis enforces zero server-side prompt retention (`store: false`) and never writes selfies to disk.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
