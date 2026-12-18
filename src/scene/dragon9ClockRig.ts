import * as THREE from "three";
import type { AudioSpectrumFrame } from "../types/holo";

export interface Dragon9TimeSnapshot {
  d9Hour: number; // 1..9 repeating Dragon 9 cycle (also continuous index)
  d9HourTotal: number;
  d9Minute: number; // 0..53 (54-minute hour!)
  d9Second: number; // 0..59
  d9MinuteFloat: number; // 0..54 continuous
  apexTrine: 1 | 2 | 3; // 0-18, 18-36, 36-54
  minutesToApex: number;
  secondsToApex: number;
  apexProximity: number; // 0..1 (peaks to 1 at 0m, 18m, 36m apexes)
  isExactApex: boolean;
  formattedTime: string;
  formattedApexCountdown: string;
}

/**
 * Computes Dragon 9 Temporal Coordinates:
 * - 54-minute hours (54 × 60 = 3,240 seconds per Dragon 9 Hour)
 * - 18-minute Sacred Apex Trines (0m, 18m, 36m — dividing each 54m hour into 3 equal trines)
 */
export function computeDragon9Time(date: Date = new Date()): Dragon9TimeSnapshot {
  const secOfDay =
    date.getHours() * 3600 +
    date.getMinutes() * 60 +
    date.getSeconds() +
    date.getMilliseconds() / 1000;

  const totalMinutes = secOfDay / 60;
  const d9HourTotal = Math.floor(totalMinutes / 54);
  const d9Hour = (d9HourTotal % 9) + 1;
  const d9MinuteFloat = totalMinutes % 54;
  const d9Minute = Math.floor(d9MinuteFloat);
  const d9Second = Math.floor(secOfDay % 60);

  const secInApex = (d9MinuteFloat % 18) * 60;
  const secRemaining = Math.max(0, 18 * 60 - secInApex);
  const minutesToApex = Math.floor(secRemaining / 60);
  const secondsToApex = Math.floor(secRemaining % 60);

  const apexTrine: 1 | 2 | 3 = d9Minute < 18 ? 1 : d9Minute < 36 ? 2 : 3;

  // Smooth Gaussian-style bloom within 60 seconds of an 18-minute Apex
  const distFromApexSec = Math.min(secInApex, secRemaining);
  const apexProximity = Math.exp(-Math.pow(distFromApexSec / 35, 2));
  const isExactApex = secInApex < 12;

  const pad = (n: number) => String(n).padStart(2, "0");
  const formattedTime = `D9·${d9Hour} ${pad(d9Minute)}:${pad(d9Second)} /54`;
  const formattedApexCountdown = `${pad(minutesToApex)}:${pad(secondsToApex)}`;

  return {
    d9Hour,
    d9HourTotal,
    d9Minute,
    d9Second,
    d9MinuteFloat,
    apexTrine,
    minutesToApex,
    secondsToApex,
    apexProximity,
    isExactApex,
    formattedTime,
    formattedApexCountdown,
  };
}

export interface Dragon9ClockRig {
  group: THREE.Group;
  triggerCuckoo: () => void;
  triggerDivineApex: () => void;
  getApexIntensity: () => number;
  getCuckooIntensity: () => number;
  update: (params: {
    elapsed: number;
    delta: number;
    spectrum: AudioSpectrumFrame;
    primaryColor: THREE.Color;
    accentColor: THREE.Color;
    visible: boolean;
    divineApexLocked: boolean;
    explodeAmount: number;
  }) => void;
  dispose: () => void;
}

/**
 * Procedural 3D Dragon 9 Cuckoo Clockface + 54-Minute Dial + 18-Minute Apex "Facial Spatial Divine" Rig:
 * - 54 radial clockface ticks (3 golden 18-minute Apex pillars at 12, 4, 8 o'clock + 9 major divisions)
 * - Live 54-minute holographic blade hand, Dragon 9 hour hand, and spectral seconds sweep
 * - Articulated 3D Dragon-Cuckoo Chalet Portal Doors + popping mechanical wireframe Dragon-Bird with flapping wings
 * - 18-Minute Apex "Facial Spatial Divine" Sacred Trine & Phi-Ratio golden wireframe alignment halo
 */
