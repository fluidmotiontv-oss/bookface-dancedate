import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Cpu,
  Laugh,
  Music,
  Palette,
  Pause,
  Play,
  Shield,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import type {
  CameraPreset,
  DanceStyle,
  HoloGeometryType,
  HoloSceneState,
  MusicGenre,
  MusicScale,
  StageDisplayMode,
} from "../types/holo";

interface BottomControlDockProps {
  sceneState: HoloSceneState;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onChangeGuestName: (name: string) => void;
  onChangePersonaTitle: (title: string) => void;
  onChangeGeometry: (geo: HoloGeometryType) => void;
  onChangeHeadScale: (scale: number) => void;
  onToggleCrown: () => void;
  onToggleFins: () => void;
  onToggleRosNodeMode: () => void;
  onChangeDanceStyle: (style: DanceStyle) => void;
  onToggleDance: () => void;
  onToggleAudio: () => void;
  onChangeBpm: (bpm: number) => void;
  onChangeMusicGenre: (genre: MusicGenre) => void;
  onChangeMusicScale: (scale: MusicScale) => void;
  onChangeMusicVolume: (vol: number) => void;
  onTriggerQuickLaugh: () => void;
  onChangeExplode: (val: number) => void;
  onChangeIntensity: (val: number) => void;
  onChangeCameraPreset: (preset: CameraPreset) => void;
  onChangePrimaryColor: (hex: string) => void;
  onChangeAccentColor: (hex: string) => void;
  onChangeRimColor: (hex: string) => void;
  onChangeStageDisplayMode: (mode: StageDisplayMode) => void;
  onToggleBackgroundMask: () => void;
  onChangeFaceAbstraction: (val: number) => void;
  onPurgeSelfie: () => void;
}

type DockTab = "bookface" | "music" | "colours" | "privacy";

const GEOMETRIES: Array<{ id: HoloGeometryType; label: string }> = [
  { id: "icosa", label: "Icosa" },
  { id: "octa", label: "Octa" },
  { id: "voxel", label: "Voxel" },
  { id: "torus", label: "Torus" },
];

const DANCES: Array<{ id: DanceStyle; label: string }> = [
  { id: "pulse", label: "Pulse" },
  { id: "orbit", label: "Orbit" },
  { id: "vogue", label: "Vogue" },
  { id: "float", label: "Float" },
];

const GENRES: Array<{ id: MusicGenre; label: string }> = [
  { id: "cyberfunk", label: "Cyber Funk" },
  { id: "house", label: "House" },
  { id: "lounge", label: "Lounge" },
  { id: "ros2d2x", label: "ROS2D2X" },
];

const SCALES: Array<{ id: MusicScale; label: string }> = [
  { id: "bright", label: "Bright" },
  { id: "neon", label: "Neon" },
  { id: "chill", label: "Chill" },
];

const CAMERA_VIEWS: Array<{ id: CameraPreset; label: string }> = [
  { id: "stage", label: "Stage" },
  { id: "closeup", label: "Close-Up" },
  { id: "overhead", label: "Overhead" },
  { id: "interface", label: "Mid-Air UI" },
];

const PALETTES: Array<{ name: string; primary: string; accent: string; rim: string }> = [
  { name: "Cyan", primary: "#06B6D4", accent: "#F59E0B", rim: "#38BDF8" },
  { name: "Cobalt", primary: "#38BDF8", accent: "#A78BFA", rim: "#818CF8" },
  { name: "Amber", primary: "#F59E0B", accent: "#38BDF8", rim: "#FBBF24" },
  { name: "Emerald", primary: "#10B981", accent: "#F59E0B", rim: "#2DD4BF" },
  { name: "Rose", primary: "#FB7185", accent: "#38BDF8", rim: "#F43F5E" },
];

