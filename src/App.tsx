import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Camera, Laugh, Loader2, ShieldAlert, X } from "lucide-react";
import { HoloBeatSynth } from "./audio/beatSynth";
import { BottomControlDock } from "./components/BottomControlDock";
import { CameraIngestSheet } from "./components/CameraIngestSheet";
import { SafetyAuditSheet } from "./components/SafetyAuditSheet";
import { ShapeDateSheet } from "./components/ShapeDateSheet";
import { SocialBizHubSheet, type HubTab } from "./components/SocialBizHubSheet";
import {
  DEFAULT_BUSINESS_CARD,
  DEFAULT_BUSINESS_DEALS,
  DEFAULT_GREET_MESSAGES,
  DEFAULT_JOKES,
  DEFAULT_MEET_GREETS,
} from "./data/hubDefaults";
import { SHAPEDATE_MATCHES, type SampleGuestPreset } from "./data/shapeDateMatches";
import { HoloStageEngine } from "./scene/HoloStageEngine";
import { buildHologramTextureFromSource, loadImageElement } from "./scene/selfieTextureProcessor";
import type {
  BusinessCardProfile,
  BusinessDeal,
  CameraPreset,
  DanceStyle,
  GreetMessage,
  HoloGeometryType,
  HoloSceneState,
  JokeEntry,
  MeetGreetSession,
  MusicGenre,
  MusicScale,
  PrivacyShieldState,
  SafetyControlKey,
  SelfieAnalysisResult,
  ShapeDateMatch,
  StageDisplayMode,
  WhistleblowReport,
} from "./types/holo";

type ActiveSheet = "none" | "camera" | "shapedate" | "hub" | "safety";

