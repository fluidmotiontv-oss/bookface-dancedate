export type HoloGeometryType = "icosa" | "octa" | "voxel" | "torus" | "mandelbulb";
export type DanceStyle = "pulse" | "orbit" | "vogue" | "float";
export type CameraPreset = "stage" | "closeup" | "overhead" | "interface";
export type MusicGenre = "facesong" | "cyberfunk" | "house" | "lounge" | "festive" | "ros2d2x";
export type MusicScale = "bright" | "neon" | "chill" | "festive";
export type StageDisplayMode = "shapedate" | "business" | "anon";
export type WireframeOverlayType = "none" | "prism_star" | "mandel_lattice" | "santa_cap" | "sound_orb";
export type InstrumentStyle = "neon" | "brass" | "wire";
export type FlowTouchZone = "eye_l" | "eye_r" | "brow" | "nose" | "mouth" | "cheek_l" | "cheek_r";
export type SpectralExpression = "auto" | "divine" | "joy" | "hyper" | "trance" | "cuckoo";

export interface FaceSoundProfile {
  keyLabel: string;
  warmth: number; // 0..100
  brightness: number; // 0..100
  symmetry: number; // 0..100
  melodyHz: number[]; // 8-step face melody
  recommendedBpm: number;
  timbreLabel: string;
  sourceLabel: string;
}

export interface AudioSpectrumFrame {
  bass: number;
  mid: number;
  treble: number;
  energy: number;
  bands: number[]; // 9 normalized frequency bands for the 3D piano-mouth EQ
}

export type SafetySeverity = "high" | "medium" | "low" | "safe";
export type SafetyCategory =
  | "pii_leak"
  | "bystander_consent"
  | "location_clue"
  | "biometric_likeness"
  | "device_screen"
  | "content_safety";

export type SafetyControlKey =
  | "background_mask"
  | "face_abstract"
  | "ephemeral_only"
  | "consent_gate";

export interface AvatarBlueprint {
  personaTitle: string;
  geometryType: HoloGeometryType;
  primaryColor: string;
  accentColor: string;
  danceStyle: DanceStyle;
  bpm: number;
  shapeDateBio: string;
  visualAdaptationNotes: string[];
}

export interface SafetyConcern {
  id: string;
  category: SafetyCategory;
  severity: SafetySeverity;
  title: string;
  detail: string;
  mitigation: string;
  recommendedControl: SafetyControlKey;
}

export interface SafetyAudit {
  overallRisk: "high" | "medium" | "low";
  summary: string;
  biometricNotice: string;
  concerns: SafetyConcern[];
}

export interface SelfieAnalysisResult {
  avatarBlueprint: AvatarBlueprint;
  safetyAudit: SafetyAudit;
  ephemeralProcessed: boolean;
  analyzedAt: string;
}

export interface PrivacyShieldState {
  backgroundMask: boolean;
  faceAbstraction: number; // 0 = full portrait hologram, 1 = full geometric poly-mask anonymizer
  ephemeralOnly: boolean;
  consentVerified: boolean;
}

export interface ShapeDateMatch {
  id: string;
  name: string;
  archetype: string;
  geometryType: HoloGeometryType;
  primaryColor: string;
  accentColor: string;
  danceStyle: DanceStyle;
  bpm: number;
  compatibility: number;
  bio: string;
  cityTag: string;
  liked?: boolean;
}

export interface JokeEntry {
  id: string;
  setup: string;
  punchline: string;
  author: string;
  laughs: number;
  createdAt: string;
}

export interface WhistleblowReport {
  id: string;
  receiptCode: string;
  category: "safety_hazard" | "privacy_breach" | "misconduct" | "security_vuln";
  severity: "high" | "medium" | "low";
  summary: string;
  details: string;
  scrubbedMetadata: boolean;
}

export interface MeetGreetSession {
  id: string;
  roomName: string;
  host: string;
  topic: string;
  attendees: number;
  checkedIn: boolean;
  channelTag: string;
}

export interface GreetMessage {
  id: string;
  sender: string;
  roomId: string;
  text: string;
  timeLabel: string;
}

export interface BusinessCardProfile {
  company: string;
  role: string;
  pitch: string;
  rateOrOffer: string;
  contactHandle: string;
}

export interface BusinessDeal {
  id: string;
  partner: string;
  title: string;
  budget: string;
  stage: "intro" | "proposal" | "agreed";
}

export interface HoloSceneState {
  guestName: string;
  personaTitle: string;
  geometryType: HoloGeometryType;
  primaryColor: string;
  accentColor: string;
  rimColor: string;
  danceStyle: DanceStyle;
  bpm: number;
  musicGenre: MusicGenre;
  musicScale: MusicScale;
  musicVolume: number;
  headScale: number;
  showCrown: boolean;
  showFins: boolean;
  rosNodeMode: boolean;
  santaMode: boolean;
  instrumentMesh: boolean;
  instrumentWireframe: boolean;
  instrumentStyle: InstrumentStyle;
  wireframeOverlay: WireframeOverlayType;
  wireReliefMesh: boolean;
  mandelbulbShell: boolean;
  tuning432Hz: boolean;
  flowTouch: boolean;
  dragon9Clock: boolean;
  spectralExpression: SpectralExpression;
  divineApexLocked: boolean;
  cuckooNonce: number;
  apexNonce: number;
  faceSoundProfile: FaceSoundProfile;
  userSongName: string | null;
  userSongPlaying: boolean;
  stageDisplayMode: StageDisplayMode;
  explodeAmount: number;
  projectionIntensity: number;
  cameraPreset: CameraPreset;
  faceAbstraction: number;
  backgroundMask: boolean;
  isDancing: boolean;
  audioPlaying: boolean;
  safetyRisk: "high" | "medium" | "low" | "pending";
  concernCount: number;
  highConcernCount: number;
  ephemeralOnly: boolean;
  hasGuestSelfie: boolean;
  duetPartner: ShapeDateMatch | null;
  businessCard: BusinessCardProfile;
  activeJokeCount: number;
  glitchFx: boolean;
  stereoVr: boolean;
  vrEyeSep: number;
  vrConvergence: number;
  reactionNonce: number;
  reactionKind: "none" | "laugh" | "greet" | "anon" | "ros" | "bookface" | "cuckoo" | "apex";
}
