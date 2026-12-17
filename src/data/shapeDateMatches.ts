import type { ShapeDateMatch } from "../types/holo";

export interface SampleGuestPreset {
  id: string;
  label: string;
  caption: string;
  imageUrl: string;
  defaultAlias: string;
  hint: string;
}

export const SAMPLE_GUEST_PRESETS: SampleGuestPreset[] = [
  {
    id: "studio-designer",
    label: "Studio Guest",
    caption: "Media workspace with lanyard & screen",
    imageUrl: "/src/assets/images/sample_guest_studio_1797462247245.jpg",
    defaultAlias: "Sarah",
    hint: "Includes visible conference badge, computer monitor, and coworker in background.",
  },
  {
    id: "lounge-artist",
    label: "Lounge Guest",
    caption: "Night venue with sign & bystanders",
    imageUrl: "/src/assets/images/sample_guest_lounge_1797462247945.jpg",
    defaultAlias: "Maya",
    hint: "Includes venue signage and unconsented bystanders in the background.",
  },
];

export const SHAPEDATE_MATCHES: ShapeDateMatch[] = [
  {
    id: "match-kairo",
    name: "Kairo",
    archetype: "Solar Octa",
    geometryType: "octa",
    primaryColor: "#F59E0B",
    accentColor: "#38BDF8",
    danceStyle: "vogue",
    bpm: 118,
    compatibility: 94,
    bio: "Collects vintage synth modules and dances exclusively in crisp 8-sided rhythms.",
    cityTag: "2.4 km away · Live on Stage",
  },
  {
    id: "match-nova",
    name: "Nova",
    archetype: "Cobalt Icosa",
    geometryType: "icosa",
    primaryColor: "#06B6D4",
    accentColor: "#A78BFA",
    danceStyle: "pulse",
    bpm: 124,
    compatibility: 91,
    bio: "Architectural lighting nerd looking for a synchronized mid-air hologram duet.",
    cityTag: "4.1 km away · ShapeDate Verified",
  },
  {
    id: "match-tessa",
    name: "Tessa",
    archetype: "Kinetic Voxel",
    geometryType: "voxel",
    primaryColor: "#14B8A6",
    accentColor: "#FBBF24",
    danceStyle: "orbit",
    bpm: 112,
    compatibility: 88,
    bio: "Zero-storage privacy advocate. Prefers low-poly anonymity until coffee date #2.",
    cityTag: "1.8 km away · Privacy Shield On",
  },
  {
    id: "match-orion",
    name: "Orion",
    archetype: "Helix Torus",
    geometryType: "torus",
    primaryColor: "#38BDF8",
    accentColor: "#FB7185",
    danceStyle: "float",
    bpm: 104,
    compatibility: 86,
    bio: "Ambient percussionist orbiting in slow motion. Always down for rooftop projection sets.",
    cityTag: "5.7 km away · Chill Tempo",
  },
];