const STORAGE_KEYS = {
  likes: "bookface_shapedate_likes_v1",
  jokes: "bookface_laugh_track_v1",
  businessCard: "bookface_biz_card_v1",
  businessDeals: "bookface_biz_deals_v1",
  whistle: "bookface_anon_reports_v1",
  prefs: "bookface_user_prefs_v1",
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface StageCaption {
  kind: "laugh" | "greet" | "anon";
  title: string;
  body: string;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HoloStageEngine | null>(null);
  const beatSynthRef = useRef<HoloBeatSynth | null>(null);
  const rawSelfieSourceRef = useRef<HTMLImageElement | null>(null);
  const captionTimerRef = useRef<number | null>(null);

  const savedPrefs = useMemo(
    () =>
      readStorage<{
        guestAlias?: string;
        personaTitle?: string;
        geometryType?: HoloGeometryType;
        primaryColor?: string;
        accentColor?: string;
        rimColor?: string;
        danceStyle?: DanceStyle;
        bpm?: number;
        musicGenre?: MusicGenre;
        musicScale?: MusicScale;
        musicVolume?: number;
        headScale?: number;
        showCrown?: boolean;
        showFins?: boolean;
        rosNodeMode?: boolean;
      }>(STORAGE_KEYS.prefs, {}),
    []
  );

  const [activeSheet, setActiveSheet] = useState<ActiveSheet>("none");
  const [hubInitialTab, setHubInitialTab] = useState<HubTab>("laugh");
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [stageCaption, setStageCaption] = useState<StageCaption | null>(null);

  // Guest & BookFace customization state
  const [guestAlias, setGuestAlias] = useState(savedPrefs.guestAlias ?? "Guest");
  const [personaTitle, setPersonaTitle] = useState(savedPrefs.personaTitle ?? "Prism Holohead");
  const [geometryType, setGeometryType] = useState<HoloGeometryType>(savedPrefs.geometryType ?? "icosa");
  const [primaryColor, setPrimaryColor] = useState(savedPrefs.primaryColor ?? "#06B6D4");
  const [accentColor, setAccentColor] = useState(savedPrefs.accentColor ?? "#F59E0B");
  const [rimColor, setRimColor] = useState(savedPrefs.rimColor ?? "#38BDF8");
  const [danceStyle, setDanceStyle] = useState<DanceStyle>(savedPrefs.danceStyle ?? "pulse");
  const [bpm, setBpm] = useState(savedPrefs.bpm ?? 116);
  const [musicGenre, setMusicGenre] = useState<MusicGenre>(savedPrefs.musicGenre ?? "cyberfunk");
  const [musicScale, setMusicScale] = useState<MusicScale>(savedPrefs.musicScale ?? "neon");
  const [musicVolume, setMusicVolume] = useState(savedPrefs.musicVolume ?? 0.72);
  const [headScale, setHeadScale] = useState(savedPrefs.headScale ?? 1.0);
  const [showCrown, setShowCrown] = useState(savedPrefs.showCrown ?? true);
  const [showFins, setShowFins] = useState(savedPrefs.showFins ?? true);
  const [rosNodeMode, setRosNodeMode] = useState(savedPrefs.rosNodeMode ?? false);
  const [stageDisplayMode, setStageDisplayMode] = useState<StageDisplayMode>("shapedate");

  const [explodeAmount, setExplodeAmount] = useState(0.08);
  const [projectionIntensity, setProjectionIntensity] = useState(1.0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("stage");
  const [isDancing, setIsDancing] = useState(true);
  const [audioPlaying, setAudioPlaying] = useState(false);

  // Live 3D kinetic reaction trigger
  const [reactionNonce, setReactionNonce] = useState(0);
  const [reactionKind, setReactionKind] = useState<HoloSceneState["reactionKind"]>("none");

  // Guest Selfie & Privacy Shield state
  const [hasGuestSelfie, setHasGuestSelfie] = useState(false);
  const [lastPreviewUrl, setLastPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<SelfieAnalysisResult | null>(null);

  const [privacyShield, setPrivacyShield] = useState<PrivacyShieldState>({
    backgroundMask: true,
    faceAbstraction: 0.18,
    ephemeralOnly: true,
    consentVerified: true,
  });

  // ShapeDate Matches & Duet state
  const [likedIds, setLikedIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.likes, [])
  );
  const [duetPartner, setDuetPartner] = useState<ShapeDateMatch | null>(null);

  // Laugh Track, ANON Whistleblow, Meet & Greet, Conduct Business state
  const [jokes, setJokes] = useState<JokeEntry[]>(() =>
    readStorage<JokeEntry[]>(STORAGE_KEYS.jokes, DEFAULT_JOKES)
  );
  const [jokeCursor, setJokeCursor] = useState(0);
  const [whistleReports, setWhistleReports] = useState<WhistleblowReport[]>(() =>
    readStorage<WhistleblowReport[]>(STORAGE_KEYS.whistle, [])
  );
  const [meetSessions, setMeetSessions] = useState<MeetGreetSession[]>(DEFAULT_MEET_GREETS);
  const [greetMessages, setGreetMessages] = useState<GreetMessage[]>(DEFAULT_GREET_MESSAGES);
  const [businessCard, setBusinessCard] = useState<BusinessCardProfile>(() =>
    readStorage<BusinessCardProfile>(STORAGE_KEYS.businessCard, DEFAULT_BUSINESS_CARD)
  );
  const [businessDeals, setBusinessDeals] = useState<BusinessDeal[]>(() =>
    readStorage<BusinessDeal[]>(STORAGE_KEYS.businessDeals, DEFAULT_BUSINESS_DEALS)
  );

  const highConcernCount = useMemo(() => {
    if (!analysisResult) return 0;
    return analysisResult.safetyAudit.concerns.filter((c) => c.severity === "high").length;
  }, [analysisResult]);

  const showTemporaryCaption = useCallback((caption: StageCaption, durationMs = 6500) => {
    setStageCaption(caption);
    if (captionTimerRef.current !== null) {
      window.clearTimeout(captionTimerRef.current);
    }
    captionTimerRef.current = window.setTimeout(() => {
      setStageCaption(null);
      captionTimerRef.current = null;
    }, durationMs);
  }, []);

  const triggerReaction = useCallback((kind: HoloSceneState["reactionKind"]) => {
    setReactionKind(kind);
    setReactionNonce((n) => n + 1);
  }, []);

  const sceneState: HoloSceneState = useMemo(
    () => ({
      guestName: stageDisplayMode === "anon" ? "ANON-NODE" : guestAlias.trim() || "Guest",
      personaTitle,
      geometryType,
      primaryColor,
      accentColor,
      rimColor,
      danceStyle,
      bpm,
      musicGenre,
      musicScale,
      musicVolume,
      headScale,
      showCrown,
      showFins,
      rosNodeMode,
      stageDisplayMode,
      explodeAmount,
      projectionIntensity,
      cameraPreset,
      faceAbstraction: privacyShield.faceAbstraction,
      backgroundMask: privacyShield.backgroundMask,
      isDancing,
      audioPlaying,
      safetyRisk: analysisResult ? analysisResult.safetyAudit.overallRisk : "pending",
      concernCount: analysisResult ? analysisResult.safetyAudit.concerns.length : 0,
      highConcernCount,
      ephemeralOnly: privacyShield.ephemeralOnly,
      hasGuestSelfie,
      duetPartner,
      businessCard,
      activeJokeCount: jokes.length,
      reactionNonce,
      reactionKind,
    }),
    [
      stageDisplayMode,
      guestAlias,
      personaTitle,
      geometryType,
      primaryColor,
      accentColor,
      rimColor,
      danceStyle,
      bpm,
      musicGenre,
      musicScale,
      musicVolume,
      headScale,
      showCrown,
      showFins,
      rosNodeMode,
      explodeAmount,
      projectionIntensity,
      cameraPreset,
      privacyShield.faceAbstraction,
      privacyShield.backgroundMask,
      privacyShield.ephemeralOnly,
      isDancing,
      audioPlaying,
      analysisResult,
      highConcernCount,
      hasGuestSelfie,
      duetPartner,
      businessCard,
      jokes.length,
      reactionNonce,
      reactionKind,
    ]
  );

  const stageDisplayModeRef = useRef<StageDisplayMode>(stageDisplayMode);
  stageDisplayModeRef.current = stageDisplayMode;

  // Mount Three.js engine once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const synth = new HoloBeatSynth();
    beatSynthRef.current = synth;

    const engine = new HoloStageEngine(mountEl, sceneState, synth, {
      onSelectMidAirPanel: (panel) => {
        if (panel === "safety") {
          setActiveSheet("safety");
        } else if (stageDisplayModeRef.current === "business") {
          setHubInitialTab("business");
          setActiveSheet("hub");
        } else if (stageDisplayModeRef.current === "anon") {
          setHubInitialTab("anon");
          setActiveSheet("hub");
        } else {
          setActiveSheet("shapedate");
        }
      },
      onContextLostChange: (lost) => {
        setContextLost(lost);
      },
    });
    engineRef.current = engine;

    return () => {
      if (captionTimerRef.current !== null) {
        window.clearTimeout(captionTimerRef.current);
      }
      engine.dispose();
      engineRef.current = null;
      synth.dispose();
      beatSynthRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync React state -> Three.js engine & Web Audio synth
  useEffect(() => {
    engineRef.current?.updateState(sceneState);
    if (beatSynthRef.current) {
      beatSynthRef.current.setBpm(sceneState.bpm);
      beatSynthRef.current.setGenre(sceneState.musicGenre);
      beatSynthRef.current.setScale(sceneState.musicScale);
      beatSynthRef.current.setVolume(sceneState.musicVolume);
    }
  }, [sceneState]);

  // Persist user preferences & community data cleanly in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.prefs,
        JSON.stringify({
          guestAlias,
          personaTitle,
          geometryType,
          primaryColor,
          accentColor,
          rimColor,
          danceStyle,
          bpm,
          musicGenre,
          musicScale,
          musicVolume,
          headScale,
          showCrown,
          showFins,
          rosNodeMode,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    guestAlias,
    personaTitle,
    geometryType,
    primaryColor,
    accentColor,
    rimColor,
    danceStyle,
    bpm,
    musicGenre,
    musicScale,
    musicVolume,
    headScale,
    showCrown,
    showFins,
    rosNodeMode,
  ]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.likes, JSON.stringify(likedIds));
      window.localStorage.setItem(STORAGE_KEYS.jokes, JSON.stringify(jokes));
      window.localStorage.setItem(STORAGE_KEYS.businessCard, JSON.stringify(businessCard));
      window.localStorage.setItem(STORAGE_KEYS.businessDeals, JSON.stringify(businessDeals));
      window.localStorage.setItem(STORAGE_KEYS.whistle, JSON.stringify(whistleReports));
    } catch {
      // Ignore storage quota errors
    }
  }, [likedIds, jokes, businessCard, businessDeals, whistleReports]);

  // Keyboard shortcuts (H to toggle dock, Esc to close overlay sheets)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (e.key === "Escape") {
        setActiveSheet("none");
        return;
      }
      if (!isInput && (e.key === "h" || e.key === "H")) {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Rebuild hologram texture live when Background Crop toggle changes
  useEffect(() => {
    const srcImg = rawSelfieSourceRef.current;
    const engine = engineRef.current;
    if (!srcImg || !engine || !hasGuestSelfie) return;

    const processed = buildHologramTextureFromSource(srcImg, {
      backgroundMask: privacyShield.backgroundMask,
      maxAnisotropy: engine.getMaxAnisotropy(),
    });
    engine.setSelfieTexture(processed.texture);
  }, [privacyShield.backgroundMask, hasGuestSelfie]);

  const handleIngestElement = useCallback(
    async (source: HTMLImageElement | HTMLVideoElement, aliasOverride?: string) => {
      const engine = engineRef.current;
      if (!engine) return;

      const resolvedAlias = aliasOverride ?? guestAlias;
      if (aliasOverride) {
        setGuestAlias(aliasOverride);
      }

      const processed = buildHologramTextureFromSource(source, {
        backgroundMask: privacyShield.backgroundMask,
        maxAnisotropy: engine.getMaxAnisotropy(),
      });

      const cachedImg = await loadImageElement(processed.previewDataUrl);
      rawSelfieSourceRef.current = cachedImg;

      engine.setSelfieTexture(processed.texture);
      setHasGuestSelfie(true);
      setLastPreviewUrl(processed.previewDataUrl);
      setAnalysisError(null);
      setIsAnalyzing(true);

      try {
        const resp = await fetch("/api/analyze-selfie", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: processed.base64ForApi,
            mimeType: processed.mimeType,
            guestAlias: resolvedAlias,
          }),
        });

        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data?.error || `Analysis failed with status ${resp.status}.`);
        }

        const result = data as SelfieAnalysisResult;
        setAnalysisResult(result);

        const bp = result.avatarBlueprint;
        setPersonaTitle(bp.personaTitle);
        setGeometryType(bp.geometryType);
        if (/^#[0-9a-fA-F]{6}$/.test(bp.primaryColor)) {
          setPrimaryColor(bp.primaryColor);
        }
        if (/^#[0-9a-fA-F]{6}$/.test(bp.accentColor)) {
          setAccentColor(bp.accentColor);
        }
        setDanceStyle(bp.danceStyle);
        if (typeof bp.bpm === "number" && bp.bpm >= 88 && bp.bpm <= 140) {
          setBpm(bp.bpm);
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Could not complete AI safety audit.";
        setAnalysisError(message);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [guestAlias, privacyShield.backgroundMask]
  );

  const handleIngestSample = useCallback(
    async (preset: SampleGuestPreset) => {
      try {
        setAnalysisError(null);
        const img = await loadImageElement(preset.imageUrl);
        await handleIngestElement(img, preset.defaultAlias);
      } catch (err: unknown) {
        setAnalysisError(err instanceof Error ? err.message : "Could not load sample guest.");
      }
    },
    [handleIngestElement]
  );

  const handlePurgeSelfie = useCallback(() => {
    rawSelfieSourceRef.current = null;
    engineRef.current?.setSelfieTexture(null);
    setHasGuestSelfie(false);
    setLastPreviewUrl(null);
    setAnalysisResult(null);
    setAnalysisError(null);
    setPersonaTitle("Prism Holohead");
  }, []);

  const handleApplyMitigation = useCallback((control: SafetyControlKey) => {
    setPrivacyShield((prev) => {
      if (control === "background_mask") return { ...prev, backgroundMask: true };
      if (control === "face_abstract")
        return { ...prev, faceAbstraction: Math.max(prev.faceAbstraction, 0.6) };
      if (control === "ephemeral_only") return { ...prev, ephemeralOnly: true };
      return { ...prev, consentVerified: true };
    });
  }, []);

  const handleToggleAudio = useCallback(async () => {
    const synth = beatSynthRef.current;
    if (!synth) return;
    const playing = await synth.toggle();
    setAudioPlaying(playing);
    if (playing && !isDancing) setIsDancing(true);
  }, [isDancing]);

  const handleToggleRosNodeMode = useCallback(() => {
    setRosNodeMode((prev) => {
      const next = !prev;
      if (next) {
        beatSynthRef.current?.playRosBleep().catch(() => {});
        triggerReaction("ros");
      }
      return next;
    });
  }, [triggerReaction]);

  // Laugh Track handlers
  const handlePlayJoke = useCallback(
    (joke: JokeEntry) => {
      beatSynthRef.current?.playLaughTrack().catch(() => {});
      triggerReaction("laugh");
      setJokes((prev) =>
        prev.map((j) => (j.id === joke.id ? { ...j, laughs: j.laughs + 1 } : j))
      );
      setActiveSheet("none");
      showTemporaryCaption({
        kind: "laugh",
        title: joke.setup,
        body: joke.punchline,
      });
    },
    [showTemporaryCaption, triggerReaction]
  );

  const handleTriggerQuickLaugh = useCallback(() => {
    if (jokes.length === 0) {
      setHubInitialTab("laugh");
      setActiveSheet("hub");
      return;
    }
    const target = jokes[jokeCursor % jokes.length];
    setJokeCursor((c) => c + 1);
    handlePlayJoke(target);
  }, [jokes, jokeCursor, handlePlayJoke]);

  const handleAddJoke = useCallback(
    (setup: string, punchline: string) => {
      const entry: JokeEntry = {
        id: `joke-${Date.now()}`,
        setup,
        punchline,
        author: guestAlias.trim() || "Guest",
        laughs: 0,
        createdAt: "Just added",
      };
      setJokes((prev) => [entry, ...prev]);
    },
    [guestAlias]
  );

  const handleDeleteJoke = useCallback((id: string) => {
    setJokes((prev) => prev.filter((j) => j.id !== id));
  }, []);

  // ANON Whistleblow handlers
  const handleActivateAnonShield = useCallback(() => {
    setStageDisplayMode("anon");
    setPrivacyShield((prev) => ({
      ...prev,
      backgroundMask: true,
      faceAbstraction: 1.0,
      ephemeralOnly: true,
    }));
    triggerReaction("anon");
    showTemporaryCaption({
      kind: "anon",
      title: "ANON Whistleblow Shield Active",
      body: "3D Face Abstraction locked to 100% with background crop & zero sender identity.",
    });
  }, [showTemporaryCaption, triggerReaction]);

  const handleSubmitWhistleReport = useCallback(
    (report: Omit<WhistleblowReport, "id" | "receiptCode">) => {
      const randHex = () => Math.floor(0x1000 + Math.random() * 0xefff).toString(16).toUpperCase();
      const entry: WhistleblowReport = {
        ...report,
        id: `wb-${Date.now()}`,
        receiptCode: `ANON-${randHex()}-${randHex()}`,
      };
      setWhistleReports((prev) => [entry, ...prev]);
    },
    []
  );

  // Meet & Greet handlers
  const handleToggleCheckIn = useCallback(
    (roomId: string) => {
      let checkedRoomName = "";
      let nowCheckedIn = false;
      setMeetSessions((prev) =>
        prev.map((r) => {
          if (r.id !== roomId) return r;
          nowCheckedIn = !r.checkedIn;
          checkedRoomName = r.roomName;
          return {
            ...r,
            checkedIn: nowCheckedIn,
            attendees: Math.max(0, r.attendees + (nowCheckedIn ? 1 : -1)),
          };
        })
      );
      if (nowCheckedIn) {
        beatSynthRef.current?.playGreetingChime().catch(() => {});
        triggerReaction("greet");
        showTemporaryCaption({
          kind: "greet",
          title: `Checked in · ${checkedRoomName}`,
          body: `${guestAlias.trim() || "Guest"} waved on the 3D hologram stage.`,
        });
      }
    },
    [guestAlias, showTemporaryCaption, triggerReaction]
  );

  const handleSendGreet = useCallback(
    (roomId: string, text: string) => {
      const msg: GreetMessage = {
        id: `msg-${Date.now()}`,
        sender: stageDisplayMode === "anon" ? "ANON-NODE" : guestAlias.trim() || "Guest",
        roomId,
        text,
        timeLabel: "Just now",
      };
      setGreetMessages((prev) => [...prev, msg]);
      beatSynthRef.current?.playGreetingChime().catch(() => {});
      triggerReaction("greet");
    },
    [guestAlias, stageDisplayMode, triggerReaction]
  );

  const handleCreateMeetRoom = useCallback(
    (roomName: string, topic: string) => {
      const room: MeetGreetSession = {
        id: `room-${Date.now()}`,
        roomName,
        host: guestAlias.trim() || "Guest",
        topic,
        attendees: 1,
        checkedIn: true,
        channelTag: rosNodeMode ? "ROS2D2X*610NE" : "BookFace Live",
      };
      setMeetSessions((prev) => [room, ...prev]);
      beatSynthRef.current?.playGreetingChime().catch(() => {});
      triggerReaction("greet");
    },
    [guestAlias, rosNodeMode, triggerReaction]
  );

  // Business handlers
  const handleToggleBusinessProjection = useCallback(() => {
    setStageDisplayMode((prev) => {
      const next = prev === "business" ? "shapedate" : "business";
      if (next === "business") {
        setDanceStyle("float");
        setMusicGenre("lounge");
      }
      return next;
    });
  }, []);

  const handleAddBusinessDeal = useCallback((partner: string, title: string, budget: string) => {
    const deal: BusinessDeal = {
      id: `deal-${Date.now()}`,
      partner,
      title,
      budget,
      stage: "intro",
    };
    setBusinessDeals((prev) => [deal, ...prev]);
  }, []);

  const handleCycleDealStage = useCallback((id: string) => {
    setBusinessDeals((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const nextStage: BusinessDeal["stage"] =
          d.stage === "intro" ? "proposal" : d.stage === "proposal" ? "agreed" : "intro";
        return { ...d, stage: nextStage };
      })
    );
  }, []);

  const handleDeleteBusinessDeal = useCallback((id: string) => {
    setBusinessDeals((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const handleToggleLike = useCallback((matchId: string) => {
    setLikedIds((prev) =>
      prev.includes(matchId) ? prev.filter((id) => id !== matchId) : [...prev, matchId]
    );
  }, []);

  const handleToggleDuet = useCallback((match: ShapeDateMatch) => {
    setDuetPartner((prev) => (prev?.id === match.id ? null : match));
  }, []);

  const handleChangeStageDisplayMode = useCallback(
    (mode: StageDisplayMode) => {
      if (mode === "anon") {
        handleActivateAnonShield();
      } else {
        setStageDisplayMode(mode);
      }
    },
    [handleActivateAnonShield]
  );

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#07090F] text-slate-100">
      {/* Isolated Full-Viewport WebGL Canvas Container */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 h-full w-full"
        aria-label="3D D9FMTV Holographic Avatar Stage"
      />

      {/* Graceful WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#07090F]/95 p-6 text-center">
          <div className="max-w-sm space-y-3">
            <AlertTriangle className="mx-auto h-8 w-8 text-amber-400" />
            <h2 className="font-display text-lg font-semibold text-white">
              3D Graphics Context Paused
            </h2>
            <p className="text-sm text-slate-400">
              Your browser temporarily paused WebGL rendering. Reload the view if the holographic stage does not resume automatically.
            </p>
          </div>
        </div>
      )}

      {/* Top Navigation Bar — Exact 3-Zone Contract (1 brand, 5 links, 1 CTA), solid rgba */}
      <header className="fixed inset-x-0 top-0 z-20 flex h-14 items-center justify-between gap-8 border-b border-white/10 bg-[#07090F]/92 px-6">
        <button
          type="button"
          onClick={() => setActiveSheet("none")}
          className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
        >
          BookFace ShapeDate
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <button
            type="button"
            onClick={() => setActiveSheet("none")}
            className={`transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
              activeSheet === "none"
                ? "text-white border-b border-cyan-400"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Stage
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet("camera")}
            className={`transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
              activeSheet === "camera"
                ? "text-white border-b border-cyan-400"
                : "text-slate-400 hover:text-white"
            }`}
          >
            D9FMTV Camera
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet("shapedate")}
            className={`transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
              activeSheet === "shapedate"
                ? "text-white border-b border-cyan-400"
                : "text-slate-400 hover:text-white"
            }`}
          >
            ShapeDate
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet("hub")}
            className={`transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
              activeSheet === "hub"
                ? "text-white border-b border-cyan-400"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Lounge &amp; Biz
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet("safety")}
            className={`transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
              activeSheet === "safety"
                ? "text-white border-b border-amber-400"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Safety Audit
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setActiveSheet("camera")}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 whitespace-nowrap shrink-0"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Ingest Selfie</span>
          </button>
        </div>
      </header>

      {/* Live Stage Caption (Laugh Track joke, Meet & Greet wave, ANON alert, or Safety prompt) */}
      {activeSheet === "none" &&
        (stageCaption || isAnalyzing || (analysisResult && highConcernCount > 0)) && (
          <div className="pointer-events-none fixed inset-x-0 top-16 z-20 flex flex-col items-center gap-2 px-4">
            {stageCaption && (
              <div className="pointer-events-auto flex max-w-xl items-start gap-3 rounded-lg border border-cyan-400/35 bg-[#0B101D]/95 px-4 py-2.5 shadow-xl">
                {stageCaption.kind === "laugh" ? (
                  <Laugh className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                )}
                <div className="min-w-0 flex-1 text-xs">
                  <p className="font-semibold text-white">{stageCaption.title}</p>
                  <p className="mt-0.5 text-cyan-200">{stageCaption.body}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setStageCaption(null)}
                  aria-label="Dismiss stage caption"
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {isAnalyzing ? (
              <div className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-cyan-400/30 bg-[#0B101D]/95 px-4 py-2 text-xs text-cyan-200">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Analyzing guest selfie for 3D holohead adaptation &amp; safety concerns…</span>
              </div>
            ) : analysisResult && highConcernCount > 0 && !stageCaption ? (
              <button
                type="button"
                onClick={() => setActiveSheet("safety")}
                className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-rose-500/40 bg-[#0B101D]/95 px-4 py-2 text-xs font-medium text-rose-200 transition-colors hover:border-rose-400 hover:text-white"
              >
                <ShieldAlert className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                <span>
                  {highConcernCount} high-priority safety{" "}
                  {highConcernCount === 1 ? "concern" : "concerns"} detected · Click to inspect
                </span>
              </button>
            ) : null}
          </div>
        )}

      {/* Mobile Compact Navigation Bar */}
      <div className="fixed inset-x-0 top-14 z-10 flex items-center justify-center gap-4 border-b border-white/10 bg-[#07090F]/92 px-3 py-2 text-xs font-medium md:hidden">
        <button
          type="button"
          onClick={() => setActiveSheet("none")}
          className={activeSheet === "none" ? "text-cyan-300" : "text-slate-400"}
        >
          Stage
        </button>
        <button
          type="button"
          onClick={() => setActiveSheet("camera")}
          className={activeSheet === "camera" ? "text-cyan-300" : "text-slate-400"}
        >
          Camera
        </button>
        <button
          type="button"
          onClick={() => setActiveSheet("shapedate")}
          className={activeSheet === "shapedate" ? "text-cyan-300" : "text-slate-400"}
        >
          ShapeDate
        </button>
        <button
          type="button"
          onClick={() => setActiveSheet("hub")}
          className={activeSheet === "hub" ? "text-cyan-300" : "text-slate-400"}
        >
          Lounge
        </button>
        <button
          type="button"
          onClick={() => setActiveSheet("safety")}
          className={activeSheet === "safety" ? "text-amber-300" : "text-slate-400"}
        >
          Safety
        </button>
      </div>

      {/* Unified Collapsible Bottom Control Dock */}
      <BottomControlDock
        sceneState={sceneState}
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
        onChangeGuestName={setGuestAlias}
        onChangePersonaTitle={setPersonaTitle}
        onChangeGeometry={setGeometryType}
        onChangeHeadScale={setHeadScale}
        onToggleCrown={() => setShowCrown((prev) => !prev)}
        onToggleFins={() => setShowFins((prev) => !prev)}
        onToggleRosNodeMode={handleToggleRosNodeMode}
        onChangeDanceStyle={setDanceStyle}
        onToggleDance={() => setIsDancing((prev) => !prev)}
        onToggleAudio={handleToggleAudio}
        onChangeBpm={setBpm}
        onChangeMusicGenre={setMusicGenre}
        onChangeMusicScale={setMusicScale}
        onChangeMusicVolume={setMusicVolume}
        onTriggerQuickLaugh={handleTriggerQuickLaugh}
        onChangeExplode={setExplodeAmount}
        onChangeIntensity={setProjectionIntensity}
        onChangeCameraPreset={setCameraPreset}
        onChangePrimaryColor={setPrimaryColor}
        onChangeAccentColor={setAccentColor}
        onChangeRimColor={setRimColor}
        onChangeStageDisplayMode={handleChangeStageDisplayMode}
        onToggleBackgroundMask={() =>
          setPrivacyShield((prev) => ({ ...prev, backgroundMask: !prev.backgroundMask }))
        }
        onChangeFaceAbstraction={(val) =>
          setPrivacyShield((prev) => ({ ...prev, faceAbstraction: val }))
        }
        onPurgeSelfie={handlePurgeSelfie}
      />

      {/* Contextual Modal Sheets */}
      <CameraIngestSheet
        isOpen={activeSheet === "camera"}
        guestAlias={guestAlias}
        onChangeGuestAlias={setGuestAlias}
        consentVerified={privacyShield.consentVerified}
        onToggleConsent={(val) =>
          setPrivacyShield((prev) => ({ ...prev, consentVerified: val }))
        }
        isAnalyzing={isAnalyzing}
        analysisError={analysisError}
        lastPreviewUrl={lastPreviewUrl}
        analysisResult={analysisResult}
        onClose={() => setActiveSheet("none")}
        onIngestElement={handleIngestElement}
        onIngestSample={handleIngestSample}
        onOpenSafetyAudit={() => setActiveSheet("safety")}
      />

      <SafetyAuditSheet
        isOpen={activeSheet === "safety"}
        analysisResult={analysisResult}
        privacyShield={privacyShield}
        hasGuestSelfie={hasGuestSelfie}
        onClose={() => setActiveSheet("none")}
        onApplyMitigation={handleApplyMitigation}
        onPurgeSelfie={handlePurgeSelfie}
        onOpenCamera={() => setActiveSheet("camera")}
      />

      <ShapeDateSheet
        isOpen={activeSheet === "shapedate"}
        guestAlias={guestAlias}
        blueprint={analysisResult?.avatarBlueprint ?? null}
        matches={SHAPEDATE_MATCHES}
        likedIds={likedIds}
        activeDuetPartnerId={duetPartner?.id ?? null}
        onClose={() => setActiveSheet("none")}
        onToggleLike={handleToggleLike}
        onToggleDuet={handleToggleDuet}
        onSyncTempo={(nextBpm) => setBpm(nextBpm)}
      />

      <SocialBizHubSheet
        isOpen={activeSheet === "hub"}
        initialTab={hubInitialTab}
        guestName={guestAlias}
        stageDisplayMode={stageDisplayMode}
        rosNodeMode={rosNodeMode}
        jokes={jokes}
        whistleReports={whistleReports}
        meetSessions={meetSessions}
        greetMessages={greetMessages}
        businessCard={businessCard}
        businessDeals={businessDeals}
        onClose={() => setActiveSheet("none")}
        onAddJoke={handleAddJoke}
        onDeleteJoke={handleDeleteJoke}
        onPlayJoke={handlePlayJoke}
        onActivateAnonShield={handleActivateAnonShield}
        onSubmitWhistleReport={handleSubmitWhistleReport}
        onShredWhistleReports={() => setWhistleReports([])}
        onToggleCheckIn={handleToggleCheckIn}
        onSendGreet={handleSendGreet}
        onCreateMeetRoom={handleCreateMeetRoom}
        onUpdateBusinessCard={setBusinessCard}
        onToggleBusinessProjection={handleToggleBusinessProjection}
        onAddBusinessDeal={handleAddBusinessDeal}
        onCycleDealStage={handleCycleDealStage}
        onDeleteBusinessDeal={handleDeleteBusinessDeal}
        onToggleRosNodeMode={handleToggleRosNodeMode}
      />
    </div>
  );
}
