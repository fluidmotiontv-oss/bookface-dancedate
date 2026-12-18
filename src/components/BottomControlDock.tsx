import { useEffect, useRef, useState } from "react";
import {
  AudioWaveform,
  Bell,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Glasses,
  Hand,
  Laugh,
  Music,
  Palette,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { computeDragon9Time } from "../scene/dragon9ClockRig";
import type {
  CameraPreset,
  DanceStyle,
  HoloGeometryType,
  HoloSceneState,
  InstrumentStyle,
  MusicGenre,
  MusicScale,
  SpectralExpression,
  StageDisplayMode,
  WireframeOverlayType,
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
  onToggleSantaMode: () => void;
  onToggleInstrumentMesh: () => void;
  onToggleInstrumentWireframe: () => void;
  onChangeInstrumentStyle: (style: InstrumentStyle) => void;
  onChangeWireframeOverlay: (overlay: WireframeOverlayType) => void;
  onToggleWireReliefMesh: () => void;
  onToggleMandelbulbShell: () => void;
  onToggleTuning432Hz: () => void;
  onToggleFlowTouch: () => void;
  onToggleDragon9Clock: () => void;
  onChangeSpectralExpression: (expr: SpectralExpression) => void;
  onTriggerCuckoo: () => void;
  onToggleDivineApex: () => void;
  onTriggerBookfaceIt: () => void;
  onUploadUserSong: (file: File) => void;
  onToggleUserSong: () => void;
  onClearUserSong: () => void;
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
  onToggleGlitchFx: () => void;
  onToggleStereoVr: () => void;
  onChangeVrEyeSep: (val: number) => void;
  onChangeVrConvergence: (val: number) => void;
  onPurgeSelfie: () => void;
}

type DockTab = "bookface" | "music" | "colours" | "privacy";

const GEOMETRIES: Array<{ id: HoloGeometryType; label: string }> = [
  { id: "icosa", label: "Icosa" },
  { id: "octa", label: "Octa" },
  { id: "voxel", label: "Voxel" },
  { id: "torus", label: "Torus" },
  { id: "mandelbulb", label: "Mandelbulb" },
];

const OVERLAYS: Array<{ id: WireframeOverlayType; label: string }> = [
  { id: "none", label: "None" },
  { id: "santa_cap", label: "Santa Cap" },
  { id: "mandel_lattice", label: "Mandel Lattice" },
  { id: "prism_star", label: "Prism Star" },
  { id: "sound_orb", label: "Sound Orb" },
];

const INSTRUMENT_STYLES: Array<{ id: InstrumentStyle; label: string }> = [
  { id: "neon", label: "Neon" },
  { id: "brass", label: "Brass" },
  { id: "wire", label: "Wire" },
];

const SPECTRAL_EXPRESSIONS: Array<{ id: SpectralExpression; label: string }> = [
  { id: "auto", label: "Auto" },
  { id: "divine", label: "Divine" },
  { id: "joy", label: "Joy" },
  { id: "hyper", label: "Hyper" },
  { id: "trance", label: "Trance" },
  { id: "cuckoo", label: "Cuckoo" },
];

const DANCES: Array<{ id: DanceStyle; label: string }> = [
  { id: "pulse", label: "Pulse" },
  { id: "orbit", label: "Orbit" },
  { id: "vogue", label: "Vogue" },
  { id: "float", label: "Float" },
];

const GENRES: Array<{ id: MusicGenre; label: string }> = [
  { id: "facesong", label: "Face Song" },
  { id: "festive", label: "Festive" },
  { id: "cyberfunk", label: "Cyber Funk" },
  { id: "house", label: "House" },
  { id: "lounge", label: "Lounge" },
  { id: "ros2d2x", label: "ROS2D2X" },
];

const SCALES: Array<{ id: MusicScale; label: string }> = [
  { id: "bright", label: "Bright" },
  { id: "neon", label: "Neon" },
  { id: "chill", label: "Chill" },
  { id: "festive", label: "Festive" },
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
  { name: "Santa Crimson", primary: "#F43F5E", accent: "#FBBF24", rim: "#FB7185" },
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
  onToggleSantaMode,
  onToggleInstrumentMesh,
  onToggleInstrumentWireframe,
  onChangeInstrumentStyle,
  onChangeWireframeOverlay,
  onToggleWireReliefMesh,
  onToggleMandelbulbShell,
  onToggleTuning432Hz,
  onToggleFlowTouch,
  onToggleDragon9Clock,
  onChangeSpectralExpression,
  onTriggerCuckoo,
  onToggleDivineApex,
  onTriggerBookfaceIt,
  onUploadUserSong,
  onToggleUserSong,
  onClearUserSong,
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
  onToggleGlitchFx,
  onToggleStereoVr,
  onChangeVrEyeSep,
  onChangeVrConvergence,
  onPurgeSelfie,
}: BottomControlDockProps) {
  const [activeTab, setActiveTab] = useState<DockTab>("bookface");
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const [d9Clock, setD9Clock] = useState(() => computeDragon9Time());

  useEffect(() => {
    if (!sceneState.dragon9Clock) return;
    setD9Clock(computeDragon9Time());
    const id = window.setInterval(() => {
      setD9Clock(computeDragon9Time());
    }, 1000);
    return () => window.clearInterval(id);
  }, [sceneState.dragon9Clock]);

  const vrOpticsRow = (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-2.5">
      <div className="flex flex-wrap items-center gap-5">
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
            sceneState.stereoVr ? "text-cyan-300" : "text-slate-400"
          }`}
        >
          <Glasses className="h-3.5 w-3.5" />
          <span>VR Optics</span>
        </span>

        <label className="flex items-center gap-2 text-xs text-slate-300">
          <span className="text-slate-400 whitespace-nowrap">Lens Sep</span>
          <input
            type="range"
            min={0.02}
            max={0.24}
            step={0.005}
            value={sceneState.vrEyeSep}
            onChange={(e) => onChangeVrEyeSep(Number(e.target.value))}
            aria-label="Stereoscopic VR camera lens separation"
            className="holo-range w-28"
          />
          <span className="font-mono-tabular w-12 text-right text-cyan-200">
            {Math.round(sceneState.vrEyeSep * 1000)} mm
          </span>
        </label>

        <label className="flex items-center gap-2 text-xs text-slate-300">
          <span className="text-slate-400 whitespace-nowrap">Convergence</span>
          <input
            type="range"
            min={2.0}
            max={14.0}
            step={0.1}
            value={sceneState.vrConvergence}
            onChange={(e) => onChangeVrConvergence(Number(e.target.value))}
            aria-label="Stereoscopic VR convergence distance"
            className="holo-range w-28"
          />
          <span className="font-mono-tabular w-11 text-right text-cyan-200">
            {sceneState.vrConvergence.toFixed(1)} m
          </span>
        </label>
      </div>

      <button
        type="button"
        onClick={() => {
          onChangeVrEyeSep(0.095);
          onChangeVrConvergence(6.1);
        }}
        title="Reset VR lens separation and convergence distance to defaults"
        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-white whitespace-nowrap shrink-0"
      >
        <RotateCcw className="h-3 w-3" />
        <span>Reset VR</span>
      </button>
    </div>
  );

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex flex-col items-center px-3">
      {/* Hidden user audio file input */}
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onUploadUserSong(file);
          }
          e.target.value = "";
        }}
      />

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
        className={`pointer-events-auto w-full max-w-[1040px] rounded-xl border border-white/10 bg-[#0B101D]/95 shadow-2xl transition-all duration-200 ${
          collapsed
            ? "pointer-events-none translate-y-6 opacity-0 h-0 overflow-hidden border-0 p-0"
            : "translate-y-0 opacity-100 p-4"
        }`}
      >
        {/* Top Tab Strip + Live Transport, FlowTouch & BOOKFACE IT */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 pb-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-white/5 p-1">
            <button
              type="button"
              onClick={() => setActiveTab("bookface")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === "music"
                  ? "bg-cyan-500/20 text-cyan-200"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              <Music className="h-3.5 w-3.5" />
              <span>Music &amp; Song</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("colours")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === "privacy"
                  ? "bg-amber-500/20 text-amber-200"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Privacy &amp; Mode</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onTriggerBookfaceIt}
              title="Play the 3D holographic musical song generated from your face"
              className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 whitespace-nowrap shrink-0"
            >
              <AudioWaveform className="h-3.5 w-3.5" />
              <span>BOOKFACE IT</span>
            </button>
            <button
              type="button"
              onClick={onToggleFlowTouch}
              aria-pressed={sceneState.flowTouch}
              title="Toggle FlowTouch interactive 3D face strumming & touch ripples"
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                sceneState.flowTouch
                  ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-100"
                  : "border-white/10 bg-white/5 text-slate-300 hover:border-cyan-400/40 hover:text-white"
              }`}
            >
              <Hand className="h-3.5 w-3.5" />
              <span>{sceneState.flowTouch ? "FlowTouch On" : "FlowTouch"}</span>
            </button>
            <button
              type="button"
              onClick={onToggleDragon9Clock}
              aria-pressed={sceneState.dragon9Clock}
              title="Toggle Dragon 9 Cuckoo Clockface (54-minute hours & 18-minute Apex Facial Spatial Divine)"
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                sceneState.dragon9Clock
                  ? "border-amber-400/70 bg-amber-500/20 text-amber-100"
                  : "border-white/10 bg-white/5 text-slate-300 hover:border-amber-400/40 hover:text-white"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{sceneState.dragon9Clock ? "D9 Clock On" : "D9 Clock"}</span>
            </button>
            <button
              type="button"
              onClick={onToggleStereoVr}
              aria-pressed={sceneState.stereoVr}
              title="Toggle Stereoscopic VR side-by-side dual-lens mode (V)"
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                sceneState.stereoVr
                  ? "border-cyan-400/70 bg-cyan-500/20 text-cyan-100"
                  : "border-white/10 bg-white/5 text-slate-300 hover:border-cyan-400/40 hover:text-white"
              }`}
            >
              <Glasses className="h-3.5 w-3.5" />
              <span>{sceneState.stereoVr ? "VR On" : "VR Stereo"}</span>
            </button>
            <button
              type="button"
              onClick={onToggleGlitchFx}
              aria-pressed={sceneState.glitchFx}
              title="Toggle chromatic aberration and glitch scanlines"
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                sceneState.glitchFx
                  ? "border-rose-400/60 bg-rose-500/20 text-rose-100"
                  : "border-white/10 bg-white/5 text-slate-300 hover:border-cyan-400/40 hover:text-white"
              }`}
            >
              <ScanLine className="h-3.5 w-3.5" />
              <span>{sceneState.glitchFx ? "Glitch On" : "Glitch FX"}</span>
            </button>
            <button
              type="button"
              onClick={onTriggerQuickLaugh}
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500/20 whitespace-nowrap shrink-0"
            >
              <Laugh className="h-3.5 w-3.5" />
              <span>Laugh</span>
            </button>
            <button
              type="button"
              onClick={onToggleDance}
              className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/40 hover:text-white whitespace-nowrap shrink-0"
            >
              {sceneState.isDancing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{sceneState.isDancing ? "Pause" : "Dance"}</span>
            </button>
            <button
              type="button"
              onClick={onToggleAudio}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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
              <span>{sceneState.audioPlaying ? "Synth On" : "Synth"}</span>
            </button>
          </div>
        </div>

        {/* Tab Body */}
        <div className="pt-3">
          {/* 1. BOOKFACE MUSICAL MESH & MANDELBULB CUSTOMIZER */}
          {activeTab === "bookface" && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                {/* Geometry Selector including Mandelbulb */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 whitespace-nowrap">Mesh</span>
                  <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
                    {GEOMETRIES.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => onChangeGeometry(g.id)}
                        className={`rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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

                {/* Santa Musical Face + Structural Part Toggles */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleSantaMode}
                    aria-pressed={sceneState.santaMode}
                    className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                      sceneState.santaMode
                        ? "border-rose-400/70 bg-rose-500/25 text-rose-100"
                        : "border-rose-400/35 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20"
                    }`}
                  >
                    {sceneState.santaMode ? "Santa Face On" : "Santa Face"}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleCrown}
                    className={`rounded-md border px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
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
                    className={`rounded-md border px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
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
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono-tabular text-xs font-medium transition-colors whitespace-nowrap ${
                      sceneState.rosNodeMode
                        ? "border-amber-400/60 bg-amber-500/15 text-amber-200"
                        : "border-white/10 bg-white/5 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Cpu className="h-3 w-3" />
                    <span>ROS2D2X</span>
                  </button>
                </div>
              </div>

              {/* Musical Instruments Mesh + Superimposed 3D Wireframe Object Row */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 pt-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleInstrumentMesh}
                    aria-pressed={sceneState.instrumentMesh}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      sceneState.instrumentMesh
                        ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-100"
                        : "border-white/10 bg-white/5 text-slate-400"
                    }`}
                  >
                    {sceneState.instrumentMesh ? "Instrument Face On" : "Instrument Face"}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleInstrumentWireframe}
                    aria-pressed={sceneState.instrumentWireframe}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      sceneState.instrumentWireframe
                        ? "border-amber-400/60 bg-amber-500/20 text-amber-100"
                        : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    Wireframe Mesh
                  </button>
                  <button
                    type="button"
                    onClick={onToggleWireReliefMesh}
                    aria-pressed={sceneState.wireReliefMesh}
                    title="Toggle 28x34 wireframe luminance relief face & 6 orbiting 432 Hz harmonic nodes"
                    className={`rounded-md border px-2.5 py-1 font-mono-tabular text-xs font-medium transition-colors whitespace-nowrap ${
                      sceneState.wireReliefMesh
                        ? "border-teal-400/70 bg-teal-500/20 text-teal-100"
                        : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    {sceneState.wireReliefMesh ? "432Hz Relief On" : "432Hz Relief"}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMandelbulbShell}
                    aria-pressed={sceneState.mandelbulbShell}
                    title="Toggle GLSL Mandelbulb orbit-trap & Geomagnix lattice additive shader shell"
                    className={`rounded-md border px-2.5 py-1 font-mono-tabular text-xs font-medium transition-colors whitespace-nowrap ${
                      sceneState.mandelbulbShell
                        ? "border-fuchsia-400/70 bg-fuchsia-500/20 text-fuchsia-100"
                        : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    {sceneState.mandelbulbShell ? "Mandel Shell On" : "Mandel Shell"}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleTuning432Hz}
                    aria-pressed={sceneState.tuning432Hz}
                    title="Switch FlowTouch audio between 432 Hz harmonic ratio pulses and zone instruments"
                    className={`rounded-md border px-2.5 py-1 font-mono-tabular text-xs font-medium transition-colors whitespace-nowrap ${
                      sceneState.tuning432Hz
                        ? "border-amber-400/70 bg-amber-500/20 text-amber-100"
                        : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    {sceneState.tuning432Hz ? "Touch: 432Hz" : "Touch: Synth"}
                  </button>
                  <div className="flex items-center gap-1 rounded-lg bg-white/5 p-0.5">
                    {INSTRUMENT_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onChangeInstrumentStyle(st.id)}
                        className={`rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                          sceneState.instrumentStyle === st.id
                            ? "bg-white text-slate-950"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Superimposed 3D Wireframe Object Picker */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 whitespace-nowrap">3D Wireframe</span>
                  <div className="flex flex-wrap items-center gap-1 rounded-lg bg-white/5 p-0.5">
                    {OVERLAYS.map((ov) => (
                      <button
                        key={ov.id}
                        type="button"
                        onClick={() => onChangeWireframeOverlay(ov.id)}
                        className={`rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          sceneState.wireframeOverlay === ov.id
                            ? "bg-cyan-500 text-slate-950"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {ov.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Inline BookFace Identity Inputs */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="whitespace-nowrap">Name</span>
                    <input
                      type="text"
                      value={sceneState.guestName}
                      maxLength={24}
                      onChange={(e) => onChangeGuestName(e.target.value)}
                      className="w-32 rounded-md border border-white/10 bg-[#07090F] px-2.5 py-1 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="whitespace-nowrap">BookFace Title</span>
                    <input
                      type="text"
                      value={sceneState.personaTitle}
                      maxLength={24}
                      onChange={(e) => onChangePersonaTitle(e.target.value)}
                      className="w-40 rounded-md border border-white/10 bg-[#07090F] px-2.5 py-1 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </label>
                </div>

                <span className="font-mono-tabular text-[11px] text-slate-400">
                  Face Sound: <span className="text-cyan-300">{sceneState.faceSoundProfile.keyLabel}</span> · Warmth{" "}
                  <span className="text-amber-300">{sceneState.faceSoundProfile.warmth}%</span>
                </span>
              </div>
            </div>
          )}

          {/* 2. MUSIC, FACE SONG & USER SONG REACTIVITY MIXER */}
          {activeTab === "music" && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 whitespace-nowrap">Genre</span>
                  <div className="flex flex-wrap items-center gap-1 rounded-lg bg-white/5 p-1">
                    {GENRES.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => onChangeMusicGenre(g.id)}
                        className={`rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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
                        className={`rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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

              {/* User Song Upload & Live Audio Reactivity Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => audioInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-md border border-cyan-400/50 bg-cyan-500/15 px-3 py-1 text-xs font-medium text-cyan-100 transition-colors hover:bg-cyan-500/25 whitespace-nowrap shrink-0"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{sceneState.userSongName ? "Change Song" : "Play Your Song (MP3/WAV)"}</span>
                  </button>

                  {sceneState.userSongName && (
                    <>
                      <button
                        type="button"
                        onClick={onToggleUserSong}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          sceneState.userSongPlaying
                            ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-100"
                            : "border-white/10 bg-white/5 text-slate-200 hover:text-white"
                        }`}
                      >
                        {sceneState.userSongPlaying ? (
                          <Pause className="h-3 w-3" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                        <span className="max-w-[160px] truncate">{sceneState.userSongName}</span>
                      </button>
                      <button
                        type="button"
                        onClick={onClearUserSong}
                        aria-label="Remove uploaded song"
                        className="rounded-md border border-white/10 bg-white/5 p-1 text-slate-400 hover:text-rose-300"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-5">
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <span className="text-slate-400 whitespace-nowrap">Tempo</span>
                    <input
                      type="range"
                      min={88}
                      max={140}
                      step={1}
                      value={sceneState.bpm}
                      onChange={(e) => onChangeBpm(Number(e.target.value))}
                      className="holo-range w-24"
                    />
                    <span className="font-mono-tabular w-14 text-right text-cyan-300">
                      {sceneState.bpm} BPM
                    </span>
                  </label>

                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <span className="text-slate-400 whitespace-nowrap">Vol</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={sceneState.musicVolume}
                      onChange={(e) => onChangeMusicVolume(Number(e.target.value))}
                      className="holo-range w-20"
                    />
                    <span className="font-mono-tabular w-9 text-right text-slate-200">
                      {Math.round(sceneState.musicVolume * 100)}%
                    </span>
                  </label>
                </div>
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

              {!sceneState.stereoVr && vrOpticsRow}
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

        {/* Dragon 9 Cuckoo Clockface (54m Hours & 18m Apex Facial Spatial Divine) Strip */}
        {sceneState.dragon9Clock && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 pt-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-semibold text-amber-300 whitespace-nowrap">
                <Clock className="h-3.5 w-3.5" />
                <span>{d9Clock.formattedTime}</span>
              </span>
              <span className="font-mono-tabular text-xs text-slate-400 whitespace-nowrap">
                18m Apex T{d9Clock.apexTrine} ·{" "}
                <span className="text-cyan-200">{d9Clock.formattedApexCountdown}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 whitespace-nowrap">Spectral Expr</span>
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-white/5 p-0.5">
                {SPECTRAL_EXPRESSIONS.map((expr) => (
                  <button
                    key={expr.id}
                    type="button"
                    onClick={() => onChangeSpectralExpression(expr.id)}
                    className={`rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      sceneState.spectralExpression === expr.id
                        ? expr.id === "divine"
                          ? "bg-amber-400 text-slate-950"
                          : "bg-cyan-500 text-slate-950"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {expr.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTriggerCuckoo}
                title="Open Dragon 9 Cuckoo doors & sound the holographic Cuckoo chime"
                className="inline-flex items-center gap-1.5 rounded-md border border-rose-400/50 bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-100 transition-colors hover:bg-rose-500/25 whitespace-nowrap shrink-0"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Cuckoo!</span>
              </button>
              <button
                type="button"
                onClick={onToggleDivineApex}
                aria-pressed={sceneState.divineApexLocked}
                title="Engage 18-minute Apex Facial Spatial Divine alignment & 54-harmonic chord"
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  sceneState.divineApexLocked
                    ? "border-amber-300 bg-amber-400 text-slate-950"
                    : "border-amber-400/50 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{sceneState.divineApexLocked ? "18m Apex Divine On" : "18m Apex Divine"}</span>
              </button>
            </div>
          </div>
        )}

        {/* Always-accessible live VR Optics Strip while Stereoscopic VR mode is active */}
        {sceneState.stereoVr && <div className="mt-3">{vrOpticsRow}</div>}
      </div>
    </div>
  );
}