export function createDragon9ClockRig(): Dragon9ClockRig {
  const group = new THREE.Group();
  group.name = "Dragon9_Cuckoo_Clockface_54m";
  group.visible = false;

  const disposables: Array<{ dispose: () => void }> = [];

  // Shared materials
  const dialRingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.65,
    metalness: 0.88,
    roughness: 0.18,
    transparent: true,
    opacity: 0.86,
  });
  const goldDivineMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.05,
    metalness: 0.9,
    roughness: 0.15,
    transparent: true,
    opacity: 0.92,
  });
  const cuckooCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 0.85,
    metalness: 0.78,
    roughness: 0.22,
    flatShading: true,
  });
  const divineWireMat = new THREE.LineBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.72,
  });
  const cyanWireMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
  });
  disposables.push(dialRingMat, goldDivineMat, cuckooCrimsonMat, divineWireMat, cyanWireMat);

  // =========================================================================
  // 1. 54-MINUTE CLOCKFACE RING + 54 RADIAL SPECTRAL TICKS (18m APEX PILLARS)
  // =========================================================================
  const dialGroup = new THREE.Group();
  dialGroup.position.set(0, 0, 0.36);
  group.add(dialGroup);

  const outerRimGeo = new THREE.TorusGeometry(1.06, 0.018, 10, 54);
  const innerRimGeo = new THREE.TorusGeometry(0.94, 0.01, 8, 54);
  const outerRimWire = new THREE.WireframeGeometry(outerRimGeo);
  disposables.push(outerRimGeo, innerRimGeo, outerRimWire);

  dialGroup.add(
    new THREE.Mesh(outerRimGeo, dialRingMat),
    new THREE.LineSegments(outerRimWire, cyanWireMat),
    new THREE.Mesh(innerRimGeo, goldDivineMat)
  );

  // 54 Tick Markers around the 54-minute Dragon 9 Clockface
  const minorTickGeo = new THREE.BoxGeometry(0.014, 0.075, 0.018);
  const majorTickGeo = new THREE.BoxGeometry(0.024, 0.135, 0.026);
  const apexPillarGeo = new THREE.OctahedronGeometry(0.062, 0);
  disposables.push(minorTickGeo, majorTickGeo, apexPillarGeo);

  const spectralTicks: Array<{ mesh: THREE.Mesh; baseRadius: number; angle: number; isApex: boolean; idx: number }> = [];

  for (let i = 0; i < 54; i++) {
    // 0 at top (12 o'clock), sweeping clockwise
    const angle = (i / 54) * Math.PI * 2;
    const isApex = i % 18 === 0; // 0m, 18m, 36m = 3 Sacred 18-Minute Apexes!
    const isMajor9 = i % 6 === 0 && !isApex; // 9 major Dragon 9 divisions (54 / 6 = 9)

    const mesh = new THREE.Mesh(
      isApex ? apexPillarGeo : isMajor9 ? majorTickGeo : minorTickGeo,
      isApex ? goldDivineMat : isMajor9 ? goldDivineMat : dialRingMat
    );
    const radius = isApex ? 1.13 : 1.0;
    mesh.position.set(Math.sin(angle) * radius, Math.cos(angle) * radius, 0.02);
    mesh.rotation.z = -angle;
    if (isApex) {
      mesh.scale.set(0.85, 1.85, 0.85);
    }
    dialGroup.add(mesh);
    spectralTicks.push({ mesh, baseRadius: radius, angle, isApex, idx: i });
  }

  // =========================================================================
  // 2. LIVE 54-MINUTE & DRAGON 9 HOUR HANDS + SPECTRAL SECOND NEEDLE
  // =========================================================================
  const handsGroup = new THREE.Group();
  handsGroup.position.set(0, 0, 0.44);
  group.add(handsGroup);

  // Minute hand (sweeps 0..54m)
  const minHandPivot = new THREE.Group();
  const minBladeGeo = new THREE.BoxGeometry(0.024, 0.78, 0.014);
  minBladeGeo.translate(0, 0.42, 0);
  const minHandMesh = new THREE.Mesh(minBladeGeo, dialRingMat);
  const minTipGeo = new THREE.OctahedronGeometry(0.042, 0);
  const minTip = new THREE.Mesh(minTipGeo, goldDivineMat);
  minTip.position.y = 0.84;
  minHandPivot.add(minHandMesh, minTip);
  handsGroup.add(minHandPivot);

  // Dragon 9 Hour hand (sweeps 9-hour cycle)
  const hrHandPivot = new THREE.Group();
  const hrBladeGeo = new THREE.BoxGeometry(0.036, 0.52, 0.018);
  hrBladeGeo.translate(0, 0.28, 0);
  const hrHandMesh = new THREE.Mesh(hrBladeGeo, goldDivineMat);
  hrHandPivot.add(hrHandMesh);
  handsGroup.add(hrHandPivot);

  // Second spectral sweep needle
  const secHandPivot = new THREE.Group();
  const secBladeGeo = new THREE.BoxGeometry(0.01, 0.94, 0.008);
  secBladeGeo.translate(0, 0.47, 0);
  const secHandMesh = new THREE.Mesh(secBladeGeo, cuckooCrimsonMat);
  secHandPivot.add(secHandMesh);
  handsGroup.add(secHandPivot);

  disposables.push(minBladeGeo, minTipGeo, hrBladeGeo, secBladeGeo);

  // =========================================================================
  // 3. DRAGON 9 CUCKOO PORTAL DOORS & POP-OUT WIREFRAME DRAGON-BIRD
  // =========================================================================
  const cuckooHouse = new THREE.Group();
  cuckooHouse.position.set(0, 1.16, 0.34);
  group.add(cuckooHouse);

  // Chalet A-frame gable roof wireframe
  const gableGeo = new THREE.ConeGeometry(0.32, 0.24, 4);
  gableGeo.rotateY(Math.PI / 4);
  const gableWireGeo = new THREE.EdgesGeometry(gableGeo, 10);
  const gableMesh = new THREE.Mesh(gableGeo, cuckooCrimsonMat);
  gableMesh.position.y = 0.22;
  const gableWire = new THREE.LineSegments(gableWireGeo, divineWireMat);
  gableWire.position.y = 0.22;
  cuckooHouse.add(gableMesh, gableWire);

  // Portal frame backing
  const frameGeo = new THREE.BoxGeometry(0.32, 0.26, 0.16);
  const frameWireGeo = new THREE.EdgesGeometry(frameGeo, 10);
  const frameWire = new THREE.LineSegments(frameWireGeo, cyanWireMat);
  cuckooHouse.add(frameWire);

  // Articulated Left & Right Cuckoo Doors
  const doorGeo = new THREE.BoxGeometry(0.145, 0.24, 0.018);
  const doorEdgeGeo = new THREE.EdgesGeometry(doorGeo, 10);

  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-0.15, 0, 0.08);
  const leftDoorMesh = new THREE.Mesh(doorGeo, dialRingMat);
  leftDoorMesh.position.x = 0.072;
  const leftDoorWire = new THREE.LineSegments(doorEdgeGeo, divineWireMat);
  leftDoorWire.position.x = 0.072;
  leftDoorPivot.add(leftDoorMesh, leftDoorWire);
  cuckooHouse.add(leftDoorPivot);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(0.15, 0, 0.08);
  const rightDoorMesh = new THREE.Mesh(doorGeo, dialRingMat);
  rightDoorMesh.position.x = -0.072;
  const rightDoorWire = new THREE.LineSegments(doorEdgeGeo, divineWireMat);
  rightDoorWire.position.x = -0.072;
  rightDoorPivot.add(rightDoorMesh, rightDoorWire);
  cuckooHouse.add(rightDoorPivot);

  // Sculpted Mechanical Dragon-Cuckoo Bird (pops out on chime!)
  const dragonBird = new THREE.Group();
  dragonBird.position.set(0, -0.02, -0.02);
  dragonBird.scale.setScalar(0.01);
  cuckooHouse.add(dragonBird);

  const birdBodyGeo = new THREE.OctahedronGeometry(0.11, 0);
  birdBodyGeo.scale(0.85, 0.9, 1.45);
  const birdBodyWire = new THREE.WireframeGeometry(birdBodyGeo);
  const birdBody = new THREE.Mesh(birdBodyGeo, cuckooCrimsonMat);
  dragonBird.add(birdBody, new THREE.LineSegments(birdBodyWire, divineWireMat));

  // Dragon crest horns + golden beak
  const beakGeo = new THREE.ConeGeometry(0.038, 0.12, 4);
  beakGeo.rotateX(Math.PI / 2);
  const beakMesh = new THREE.Mesh(beakGeo, goldDivineMat);
  beakMesh.position.set(0, 0.01, 0.19);
  dragonBird.add(beakMesh);

  const wingGeo = new THREE.BufferGeometry();
  const wingVerts = new Float32Array([
    0, 0, 0.04,
    0.26, 0.08, -0.04,
    0.16, -0.05, -0.1,
  ]);
  wingGeo.setAttribute("position", new THREE.BufferAttribute(wingVerts, 3));
  wingGeo.computeVertexNormals();
  const wingWireGeo = new THREE.WireframeGeometry(wingGeo);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(0.07, 0.03, 0);
  rightWingPivot.add(
    new THREE.Mesh(wingGeo, goldDivineMat),
    new THREE.LineSegments(wingWireGeo, divineWireMat)
  );
  dragonBird.add(rightWingPivot);

  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(-0.07, 0.03, 0);
  leftWingPivot.scale.x = -1;
  leftWingPivot.add(
    new THREE.Mesh(wingGeo, goldDivineMat),
    new THREE.LineSegments(wingWireGeo, divineWireMat)
  );
  dragonBird.add(leftWingPivot);

  disposables.push(
    gableGeo,
    gableWireGeo,
    frameGeo,
    frameWireGeo,
    doorGeo,
    doorEdgeGeo,
    birdBodyGeo,
    birdBodyWire,
    beakGeo,
    wingGeo,
    wingWireGeo
  );

  // =========================================================================
  // 4. 18-MINUTE APEX "FACIAL SPATIAL DIVINE" SACRED TRINE & PHI HALO
  // =========================================================================
  const divineHaloGroup = new THREE.Group();
  divineHaloGroup.position.set(0, 0, 0.12);
  group.add(divineHaloGroup);

  // Two interlocking 3-pointed 18-minute Trine Triangles (forming a 6/9-fold Golden Spatial Seal)
  const trineGeoA = new THREE.RingGeometry(1.16, 1.21, 3);
  const trineGeoB = new THREE.RingGeometry(1.16, 1.21, 3);
  trineGeoB.rotateZ(Math.PI);
  const trineWireA = new THREE.WireframeGeometry(trineGeoA);
  const trineWireB = new THREE.WireframeGeometry(trineGeoB);

  const phiCircleGeo = new THREE.TorusGeometry(1.36, 0.012, 8, 54);
  const phiLinesA = new THREE.LineSegments(trineWireA, divineWireMat);
  const phiLinesB = new THREE.LineSegments(trineWireB, cyanWireMat);
  const phiCircle = new THREE.Mesh(phiCircleGeo, goldDivineMat);

  divineHaloGroup.add(phiLinesA, phiLinesB, phiCircle);
  disposables.push(trineGeoA, trineGeoB, trineWireA, trineWireB, phiCircleGeo);

  let cuckooTimer = 0; // seconds remaining of cuckoo emergence animation
  let apexBurstTimer = 0; // seconds remaining of manual/auto 18m apex burst
  let currentApexIntensity = 0;
  let lastAutoApexKey = -1;

  return {
    group,
    triggerCuckoo: () => {
      cuckooTimer = 2.6;
    },
    triggerDivineApex: () => {
      apexBurstTimer = 5.5;
      cuckooTimer = Math.max(cuckooTimer, 2.6);
    },
    getApexIntensity: () => currentApexIntensity,
    getCuckooIntensity: () => Math.min(1, cuckooTimer / 2.2),
    update: ({
      elapsed,
      delta,
      spectrum,
      primaryColor,
      accentColor,
      visible,
      divineApexLocked,
      explodeAmount,
    }) => {
      group.visible = visible;
      if (!visible) {
        currentApexIntensity = THREE.MathUtils.damp(currentApexIntensity, 0, 6, delta);
        return;
      }

      const d9 = computeDragon9Time();

      // Auto-trigger Cuckoo & Apex burst right when real clock crosses an 18-minute Apex
      const apexKey = d9.d9HourTotal * 3 + d9.apexTrine;
      if (d9.isExactApex && apexKey !== lastAutoApexKey) {
        lastAutoApexKey = apexKey;
        cuckooTimer = 2.6;
        apexBurstTimer = 5.5;
      }

      cuckooTimer = Math.max(0, cuckooTimer - delta);
      apexBurstTimer = Math.max(0, apexBurstTimer - delta);

      const targetApex = divineApexLocked
        ? 1.0
        : Math.max(d9.apexProximity * 0.85, Math.min(1, apexBurstTimer / 1.8));
      currentApexIntensity = THREE.MathUtils.damp(currentApexIntensity, targetApex, 4.5, delta);

      // Tint materials dynamically (shifting toward radiant gold during 18m Apex Divine!)
      dialRingMat.color.copy(primaryColor).lerp(goldDivineMat.color, currentApexIntensity * 0.65);
      dialRingMat.emissive.copy(primaryColor).lerp(goldDivineMat.emissive, currentApexIntensity * 0.7);
      cyanWireMat.color.copy(primaryColor);
      divineWireMat.color.copy(accentColor);
      goldDivineMat.emissiveIntensity = 0.85 + currentApexIntensity * 1.15 + spectrum.energy * 0.5;

      // Explode offset
      dialGroup.position.z = 0.36 + explodeAmount * 0.25;
      handsGroup.position.z = 0.44 + explodeAmount * 0.3;
      cuckooHouse.position.y = 1.16 + explodeAmount * 0.28 + spectrum.bass * 0.05;

      // 1. Animate 54 spectral clockface ticks
      for (let i = 0; i < spectralTicks.length; i++) {
        const tick = spectralTicks[i];
        const band = spectrum.bands[i % 9] ?? 0;
        const isCurrentMin = i === d9.d9Minute;
        const r =
          tick.baseRadius +
          band * 0.12 +
          (tick.isApex ? currentApexIntensity * 0.14 : 0) +
          (isCurrentMin ? 0.08 : 0);
        tick.mesh.position.x = Math.sin(tick.angle) * r;
        tick.mesh.position.y = Math.cos(tick.angle) * r;
        const s = tick.isApex
          ? 1.0 + currentApexIntensity * 0.45 + band * 0.3
          : isCurrentMin
          ? 1.65
          : 1.0 + band * 0.55;
        tick.mesh.scale.y = tick.isApex ? 1.85 * s : s;
      }

      // 2. Drive 54-minute hand, Dragon 9 hour hand, and seconds needle
      const minAngle = -(d9.d9MinuteFloat / 54) * Math.PI * 2;
      const hrAngle = -(((d9.d9Hour - 1) + d9.d9MinuteFloat / 54) / 9) * Math.PI * 2;
      const secAngle = -(d9.d9Second / 60) * Math.PI * 2;

      minHandPivot.rotation.z = minAngle;
      hrHandPivot.rotation.z = hrAngle;
      secHandPivot.rotation.z = secAngle;

      // 3. Animate Dragon 9 Cuckoo Doors & Pop-Out Flapping Dragon-Bird
      const cuckooEnv =
        cuckooTimer > 0
          ? Math.sin(Math.min(1, (2.6 - cuckooTimer) / 0.45) * (Math.PI / 2)) *
            Math.min(1, cuckooTimer / 0.45)
          : 0;
      const doorOpen = cuckooEnv * 1.95;
      leftDoorPivot.rotation.y = -doorOpen;
      rightDoorPivot.rotation.y = doorOpen;

      if (cuckooEnv > 0.02) {
        dragonBird.visible = true;
        dragonBird.scale.setScalar(0.3 + cuckooEnv * 0.85);
        dragonBird.position.z = -0.02 + cuckooEnv * 0.36;
        dragonBird.position.y = -0.02 + Math.abs(Math.sin(elapsed * 11)) * 0.06 * cuckooEnv;
        dragonBird.rotation.x = Math.sin(elapsed * 11) * 0.22 * cuckooEnv;
        const flap = Math.sin(elapsed * 22) * 0.72 * cuckooEnv;
        rightWingPivot.rotation.z = flap;
        leftWingPivot.rotation.z = -flap;
      } else {
        dragonBird.visible = false;
      }

      // 4. Animate 18-Minute Apex "Facial Spatial Divine" Golden Trine Seal
      const haloScale = 0.82 + currentApexIntensity * 0.36 + spectrum.energy * 0.09;
      divineHaloGroup.scale.setScalar(haloScale);
      divineHaloGroup.visible = currentApexIntensity > 0.06 || spectrum.energy > 0.18;
      divineWireMat.opacity = 0.22 + currentApexIntensity * 0.75;
      phiLinesA.rotation.z = elapsed * (0.18 + currentApexIntensity * 0.45);
      phiLinesB.rotation.z = -elapsed * (0.24 + currentApexIntensity * 0.55);
      phiCircle.rotation.x = Math.sin(elapsed * 0.8) * 0.25 * currentApexIntensity;
      phiCircle.rotation.y = Math.cos(elapsed * 0.7) * 0.25 * currentApexIntensity;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