export function BottomControlDock({
  sceneState,
  collapsed,
  onToggleCollapse,
  onChangeGuestName,
  onChangePersonaTitle,
  onChangeGeometry,
  onChangeHeadScale,
  onToggleCrown,
  onToggleFins,
  onToggleRosNodeMode,
  onChangeDanceStyle,
  onToggleDance,
  onToggleAudio,
  onChangeBpm,
  onChangeMusicGenre,
  onChangeMusicScale,
  onChangeMusicVolume,
  onTriggerQuickLaugh,
  onChangeExplode,
  onChangeIntensity,
  onChangeCameraPreset,
  onChangePrimaryColor,
  onChangeAccentColor,
  onChangeRimColor,
  onChangeStageDisplayMode,
  onToggleBackgroundMask,
  onChangeFaceAbstraction,
  onPurgeSelfie,
}: BottomControlDockProps) {
  const [activeTab, setActiveTab] = useState<DockTab>("bookface");

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex flex-col items-center px-3">
      {/* Collapse / Expand toggle handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        className="pointer-events-auto mb-2 inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#0B101D]/95 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 whitespace-nowrap shrink-0"
      >
        {collapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        <span>{collapsed ? "Show Controls (H)" : "Hide Controls (H)"}</span>
      </button>

      {/* Main Dock Container — solid rgba, zero backdrop-blur over WebGL */}
      <div
        className={`pointer-events-auto w-full max-w-[960px] rounded-xl border border-white/10 bg-[#0B101D]/95 shadow-2xl transition-all duration-200 ${
          collapsed
            ? "pointer-events-none translate-y-6 opacity-0 h-0 overflow-hidden border-0 p-0"
            : "translate-y-0 opacity-100 p-4"
        }`}
      >
        {/* Top Tab Strip + Live Transport & Quick Laugh Track */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-white/5 p-1">
            <button
              type="button"
              onClick={() => setActiveTab("bookface")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === "bookface"
                  ? "bg-cyan-500/20 text-cyan-200"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>BookFace</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("music")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === "music"
                  ? "bg-cyan-500/20 text-cyan-200"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              <Music className="h-3.5 w-3.5" />
              <span>Music &amp; Dance</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("colours")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === "colours"
                  ? "bg-cyan-500/20 text-cyan-200"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              <span>Colours &amp; View</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("privacy")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === "privacy"
                  ? "bg-amber-500/20 text-amber-200"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Privacy &amp; Mode</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTriggerQuickLaugh}
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500/20 whitespace-nowrap shrink-0"
            >
              <Laugh className="h-3.5 w-3.5" />
              <span>Laugh Track</span>
            </button>
            <button
              type="button"
              onClick={onToggleDance}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/40 hover:text-white whitespace-nowrap shrink-0"
            >
              {sceneState.isDancing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{sceneState.isDancing ? "Pause" : "Dance"}</span>
            </button>
            <button
              type="button"
              onClick={onToggleAudio}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                sceneState.audioPlaying
                  ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                  : "border-white/10 bg-white/5 text-slate-300 hover:text-white"
              }`}
            >
              {sceneState.audioPlaying ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>{sceneState.audioPlaying ? "Music On" : "Play Music"}</span>
            </button>
          </div>
        </div>

        {/* Tab Body */}
        <div className="pt-3">
          {/* 1. BOOKFACE CUSTOMIZER */}
          {activeTab === "bookface" && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Geometry Selector */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 whitespace-nowrap">Shape</span>
                <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
                  {GEOMETRIES.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => onChangeGeometry(g.id)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        sceneState.geometryType === g.id
                          ? "bg-cyan-500 text-slate-950"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Head Scale */}
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <span className="text-slate-400 whitespace-nowrap">Scale</span>
                <input
                  type="range"
                  min={0.75}
                  max={1.3}
                  step={0.05}
                  value={sceneState.headScale}
                  onChange={(e) => onChangeHeadScale(Number(e.target.value))}
                  className="holo-range w-20"
                />
                <span className="font-mono-tabular w-9 text-right text-slate-200">
                  {Math.round(sceneState.headScale * 100)}%
                </span>
              </label>

              {/* Part Toggles + ROS2D2X*610NE */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleCrown}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    sceneState.showCrown
                      ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                      : "border-white/10 bg-white/5 text-slate-400"
                  }`}
                >
                  Crown
                </button>
                <button
                  type="button"
                  onClick={onToggleFins}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    sceneState.showFins
                      ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                      : "border-white/10 bg-white/5 text-slate-400"
                  }`}
                >
                  Fins
                </button>
                <button
                  type="button"
                  onClick={onToggleRosNodeMode}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono-tabular text-xs font-medium transition-colors whitespace-nowrap ${
                    sceneState.rosNodeMode
                      ? "border-amber-400/60 bg-amber-500/15 text-amber-200"
                      : "border-white/10 bg-white/5 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Cpu className="h-3 w-3" />
                  <span>ROS2D2X*610NE</span>
                </button>
              </div>

              {/* Inline BookFace Name & Archetype Inputs */}
              <div className="flex w-full flex-wrap items-center gap-2 border-t border-white/10 pt-2.5">
                <label className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="whitespace-nowrap">Name</span>
                  <input
                    type="text"
                    value={sceneState.guestName}
                    maxLength={24}
                    onChange={(e) => onChangeGuestName(e.target.value)}
                    className="w-36 rounded-md border border-white/10 bg-[#07090F] px-2.5 py-1 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="whitespace-nowrap">BookFace Title</span>
                  <input
                    type="text"
                    value={sceneState.personaTitle}
                    maxLength={24}
                    onChange={(e) => onChangePersonaTitle(e.target.value)}
                    className="w-44 rounded-md border border-white/10 bg-[#07090F] px-2.5 py-1 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                </label>
              </div>
            </div>
          )}

          {/* 2. MUSIC & DANCE MIXER */}
          {activeTab === "music" && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 whitespace-nowrap">Genre</span>
                  <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
                    {GENRES.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => onChangeMusicGenre(g.id)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          sceneState.musicGenre === g.id
                            ? "bg-cyan-500 text-slate-950"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 whitespace-nowrap">Key</span>
                  <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
                    {SCALES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onChangeMusicScale(s.id)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          sceneState.musicScale === s.id
                            ? "bg-white text-slate-950"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 whitespace-nowrap">Dance</span>
                  <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
                    {DANCES.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => onChangeDanceStyle(d.id)}
                        className={`rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          sceneState.danceStyle === d.id
                            ? "bg-white text-slate-950"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 border-t border-white/10 pt-2.5">
                <label className="flex items-center gap-2.5 text-xs text-slate-300">
                  <span className="text-slate-400 whitespace-nowrap">Tempo</span>
                  <input
                    type="range"
                    min={88}
                    max={140}
                    step={1}
                    value={sceneState.bpm}
                    onChange={(e) => onChangeBpm(Number(e.target.value))}
                    className="holo-range w-28"
                  />
                  <span className="font-mono-tabular w-14 text-right text-cyan-300">
                    {sceneState.bpm} BPM
                  </span>
                </label>

                <label className="flex items-center gap-2.5 text-xs text-slate-300">
                  <span className="text-slate-400 whitespace-nowrap">Volume</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={sceneState.musicVolume}
                    onChange={(e) => onChangeMusicVolume(Number(e.target.value))}
                    className="holo-range w-24"
                  />
                  <span className="font-mono-tabular w-9 text-right text-slate-200">
                    {Math.round(sceneState.musicVolume * 100)}%
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* 3. COLOURS & PROJECTION VIEW */}
          {activeTab === "colours" && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Custom Color Pickers */}
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <span className="text-slate-400">Primary</span>
                    <input
                      type="color"
                      value={sceneState.primaryColor}
                      onChange={(e) => onChangePrimaryColor(e.target.value)}
                      aria-label="Choose primary hologram colour"
                      className="h-6 w-7 cursor-pointer rounded border border-white/20 bg-transparent p-0"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <span className="text-slate-400">Accent</span>
                    <input
                      type="color"
                      value={sceneState.accentColor}
                      onChange={(e) => onChangeAccentColor(e.target.value)}
                      aria-label="Choose accent facet colour"
                      className="h-6 w-7 cursor-pointer rounded border border-white/20 bg-transparent p-0"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <span className="text-slate-400">Stage Rim</span>
                    <input
                      type="color"
                      value={sceneState.rimColor}
                      onChange={(e) => onChangeRimColor(e.target.value)}
                      aria-label="Choose stage rim light colour"
                      className="h-6 w-7 cursor-pointer rounded border border-white/20 bg-transparent p-0"
                    />
                  </label>

                  <div className="flex items-center gap-1.5 pl-1">
                    {PALETTES.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => {
                          onChangePrimaryColor(p.primary);
                          onChangeAccentColor(p.accent);
                          onChangeRimColor(p.rim);
                        }}
                        title={`Preset: ${p.name}`}
                        aria-label={`Apply ${p.name} colour preset`}
                        className="h-5 w-5 rounded-full border border-white/30 transition-transform hover:scale-110"
                        style={{ backgroundColor: p.primary }}
                      />
                    ))}
                  </div>
                </div>

                {/* Camera Views */}
                <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
                  {CAMERA_VIEWS.map((view) => (
                    <button
                      key={view.id}
                      type="button"
                      onClick={() => onChangeCameraPreset(view.id)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        sceneState.cameraPreset === view.id
                          ? "bg-cyan-500 text-slate-950"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      {view.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 border-t border-white/10 pt-2.5">
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <span className="text-slate-400 whitespace-nowrap">Explode Facets</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={sceneState.explodeAmount}
                    onChange={(e) => onChangeExplode(Number(e.target.value))}
                    className="holo-range w-28"
                  />
                  <span className="font-mono-tabular w-9 text-right text-slate-200">
                    {Math.round(sceneState.explodeAmount * 100)}%
                  </span>
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <span className="text-slate-400 whitespace-nowrap">Beam Glow</span>
                  <input
                    type="range"
                    min={0.5}
                    max={1.45}
                    step={0.05}
                    value={sceneState.projectionIntensity}
                    onChange={(e) => onChangeIntensity(Number(e.target.value))}
                    className="holo-range w-24"
                  />
                </label>
              </div>
            </div>
          )}

          {/* 4. PRIVACY & STAGE MODE */}
          {activeTab === "privacy" && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 whitespace-nowrap">Mid-Air Card</span>
                <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
                  {(
                    [
                      { id: "shapedate", label: "ShapeDate" },
                      { id: "business", label: "Business" },
                      { id: "anon", label: "ANON Shield" },
                    ] as Array<{ id: StageDisplayMode; label: string }>
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeStageDisplayMode(m.id)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        sceneState.stageDisplayMode === m.id
                          ? m.id === "anon"
                            ? "bg-amber-400 text-slate-950"
                            : "bg-cyan-500 text-slate-950"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleBackgroundMask}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  sceneState.backgroundMask
                    ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                    : "border-amber-400/40 bg-amber-500/10 text-amber-200"
                }`}
              >
                <span>Bg Crop: {sceneState.backgroundMask ? "On" : "Off"}</span>
              </button>

              <label className="flex items-center gap-2 text-xs text-slate-300">
                <span className="text-slate-400 whitespace-nowrap">Mask</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={sceneState.faceAbstraction}
                  onChange={(e) => onChangeFaceAbstraction(Number(e.target.value))}
                  className="holo-range w-24"
                />
                <span className="font-mono-tabular w-9 text-right text-cyan-300">
                  {Math.round(sceneState.faceAbstraction * 100)}%
                </span>
              </label>

              <button
                type="button"
                onClick={onPurgeSelfie}
                disabled={!sceneState.hasGuestSelfie}
                className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 transition-colors hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Purge Selfie</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
