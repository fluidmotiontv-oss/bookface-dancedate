import { Heart, Music, Sparkles, Users, X } from "lucide-react";
import type { AvatarBlueprint, ShapeDateMatch } from "../types/holo";

interface ShapeDateSheetProps {
  isOpen: boolean;
  guestAlias: string;
  blueprint: AvatarBlueprint | null;
  matches: ShapeDateMatch[];
  likedIds: string[];
  activeDuetPartnerId: string | null;
  onClose: () => void;
  onToggleLike: (matchId: string) => void;
  onToggleDuet: (match: ShapeDateMatch) => void;
  onSyncTempo: (bpm: number) => void;
}

const SHAPE_NAMES: Record<string, string> = {
  icosa: "Icosa Prism",
  octa: "Octa Crown",
  voxel: "Cubist Voxel",
  torus: "Helix Torus",
  mandelbulb: "Mandelbulb",
};

export function ShapeDateSheet({
  isOpen,
  guestAlias,
  blueprint,
  matches,
  likedIds,
  activeDuetPartnerId,
  onClose,
  onToggleLike,
  onToggleDuet,
  onSyncTempo,
}: ShapeDateSheetProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="BookFace ShapeDate Matches"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0B101D] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              BookFace ShapeDate
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Dancing Geometric Holohead profiles · Preview live 3D duet rhythms on stage
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ShapeDate Matches"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/10 text-slate-400 transition-colors hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Your Active Holohead Profile */}
          <div className="border-b border-white/10 pb-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-white">
                {blueprint ? blueprint.personaTitle : "Guest Holohead"}
              </h3>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>{guestAlias || "Guest"}</span>
                <span aria-hidden="true">·</span>
                <span>{SHAPE_NAMES[blueprint?.geometryType ?? "icosa"]}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{blueprint?.bpm ?? 116} BPM</span>
              </div>
            </div>

            <p className="mt-2 text-sm text-slate-300">
              {blueprint
                ? blueprint.shapeDateBio
                : "Ingest a guest selfie with the D9FMTV Camera to generate your custom BookFace ShapeDate holohead bio and rhythm profile."}
            </p>

            {blueprint && blueprint.visualAdaptationNotes.length > 0 && (
              <div className="mt-3 space-y-1 text-xs text-slate-400">
                {blueprint.visualAdaptationNotes.map((note, idx) => (
                  <p key={idx}>• {note}</p>
                ))}
              </div>
            )}
          </div>

          {/* Curated Matches List */}
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-300">
                Nearby Geometric Holoheads
              </h3>
              <span className="font-mono-tabular text-xs text-slate-400">
                {likedIds.length} liked
              </span>
            </div>

            <div className="mt-3 divide-y divide-white/10">
              {matches.map((match) => {
                const isLiked = likedIds.includes(match.id);
                const isDuetting = activeDuetPartnerId === match.id;
                return (
                  <div key={match.id} className="py-4 first:pt-2 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="inline-block h-3 w-3 shrink-0 rounded-sm"
                            style={{ backgroundColor: match.primaryColor }}
                            aria-hidden="true"
                          />
                          <span className="font-display text-base font-semibold text-white">
                            {match.name}
                          </span>
                          <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                          <span className="text-xs font-medium text-cyan-300">
                            {match.archetype}
                          </span>
                          <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                          <span className="font-mono-tabular text-xs text-slate-300">
                            {match.compatibility}% match
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                          {match.cityTag} · {SHAPE_NAMES[match.geometryType]} ·{" "}
                          <span className="font-mono-tabular">{match.bpm} BPM</span>
                        </p>
                        <p className="mt-2 text-sm text-slate-300">{match.bio}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSyncTempo(match.bpm)}
                          title={`Sync dance tempo to ${match.bpm} BPM`}
                          className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-white whitespace-nowrap"
                        >
                          <Music className="h-3.5 w-3.5" />
                          <span>{match.bpm}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleDuet(match)}
                          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            isDuetting
                              ? "bg-amber-400 text-slate-950 hover:bg-amber-300"
                              : "bg-cyan-500 text-slate-950 hover:bg-cyan-400"
                          }`}
                        >
                          {isDuetting ? (
                            <>
                              <Sparkles className="h-3.5 w-3.5" />
                              <span>Remove Duet</span>
                            </>
                          ) : (
                            <>
                              <Users className="h-3.5 w-3.5" />
                              <span>Duet on Stage</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleLike(match.id)}
                          aria-label={isLiked ? `Unlike ${match.name}` : `Like ${match.name}`}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
                            isLiked
                              ? "border-rose-400/60 bg-rose-500/20 text-rose-300"
                              : "border-white/10 bg-white/5 text-slate-400 hover:text-rose-300"
                          }`}
                        >
                          <Heart className={`h-3.5 w-3.5 ${isLiked ? "fill-current" : ""}`} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
