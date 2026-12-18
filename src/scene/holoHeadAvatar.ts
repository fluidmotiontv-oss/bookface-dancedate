import * as THREE from "three";
import type {
  AudioSpectrumFrame,
  DanceStyle,
  FlowTouchZone,
  HoloGeometryType,
  InstrumentStyle,
  ShapeDateMatch,
  SpectralExpression,
  WireframeOverlayType,
} from "../types/holo";
import { createBookfaceWireRelief } from "./bookfaceWireRelief";
import { createDragon9ClockRig } from "./dragon9ClockRig";
import {
  buildMandelbulbGeometry,
  createMusicalFaceMesh,
} from "./musicalFaceMesh";
import { createSantaPortraitTexture } from "./selfieTextureProcessor";

export interface HoloHeadRig {
  group: THREE.Group;
  flowTouchCollider: THREE.Mesh;
  setGeometryType: (type: HoloGeometryType) => void;
  setSelfieTexture: (texture: THREE.Texture | null) => void;
  setReliefImageSource: (source: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement | null) => void;
  setSantaMode: (enabled: boolean) => void;
  setDuetPartner: (partner: ShapeDateMatch | null) => void;
  triggerFlowTouch: (worldPoint: THREE.Vector3, zone: FlowTouchZone) => void;
  triggerCuckoo: () => void;
  triggerDivineApex: () => void;
  update: (params: {
    elapsed: number;
    delta: number;
    kick: number;
    beatPhase: number;
    barPhase: number;
    spectrum: AudioSpectrumFrame;
    primaryColor: THREE.Color;
    accentColor: THREE.Color;
    danceStyle: DanceStyle;
    isDancing: boolean;
    explodeAmount: number;
    projectionIntensity: number;
    faceAbstraction: number;
    headScale: number;
    showCrown: boolean;
    showFins: boolean;
    rosNodeMode: boolean;
    instrumentMesh: boolean;
    instrumentWireframe: boolean;
    instrumentStyle: InstrumentStyle;
    wireframeOverlay: WireframeOverlayType;
    wireReliefMesh: boolean;
    mandelbulbShell: boolean;
    dragon9Clock: boolean;
    spectralExpression: SpectralExpression;
    divineApexLocked: boolean;
    glitchFx: boolean;
    reactionImpulse: number;
    reactionKind: "none" | "laugh" | "greet" | "anon" | "ros" | "bookface" | "cuckoo" | "apex";
  }) => void;
  dispose: () => void;
}

function createDefaultHoloPortraitTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#08121E";
  ctx.fillRect(0, 0, size, size);

  // Abstract geometric face blueprint prior to guest selfie ingestion
  const cx = size / 2;
  const cy = size / 2;

  const glow = ctx.createRadialGradient(cx, cy, 20, cx, cy, 210);
  glow.addColorStop(0, "rgba(56, 189, 248, 0.55)");
  glow.addColorStop(0.55, "rgba(6, 182, 212, 0.2)");
  glow.addColorStop(1, "rgba(7, 9, 15, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Faceted stylized mask contour
  ctx.strokeStyle = "rgba(186, 230, 253, 0.9)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 165);
  ctx.lineTo(cx + 125, cy - 85);
  ctx.lineTo(cx + 110, cy + 55);
  ctx.lineTo(cx, cy + 165);
  ctx.lineTo(cx - 110, cy + 55);
  ctx.lineTo(cx - 125, cy - 85);
  ctx.closePath();
  ctx.stroke();

  // Visor eyes
  ctx.fillStyle = "rgba(224, 242, 254, 0.95)";
  ctx.beginPath();
  ctx.moveTo(cx - 88, cy - 26);
  ctx.lineTo(cx - 22, cy - 36);
  ctx.lineTo(cx - 28, cy - 8);
  ctx.lineTo(cx - 80, cy - 8);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + 88, cy - 26);
  ctx.lineTo(cx + 22, cy - 36);
  ctx.lineTo(cx + 28, cy - 8);
  ctx.lineTo(cx + 80, cy - 8);
  ctx.closePath();
  ctx.fill();

  // Geometric nose & smile line
  ctx.strokeStyle = "rgba(125, 211, 252, 0.85)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 30);
  ctx.lineTo(cx + 14, cy + 28);
  ctx.lineTo(cx - 14, cy + 28);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - 56, cy + 72);
  ctx.quadraticCurveTo(cx, cy + 106, cx + 56, cy + 72);
  ctx.stroke();

  // Scanline texture overlay
  ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
  for (let y = 0; y < size; y += 6) {
    ctx.fillRect(0, y, size, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildOuterCageGeometry(type: HoloGeometryType): THREE.BufferGeometry {
  switch (type) {
    case "octa":
      return new THREE.OctahedronGeometry(0.92, 1);
    case "voxel":
      return new THREE.BoxGeometry(1.36, 1.48, 1.32, 2, 2, 2);
    case "torus":
      return new THREE.TorusKnotGeometry(0.68, 0.16, 84, 14, 2, 3);
    case "mandelbulb":
      return buildMandelbulbGeometry(0.92, 3);
    case "icosa":
    default:
      return new THREE.IcosahedronGeometry(0.9, 1);
  }
}

function buildDuetGeometry(type: HoloGeometryType): THREE.BufferGeometry {
  switch (type) {
    case "octa":
      return new THREE.OctahedronGeometry(0.42, 0);
    case "voxel":
      return new THREE.BoxGeometry(0.58, 0.62, 0.58);
    case "torus":
      return new THREE.TorusGeometry(0.32, 0.12, 14, 32);
    case "mandelbulb":
      return buildMandelbulbGeometry(0.42, 2);
    case "icosa":
    default:
      return new THREE.IcosahedronGeometry(0.42, 0);
  }
}

/**
 * Composite 11-part Dancing Geometric Holohead Avatar:
 * - Curved volumetric guest-selfie hologram portrait core with custom GLSL scanline/Fresnel/anonymizer shader
 * - Switchable outer geometric facet cage + glowing wireframe edges
 * - Orbiting geometric crown halo shards
 * - Articulated left/right audio-reactive prism ear fins
 * - Floating geometric neck collar & shoulder chevrons
 * - Optional ShapeDate Duet Partner holohead orbiting in synced rhythm
 */
export function createHoloHeadAvatar(): HoloHeadRig {
  const group = new THREE.Group();
  group.name = "Dancing_Geometric_Holohead";
  group.position.set(0, 2.22, 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const headPivot = new THREE.Group();
  group.add(headPivot);

  // 1. Default procedural texture + Santa Musical Face texture
  const defaultTex = createDefaultHoloPortraitTexture();
  const santaTex = createSantaPortraitTexture(4);
  disposables.push(defaultTex, santaTex);

  // 2. Curved Holographic Portrait Core (front-facing curved shield + subtle relief displacement + FlowTouch wave)
  const portraitGeo = new THREE.SphereGeometry(0.68, 48, 48, -Math.PI * 0.44, Math.PI * 0.88, Math.PI * 0.16, Math.PI * 0.68);
  portraitGeo.rotateY(Math.PI * 0.5); // Face +Z directly toward the viewer

  const portraitShader = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: defaultTex },
      uTime: { value: 0 },
      uKick: { value: 0 },
      uAudioEnergy: { value: 0 },
      uTouchPos: { value: new THREE.Vector3(0, 0, 0.68) },
      uTouchImpulse: { value: 0 },
      uPrimaryColor: { value: new THREE.Color("#06B6D4") },
      uAccentColor: { value: new THREE.Color("#F59E0B") },
      uIntensity: { value: 1.0 },
      uAbstraction: { value: 0.15 },
      uHasSelfie: { value: 0.0 },
      uGlitchFx: { value: 0.0 },
    },
    vertexShader: `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uKick;
      uniform float uAudioEnergy;
      uniform vec3 uTouchPos;
      uniform float uTouchImpulse;
      uniform float uAbstraction;
      uniform float uGlitchFx;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying float vTouchGlow;

      void main() {
        vUv = uv;
        vec4 tex = texture2D(uMap, uv);
        float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));

        // Audio-reactive micro-macro harmonic wave + FlowTouch surface ripple
        float touchDist = distance(position, uTouchPos);
        float touchWave = sin(touchDist * 24.0 - uTime * 18.0) * exp(-touchDist * 3.8) * uTouchImpulse;
        vTouchGlow = exp(-touchDist * 4.5) * uTouchImpulse;

        float musicWave = sin(position.y * 14.0 + uTime * 8.0) * uAudioEnergy * 0.024;
        vec3 displaced = position + normal * (lum * 0.11 * (1.0 - uAbstraction * 0.5) + uKick * 0.025 + musicWave + touchWave * 0.075);
        float burst = step(0.72, fract(sin(floor(uTime * 12.0) * 12.9898) * 43758.5453));
        float bandJitter = sin(position.y * 34.0 + uTime * 28.0) * 0.042 * burst * uGlitchFx;
        displaced.x += bandJitter;

        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uKick;
      uniform float uAudioEnergy;
      uniform vec3 uPrimaryColor;
      uniform vec3 uAccentColor;
      uniform float uIntensity;
      uniform float uAbstraction;
      uniform float uHasSelfie;
      uniform float uGlitchFx;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying float vTouchGlow;

      float randHash(float x) {
        return fract(sin(x * 91.3458) * 47453.5453);
      }

      void main() {
        // Privacy Anonymizer: smoothly quantize UVs into geometric mosaic cells as uAbstraction increases
        float gridRes = mix(240.0, 14.0, clamp(uAbstraction, 0.0, 1.0));
        vec2 sampleUv = uAbstraction > 0.05 ? (floor(vUv * gridRes) + 0.5) / gridRes : vUv;

        // Horizontal glitch band slicing when uGlitchFx is toggled on
        float rowSlice = floor(vUv.y * 26.0);
        float timeBucket = floor(uTime * 14.0);
        float tearMask = step(0.82, randHash(rowSlice + timeBucket * 7.13)) * uGlitchFx;
        float tearOffset = (randHash(rowSlice * 3.1 + timeBucket) - 0.5) * 0.14 * tearMask;
        sampleUv.x = clamp(sampleUv.x + tearOffset, 0.0, 1.0);

        // Chromatic aberration (subtle base vs pronounced RGB split when uGlitchFx is active)
        vec2 radial = (sampleUv - 0.5);
        float baseShift = 0.002 + uKick * 0.003;
        float fxShift = (0.022 + length(radial) * 0.032 + tearMask * 0.028) * uGlitchFx;
        float shiftX = baseShift + fxShift;
        float shiftY = fxShift * 0.35 * sin(uTime * 9.0 + vUv.y * 16.0);

        float r = texture2D(uMap, clamp(sampleUv + vec2(shiftX, shiftY), 0.0, 1.0)).r;
        float g = texture2D(uMap, sampleUv).g;
        float b = texture2D(uMap, clamp(sampleUv - vec2(shiftX, shiftY), 0.0, 1.0)).b;
        vec3 rawRgb = vec3(r, g, b);

        float lum = dot(rawRgb, vec3(0.299, 0.587, 0.114));

        // Blend true portrait tones into luminous holographic palette (higher abstraction = purer geometric hologram)
        vec3 holoTinted = mix(uPrimaryColor * 0.35, mix(uPrimaryColor, vec3(0.95, 0.99, 1.0), 0.55), smoothstep(0.08, 0.92, lum));
        vec3 portraitColor = mix(rawRgb * 1.08, holoTinted, mix(0.42, 0.92, uAbstraction));

        // Boost chromatic edge fringes when uGlitchFx is active
        vec3 chromaBoost = vec3(r - g, 0.0, b - g) * (1.15 * uGlitchFx);
        portraitColor += chromaBoost;

        // Add subtle faceted diamond shimmer when anonymized
        float cellGrid = abs(fract(vUv.x * gridRes) - 0.5) + abs(fract(vUv.y * gridRes) - 0.5);
        float cellEdge = smoothstep(0.68, 0.85, cellGrid) * uAbstraction * 0.55;

        // Horizontal holographic scanlines + stronger glitch scan bars when active
        float scanFreq = mix(190.0, 310.0, uGlitchFx);
        float scanDepth = mix(0.12, 0.36, uGlitchFx);
        float scanline = (1.0 - scanDepth) + scanDepth * sin(vUv.y * scanFreq - uTime * mix(8.0, 20.0, uGlitchFx));
        float sweep = exp(-pow((vUv.y - fract(uTime * mix(0.28, 0.72, uGlitchFx))) * 12.0, 2.0)) * mix(0.32, 0.58, uGlitchFx);

        // Fresnel edge luminance
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(1.0 - max(0.0, dot(viewDir, vNormal)), 2.4);

        // Soft oval portrait mask so edges blend seamlessly into the 3D geometric head
        vec2 centered = (vUv - 0.5) * vec2(2.05, 1.95);
        float ovalDist = length(centered);
        float ovalMask = 1.0 - smoothstep(0.76, 0.99, ovalDist);

        vec3 finalRgb = (portraitColor * scanline) + (uPrimaryColor * (fresnel * 0.85 + sweep)) + (uAccentColor * (cellEdge + tearMask * 0.35 + vTouchGlow * 0.95));
        finalRgb *= (0.95 + uKick * 0.18 + uAudioEnergy * 0.16) * uIntensity;

        float alpha = ovalMask * (0.86 + fresnel * 0.14);
        if (alpha < 0.02) discard;

        gl_FragColor = vec4(finalRgb, clamp(alpha, 0.0, 0.98));
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: true,
  });
  disposables.push(portraitGeo, portraitShader);
  const portraitMesh = new THREE.Mesh(portraitGeo, portraitShader);
  portraitMesh.position.z = 0.04;
  headPivot.add(portraitMesh);

  // 3. Inner Luminous Geometric Core Shell (behind portrait so 360-degree orbit looks sculpted from all sides)
  const backCoreGeo = new THREE.IcosahedronGeometry(0.64, 2);
  const backCoreMat = new THREE.MeshStandardMaterial({
    color: 0x0e2a3a,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.42,
    metalness: 0.72,
    roughness: 0.26,
    transparent: true,
    opacity: 0.55,
    flatShading: true,
  });
  disposables.push(backCoreGeo, backCoreMat);
  const backCoreMesh = new THREE.Mesh(backCoreGeo, backCoreMat);
  backCoreMesh.position.z = -0.04;
  headPivot.add(backCoreMesh);

  // 4 & 5. Outer Morphable Geometric Facet Cage + Crisp Glowing Wireframe Edges
  let currentGeoType: HoloGeometryType = "icosa";
  let cageGeo = buildOuterCageGeometry(currentGeoType);
  const cageMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.22,
    metalness: 0.65,
    roughness: 0.18,
    transparent: true,
    opacity: 0.14,
    flatShading: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cageMesh = new THREE.Mesh(cageGeo, cageMat);
  cageMesh.renderOrder = 4;
  headPivot.add(cageMesh);

  let edgesGeo: THREE.BufferGeometry = new THREE.EdgesGeometry(cageGeo, 12);
  const edgesMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
  });
  const cageEdges = new THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>(edgesGeo, edgesMat);
  cageEdges.renderOrder = 5;
  headPivot.add(cageEdges);
  disposables.push(cageMat, edgesMat);

  // 6. Audio-Reactive Geometric Crown Halo (6 floating beveled octahedron shards)
  const crownGroup = new THREE.Group();
  crownGroup.position.y = 0.96;
  headPivot.add(crownGroup);

  const shardGeo = new THREE.OctahedronGeometry(0.11, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.95,
    metalness: 0.85,
    roughness: 0.16,
    flatShading: true,
  });
  disposables.push(shardGeo, shardMat);

  const crownShards: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const shard = new THREE.Mesh(shardGeo, shardMat);
    shard.position.set(Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56);
    shard.scale.set(0.7, 1.55, 0.7);
    crownGroup.add(shard);
    crownShards.push(shard);
  }

  // 7 & 8. Articulated Left & Right Geometric Ear-Prism Fins
  const finShape = new THREE.Shape();
  finShape.moveTo(0, -0.32);
  finShape.lineTo(0.24, -0.1);
  finShape.lineTo(0.16, 0.34);
  finShape.lineTo(-0.04, 0.22);
  finShape.closePath();

  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.58,
    metalness: 0.82,
    roughness: 0.22,
    transparent: true,
    opacity: 0.78,
  });
  disposables.push(finGeo, finMat);

  const leftFin = new THREE.Mesh(finGeo, finMat);
  leftFin.position.set(-0.98, 0.04, 0);
  leftFin.rotation.y = Math.PI;
  headPivot.add(leftFin);

  const rightFin = new THREE.Mesh(finGeo, finMat);
  rightFin.position.set(0.98, 0.04, 0);
  headPivot.add(rightFin);

  // 9 & 10. Floating Geometric Neck Collar & Articulated Shoulder Chevron Rig
  const shouldersGroup = new THREE.Group();
  shouldersGroup.position.set(0, -1.04, 0);
  group.add(shouldersGroup);

  const neckRingGeo = new THREE.TorusGeometry(0.42, 0.025, 12, 36);
  neckRingGeo.rotateX(Math.PI / 2);
  const neckRingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.25,
    metalness: 0.9,
    roughness: 0.16,
  });
  disposables.push(neckRingGeo, neckRingMat);
  const neckRing = new THREE.Mesh(neckRingGeo, neckRingMat);
  neckRing.position.y = 0.12;
  shouldersGroup.add(neckRing);

  const shoulderArcGeo = new THREE.TorusGeometry(0.84, 0.04, 8, 6, Math.PI * 0.78);
  shoulderArcGeo.rotateX(Math.PI / 2);
  shoulderArcGeo.rotateZ(Math.PI * 0.11);
  const shoulderArc = new THREE.Mesh(shoulderArcGeo, finMat);
  shoulderArc.position.y = -0.14;
  shouldersGroup.add(shoulderArc);
  disposables.push(shoulderArcGeo);

  // 11. ShapeDate Duet Partner Orbiting Holohead
  const duetGroup = new THREE.Group();
  duetGroup.visible = false;
  group.add(duetGroup);

  let duetCoreGeo: THREE.BufferGeometry = buildDuetGeometry("octa");
  const duetCoreMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    metalness: 0.78,
    roughness: 0.22,
    flatShading: true,
    transparent: true,
    opacity: 0.75,
  });
  const duetCoreMesh = new THREE.Mesh(duetCoreGeo, duetCoreMat);
  duetGroup.add(duetCoreMesh);

  let duetEdgeGeo = new THREE.EdgesGeometry(duetCoreGeo, 10);
  const duetEdgeMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.9,
  });
  const duetEdgeLines = new THREE.LineSegments(duetEdgeGeo, duetEdgeMat);
  duetEdgeLines.scale.setScalar(1.16);
  duetGroup.add(duetEdgeLines);

  const duetRingGeo = new THREE.TorusGeometry(0.56, 0.016, 10, 32);
  duetRingGeo.rotateX(Math.PI / 2.6);
  const duetRingMesh = new THREE.Mesh(duetRingGeo, shardMat);
  duetGroup.add(duetRingMesh);
  disposables.push(duetCoreMat, duetEdgeMat, duetRingGeo);

  // 12. ROS2D2X*610NE Orbital Robotics Gimbal Rings (toggleable)
  const rosGimbalGroup = new THREE.Group();
  rosGimbalGroup.visible = false;
  headPivot.add(rosGimbalGroup);

  const rosOuterRingGeo = new THREE.TorusGeometry(1.18, 0.018, 12, 64);
  const rosInnerRingGeo = new THREE.TorusGeometry(1.04, 0.014, 10, 48);
  const rosNodeGeo = new THREE.OctahedronGeometry(0.065, 0);
  const rosMetalMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.48,
    metalness: 0.92,
    roughness: 0.16,
  });
  const rosBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    metalness: 0.6,
    roughness: 0.2,
  });
  disposables.push(rosOuterRingGeo, rosInnerRingGeo, rosNodeGeo, rosMetalMat, rosBeaconMat);

  const rosOuterRing = new THREE.Mesh(rosOuterRingGeo, rosMetalMat);
  const rosInnerRing = new THREE.Mesh(rosInnerRingGeo, rosMetalMat);
  rosInnerRing.rotation.x = Math.PI / 2.2;
  rosGimbalGroup.add(rosOuterRing, rosInnerRing);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const beacon = new THREE.Mesh(rosNodeGeo, rosBeaconMat);
    beacon.position.set(Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0);
    rosOuterRing.add(beacon);
  }

  // 13. Musical Instrument Face Mesh + Superimposed 3D Wireframe Objects + FlowTouch
  const musicalFace = createMusicalFaceMesh();
  headPivot.add(musicalFace.group);

  // 14. Dragon 9 Cuckoo Clockface (54m Hours & 18m Apex Facial Spatial Divine)
  const dragon9ClockRig = createDragon9ClockRig();
  headPivot.add(dragon9ClockRig.group);

  // 15. Low-Poly 28x34 Wireframe Luminance Relief Face + 6 Orbiting 432 Hz Harmonic Nodes
  const wireRelief = createBookfaceWireRelief();
  headPivot.add(wireRelief.group);

  let activePartner: ShapeDateMatch | null = null;
  let activeSelfieTex: THREE.Texture | null = null;
  let activeReliefSource: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement | null = null;
  let isSantaMode = false;
  let currentExplode = 0;
  let currentHeadScale = 1;
  let currentGlitchFx = 0;
  let flowTouchShaderImpulse = 0;
  const _localTouchPt = new THREE.Vector3();

  const refreshPortraitTexture = () => {
    if (isSantaMode) {
      portraitShader.uniforms.uMap.value = santaTex;
      portraitShader.uniforms.uHasSelfie.value = 1.0;
      wireRelief.applySourceToRelief(santaTex.image as HTMLCanvasElement);
    } else if (activeSelfieTex) {
      portraitShader.uniforms.uMap.value = activeSelfieTex;
      portraitShader.uniforms.uHasSelfie.value = 1.0;
      wireRelief.applySourceToRelief(activeReliefSource);
    } else {
      portraitShader.uniforms.uMap.value = defaultTex;
      portraitShader.uniforms.uHasSelfie.value = 0.0;
      wireRelief.applySourceToRelief(null);
    }
  };

  return {
    group,
    flowTouchCollider: musicalFace.touchCollider,
    setGeometryType: (type: HoloGeometryType) => {
      if (type === currentGeoType) return;
      currentGeoType = type;

      const nextCageGeo = buildOuterCageGeometry(type);
      const nextEdgesGeo =
        type === "mandelbulb"
          ? new THREE.WireframeGeometry(nextCageGeo)
          : new THREE.EdgesGeometry(nextCageGeo, 12);

      cageMesh.geometry.dispose();
      cageEdges.geometry.dispose();
      cageMesh.geometry = nextCageGeo;
      cageEdges.geometry = nextEdgesGeo;
      cageGeo = nextCageGeo;
      edgesGeo = nextEdgesGeo;
    },
    setSelfieTexture: (texture: THREE.Texture | null) => {
      activeSelfieTex = texture;
      refreshPortraitTexture();
    },
    setReliefImageSource: (source) => {
      activeReliefSource = source;
      if (!isSantaMode) {
        wireRelief.applySourceToRelief(source);
      }
    },
    setSantaMode: (enabled: boolean) => {
      if (isSantaMode === enabled) return;
      isSantaMode = enabled;
      refreshPortraitTexture();
    },
    triggerFlowTouch: (worldPoint: THREE.Vector3, zone: FlowTouchZone) => {
      _localTouchPt.copy(worldPoint);
      headPivot.worldToLocal(_localTouchPt);
      portraitShader.uniforms.uTouchPos.value.copy(_localTouchPt);
      flowTouchShaderImpulse = 1.0;
      musicalFace.triggerTouchRipple(_localTouchPt, zone);
      wireRelief.triggerTouchPulse();
    },
    triggerCuckoo: () => {
      dragon9ClockRig.triggerCuckoo();
    },
    triggerDivineApex: () => {
      dragon9ClockRig.triggerDivineApex();
    },
    setDuetPartner: (partner: ShapeDateMatch | null) => {
      activePartner = partner;
      if (!partner) {
        duetGroup.visible = false;
        return;
      }
      duetGroup.visible = true;
      duetCoreMat.color.set(partner.primaryColor);
      duetCoreMat.emissive.set(partner.primaryColor);
      duetEdgeMat.color.set(partner.accentColor);

      const nextGeo = buildDuetGeometry(partner.geometryType);
      const nextEdge = new THREE.EdgesGeometry(nextGeo, 10);
      duetCoreMesh.geometry.dispose();
      duetEdgeLines.geometry.dispose();
      duetCoreMesh.geometry = nextGeo;
      duetEdgeLines.geometry = nextEdge;
      duetCoreGeo = nextGeo;
      duetEdgeGeo = nextEdge;
    },
    update: ({
      elapsed,
      delta,
      kick,
      beatPhase,
      barPhase,
      spectrum,
      primaryColor,
      accentColor,
      danceStyle,
      isDancing,
      explodeAmount,
      projectionIntensity,
      faceAbstraction,
      headScale,
      showCrown,
      showFins,
      rosNodeMode,
      instrumentMesh,
      instrumentWireframe,
      instrumentStyle,
      wireframeOverlay,
      wireReliefMesh,
      mandelbulbShell,
      dragon9Clock,
      spectralExpression,
      divineApexLocked,
      glitchFx,
      reactionImpulse,
      reactionKind,
    }) => {
      // Smoothly damp explode separation, head scale, glitch FX & FlowTouch shader wave
      currentExplode = THREE.MathUtils.damp(currentExplode, explodeAmount, 6, delta);
      currentHeadScale = THREE.MathUtils.damp(currentHeadScale, headScale, 7, delta);
      currentGlitchFx = THREE.MathUtils.damp(currentGlitchFx, glitchFx ? 1.0 : 0.0, 9, delta);
      flowTouchShaderImpulse = Math.max(0, flowTouchShaderImpulse - delta * 2.2);
      headPivot.scale.setScalar(currentHeadScale);

      crownGroup.visible = showCrown && wireframeOverlay !== "santa_cap" && !dragon9Clock;
      leftFin.visible = showFins;
      rightFin.visible = showFins;
      rosGimbalGroup.visible = rosNodeMode;

      const reactiveKick = Math.max(isDancing ? kick : 0, spectrum.bass * 1.15);

      // Update 28x34 BookFace Wireframe Relief, Mandelbulb Shader Shell & 6 Orbiting 432 Hz Harmonic Nodes
      wireRelief.update({
        elapsed,
        delta,
        spectrum,
        visible: wireReliefMesh,
        showMandelbulbShell: mandelbulbShell,
        explodeAmount: currentExplode,
      });

      // Update Dragon 9 54-Minute Cuckoo Clockface & 18m Apex Divine rig first
      dragon9ClockRig.update({
        elapsed,
        delta,
        spectrum,
        primaryColor,
        accentColor,
        visible: dragon9Clock,
        divineApexLocked,
        explodeAmount: currentExplode,
      });

      const apexIntensity = dragon9ClockRig.getApexIntensity();
      const cuckooIntensity = dragon9ClockRig.getCuckooIntensity();

      // Update shader uniforms & emissive materials
      portraitShader.uniforms.uTime.value = elapsed;
      portraitShader.uniforms.uKick.value = reactiveKick + reactionImpulse * 0.45 + apexIntensity * 0.2;
      portraitShader.uniforms.uAudioEnergy.value = spectrum.energy + apexIntensity * 0.35;
      portraitShader.uniforms.uTouchImpulse.value = flowTouchShaderImpulse;
      portraitShader.uniforms.uPrimaryColor.value.copy(primaryColor);
      portraitShader.uniforms.uAccentColor.value.copy(accentColor);
      portraitShader.uniforms.uIntensity.value = projectionIntensity + apexIntensity * 0.18;
      portraitShader.uniforms.uAbstraction.value = faceAbstraction;
      portraitShader.uniforms.uGlitchFx.value = currentGlitchFx;

      musicalFace.update({
        elapsed,
        delta,
        spectrum,
        primaryColor,
        accentColor,
        instrumentMesh,
        instrumentWireframe,
        instrumentStyle,
        wireframeOverlay,
        spectralExpression,
        apexIntensity,
        cuckooIntensity,
        explodeAmount: currentExplode,
      });

      backCoreMat.emissive.copy(primaryColor);
      cageMat.color.copy(primaryColor);
      cageMat.emissive.copy(primaryColor);
      edgesMat.color.copy(primaryColor);
      finMat.color.copy(primaryColor);
      finMat.emissive.copy(primaryColor);
      neckRingMat.color.copy(primaryColor);
      neckRingMat.emissive.copy(primaryColor);
      shardMat.color.copy(accentColor);
      shardMat.emissive.copy(accentColor);
      rosMetalMat.emissive.copy(primaryColor);
      rosBeaconMat.color.copy(accentColor);
      rosBeaconMat.emissive.copy(accentColor);

      // Exploded structural separation + live FFT music morphing
      const cageScale = 1.0 + currentExplode * 0.42 + reactiveKick * 0.08 + spectrum.mid * 0.05;
      cageMesh.scale.setScalar(cageScale);
      cageEdges.scale.setScalar(cageScale * 1.015);

      const finSpread = 0.98 + currentExplode * 0.55 + reactiveKick * 0.14;
      leftFin.position.x = -finSpread;
      rightFin.position.x = finSpread;
      crownGroup.position.y = 0.96 + currentExplode * 0.48 + reactiveKick * 0.09;
      shouldersGroup.position.y = -1.04 - currentExplode * 0.34;

      // Dance choreography kinematics + live social/laugh/bookface reactions
      const t = elapsed;
      const danceAmp = isDancing ? 1 : 0.14;
      let targetPosY = 2.22;
      let targetRotX = 0;
      let targetRotY = 0;
      let targetRotZ = 0;

      if (danceStyle === "pulse") {
        targetPosY = 2.22 + reactiveKick * 0.24 * danceAmp + Math.sin(t * 2.2) * 0.06;
        targetRotY = Math.sin(barPhase * Math.PI * 2) * 0.32 * danceAmp;
        targetRotZ = Math.sin(barPhase * Math.PI * 4) * 0.14 * danceAmp;
        targetRotX = -reactiveKick * 0.12 * danceAmp;
      } else if (danceStyle === "orbit") {
        targetPosY = 2.24 + Math.sin(t * 3.1) * 0.16 * danceAmp + spectrum.bass * 0.14;
        targetRotY = Math.sin(t * 1.4) * 0.55 * danceAmp;
        targetRotZ = Math.cos(t * 2.4) * 0.16 * danceAmp;
        targetRotX = Math.sin(t * 2.0) * 0.1 * danceAmp;
      } else if (danceStyle === "vogue") {
        const snap = Math.tanh(Math.sin(barPhase * Math.PI * 2) * 3.2);
        targetPosY = 2.24 + reactiveKick * 0.18 * danceAmp;
        targetRotY = snap * 0.42 * danceAmp;
        targetRotZ = -snap * 0.2 * danceAmp;
        targetRotX = Math.cos(beatPhase * Math.PI * 2) * 0.09 * danceAmp;
      } else {
        targetPosY = 2.3 + Math.sin(t * 1.35) * 0.22 * danceAmp + spectrum.energy * 0.14;
        targetRotY = Math.sin(t * 0.85) * 0.28 * danceAmp;
        targetRotZ = Math.sin(t * 0.65) * 0.1 * danceAmp;
        targetRotX = Math.cos(t * 0.9) * 0.08 * danceAmp;
      }

      if (reactionImpulse > 0.01) {
        if (reactionKind === "laugh") {
          targetPosY += Math.abs(Math.sin(t * 18.0)) * 0.22 * reactionImpulse;
          targetRotX -= Math.sin(t * 16.0) * 0.22 * reactionImpulse;
        } else if (reactionKind === "greet") {
          targetRotZ += Math.sin(t * 10.0) * 0.28 * reactionImpulse;
          targetRotY += Math.sin(t * 6.0) * 0.24 * reactionImpulse;
        } else if (reactionKind === "anon") {
          targetRotY += reactionImpulse * 0.35;
        } else if (reactionKind === "ros") {
          targetRotZ += Math.cos(t * 12.0) * 0.18 * reactionImpulse;
        } else if (reactionKind === "bookface") {
          targetPosY += Math.sin(t * 14.0) * 0.18 * reactionImpulse;
          targetRotY += Math.sin(t * 8.0) * 0.38 * reactionImpulse;
        } else if (reactionKind === "cuckoo") {
          targetRotZ += Math.sin(t * 16.0) * 0.24 * reactionImpulse;
          targetPosY += Math.abs(Math.sin(t * 12.0)) * 0.16 * reactionImpulse;
        } else if (reactionKind === "apex") {
          targetPosY += 0.26 * reactionImpulse;
          targetRotX -= 0.14 * reactionImpulse;
        }
      }

      // Subtle serene spatial elevation during 18-minute Apex Divine alignment
      targetPosY += apexIntensity * 0.14;

      group.position.y = THREE.MathUtils.damp(group.position.y, targetPosY, 8, delta);
      headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, targetRotX, 8, delta);
      headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, targetRotY, 8, delta);
      headPivot.rotation.z = THREE.MathUtils.damp(headPivot.rotation.z, targetRotZ, 8, delta);

      // Counter-rotating cage, crown halo, ROS gimbal, and shoulder collar
      cageMesh.rotation.y = t * (isDancing ? 0.55 + spectrum.treble * 0.6 : 0.15);
      cageEdges.rotation.y = cageMesh.rotation.y;
      cageMesh.rotation.x = Math.sin(t * 0.7) * 0.12;
      cageEdges.rotation.x = cageMesh.rotation.x;

      if (rosNodeMode) {
        rosOuterRing.rotation.z = t * (0.9 + reactionImpulse * 2.5);
        rosOuterRing.rotation.y = Math.sin(t * 0.8) * 0.45;
        rosInnerRing.rotation.y = -t * (1.25 + reactionImpulse * 2.8);
      }

      crownGroup.rotation.y = -t * (isDancing ? 1.15 + spectrum.treble * 0.8 : 0.3) - reactionImpulse * 3.0;
      for (let i = 0; i < crownShards.length; i++) {
        const shard = crownShards[i];
        shard.position.y = Math.sin(t * 3.5 + i * 1.05) * 0.08 * danceAmp + spectrum.bands[i] * 0.12;
        shard.rotation.y = t * 1.6 + i;
      }

      leftFin.rotation.z = Math.sin(t * 4.0) * 0.16 * danceAmp + reactiveKick * 0.18 * danceAmp;
      rightFin.rotation.z = -leftFin.rotation.z;
      shouldersGroup.rotation.y = -headPivot.rotation.y * 0.65;
      neckRing.rotation.z = t * 0.6;

      // ShapeDate Duet Partner choreography
      if (activePartner && duetGroup.visible) {
        const orbitAngle = t * 0.75 + 0.5;
        duetGroup.position.set(
          Math.cos(orbitAngle) * 1.65,
          0.18 + Math.sin(t * 2.8) * 0.18 + reactiveKick * 0.16,
          Math.sin(orbitAngle) * 1.1 - 0.15
        );
        duetCoreMesh.rotation.y = -t * 1.2;
        duetCoreMesh.rotation.x = Math.sin(t * 1.6) * 0.25;
        duetEdgeLines.rotation.copy(duetCoreMesh.rotation);
        duetRingMesh.rotation.z = t * 1.8;
      }
    },
    dispose: () => {
      wireRelief.dispose();
      dragon9ClockRig.dispose();
      musicalFace.dispose();
      cageGeo.dispose();
      edgesGeo.dispose();
      duetCoreGeo.dispose();
      duetEdgeGeo.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
