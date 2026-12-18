import * as THREE from "three";
import type { HoloSceneState } from "../types/holo";

export type MidAirPanelAction = "shapedate" | "safety";

export interface MidAirInterfaceRig {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  updateData: (state: HoloSceneState) => void;
  setHovered: (panel: MidAirPanelAction | null) => void;
  update: (elapsed: number, delta: number, kick: number, primaryColor: THREE.Color) => void;
  dispose: () => void;
}

const _dummyObj = new THREE.Object3D();

function createCurvedPanelGeometry(radius: number, height: number, arcAngle: number): THREE.CylinderGeometry {
  // Open-ended cylindrical arc curving gently around the holohead
  const geo = new THREE.CylinderGeometry(radius, radius, height, 32, 1, true, -arcAngle / 2, arcAngle);
  // Flip horizontally so the inner/front face reads left-to-right from outside or inside
  geo.scale(-1, 1, 1);
  return geo;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawShapeDateCanvas(canvas: HTMLCanvasElement, state: HoloSceneState): void {
  const ctx = canvas.getContext("2d")!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const borderColor =
    state.stageDisplayMode === "anon"
      ? "#F59E0B"
      : state.stageDisplayMode === "business"
      ? "#38BDF8"
      : state.primaryColor;

  drawRoundedRect(ctx, 16, 16, w - 32, h - 32, 24);
  ctx.fillStyle = "rgba(7, 13, 24, 0.82)";
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = borderColor;
  ctx.fillRect(42, 44, 72, 4);

  const rosSuffix = state.rosNodeMode ? " · ROS2D2X*610NE" : "";

  if (state.stageDisplayMode === "business") {
    ctx.font = "600 19px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#94A3B8";
    ctx.fillText(`BOOKFACE BUSINESS CARD${rosSuffix}`, 42, 82);

    ctx.font = "700 40px 'Oxanium', sans-serif";
    ctx.fillStyle = "#F8FAFC";
    ctx.fillText((state.businessCard.company || "Studio Hologram").slice(0, 20), 42, 138);

    ctx.font = "500 23px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = "#38BDF8";
    ctx.fillText(
      `${state.guestName} · ${(state.businessCard.role || "Founder").slice(0, 22)}`,
      42,
      180
    );

    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(42, 208);
    ctx.lineTo(w - 42, 208);
    ctx.stroke();

    ctx.font = "600 18px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#94A3B8";
    ctx.fillText("OFFERING / RATE", 42, 248);

    ctx.font = "600 25px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = "#F8FAFC";
    ctx.fillText((state.businessCard.rateOrOffer || "Open for Bookings").slice(0, 30), 42, 286);

    ctx.font = "500 21px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = "#CBD5E1";
    ctx.fillText((state.businessCard.pitch || "Holographic stage & spatial design").slice(0, 38), 42, 336);

    ctx.font = "600 19px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#F59E0B";
    ctx.fillText((state.businessCard.contactHandle || "@bookface-biz").slice(0, 32), 42, 382);

    ctx.font = "600 19px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = "#38BDF8";
    ctx.fillText("Click panel to conduct business →", 42, h - 46);
    return;
  }

  if (state.stageDisplayMode === "anon") {
    ctx.font = "600 19px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#F59E0B";
    ctx.fillText(`ANON WHISTLEBLOW SHIELD${rosSuffix}`, 42, 82);

    ctx.font = "700 42px 'Oxanium', sans-serif";
    ctx.fillStyle = "#F8FAFC";
    ctx.fillText("IDENTITY MASKED", 42, 140);

    ctx.font = "500 23px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = "#CBD5E1";
    ctx.fillText("Face Abstraction 100% · Zero Storage", 42, 182);

    ctx.strokeStyle = "rgba(245, 158, 11, 0.3)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(42, 212);
    ctx.lineTo(w - 42, 212);
    ctx.stroke();

    ctx.font = "600 20px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#10B981";
    ctx.fillText("EXIF STRIPPED · RAM ONLY", 42, 260);
    ctx.fillText("BACKGROUND CROP LOCKED", 42, 304);

    ctx.font = "500 21px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = "#94A3B8";
    ctx.fillText("Safe local disclosure drop active.", 42, 362);

    ctx.font = "600 19px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = "#F59E0B";
    ctx.fillText("Click panel for ANON drop box →", 42, h - 46);
    return;
  }

  // Default ShapeDate + Music + Laugh Track identity pane
  ctx.font = "600 19px 'JetBrains Mono', monospace";
  ctx.fillStyle = "#94A3B8";
  ctx.fillText(`BOOKFACE SHAPEDATE${rosSuffix}`, 42, 82);

  ctx.font = "700 42px 'Oxanium', sans-serif";
  ctx.fillStyle = "#F8FAFC";
  ctx.fillText(state.personaTitle.slice(0, 18), 42, 140);

  ctx.font = "500 23px 'Plus Jakarta Sans', sans-serif";
  ctx.fillStyle = "#CBD5E1";
  const shapeNames: Record<string, string> = {
    icosa: "Icosa Prism",
    octa: "Octa Crown",
    voxel: "Cubist Voxel",
    torus: "Helix Torus",
    mandelbulb: "Mandelbulb",
  };
  ctx.fillText(`${state.guestName} · ${shapeNames[state.geometryType] ?? "Prism"}`, 42, 182);

  ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(42, 212);
  ctx.lineTo(w - 42, 212);
  ctx.stroke();

  ctx.font = "600 18px 'JetBrains Mono', monospace";
  ctx.fillStyle = "#94A3B8";
  ctx.fillText("MUSIC / RHYTHM", 42, 252);
  ctx.fillText("LAUGH TRACK", 320, 252);

  ctx.font = "700 26px 'Oxanium', sans-serif";
  ctx.fillStyle = "#F8FAFC";
  ctx.fillText(`${state.musicGenre.toUpperCase()} · ${state.bpm}`, 42, 290);
  ctx.fillText(`${state.activeJokeCount} JOKES`, 320, 290);

  ctx.font = "600 18px 'JetBrains Mono', monospace";
  ctx.fillStyle = "#94A3B8";
  ctx.fillText("DUET PARTNER", 42, 344);

  ctx.font = "600 23px 'Plus Jakarta Sans', sans-serif";
  ctx.fillStyle = state.duetPartner ? state.duetPartner.primaryColor : "#64748B";
  ctx.fillText(
    state.duetPartner
      ? `${state.duetPartner.name} (${state.duetPartner.compatibility}% sync)`
      : "Solo Stage · Click to match",
    42,
    382
  );

  ctx.font = "600 19px 'Plus Jakarta Sans', sans-serif";
  ctx.fillStyle = state.primaryColor;
  ctx.fillText("Click panel to open ShapeDate →", 42, h - 46);
}

function drawSafetyCanvas(canvas: HTMLCanvasElement, state: HoloSceneState): void {
  const ctx = canvas.getContext("2d")!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const riskColor =
    state.safetyRisk === "high"
      ? "#F43F5E"
      : state.safetyRisk === "medium"
      ? "#F59E0B"
      : state.safetyRisk === "low"
      ? "#10B981"
      : "#38BDF8";

  drawRoundedRect(ctx, 16, 16, w - 32, h - 32, 24);
  ctx.fillStyle = "rgba(7, 13, 24, 0.78)";
  ctx.fill();
  ctx.strokeStyle = riskColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = riskColor;
  ctx.fillRect(42, 44, 72, 4);

  ctx.font = "600 20px 'JetBrains Mono', monospace";
  ctx.fillStyle = "#94A3B8";
  ctx.fillText("D9FMTV SAFETY RADAR", 42, 82);

  const riskLabel =
    state.safetyRisk === "high"
      ? "High Risk Flagged"
      : state.safetyRisk === "medium"
      ? "Review Advised"
      : state.safetyRisk === "low"
      ? "Low Risk · Shielded"
      : "Awaiting Selfie";

  ctx.font = "700 38px 'Oxanium', sans-serif";
  ctx.fillStyle = riskColor;
  ctx.fillText(riskLabel, 42, 138);

  ctx.font = "500 22px 'Plus Jakarta Sans', sans-serif";
  ctx.fillStyle = "#CBD5E1";
  const detailLine =
    state.safetyRisk === "pending"
      ? "Ingest a guest selfie to scan risks"
      : `${state.concernCount} findings · ${state.highConcernCount} high priority`;
  ctx.fillText(detailLine, 42, 178);

  // Divider
  ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(42, 206);
  ctx.lineTo(w - 42, 206);
  ctx.stroke();

  // Protection rows
  const drawShieldRow = (label: string, status: string, active: boolean, y: number) => {
    ctx.font = "500 21px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = "#CBD5E1";
    ctx.fillText(label, 42, y);
    ctx.font = "600 20px 'JetBrains Mono', monospace";
    ctx.fillStyle = active ? "#10B981" : "#F59E0B";
    ctx.fillText(status, w - 185, y);
  };

  drawShieldRow("Background Crop", state.backgroundMask ? "ACTIVE" : "EXPOSED", state.backgroundMask, 254);
  drawShieldRow(
    "Face Abstraction",
    `${Math.round(state.faceAbstraction * 100)}%`,
    state.faceAbstraction >= 0.45,
    302
  );
  drawShieldRow("Ephemeral RAM", state.ephemeralOnly ? "NO SAVE" : "LOCAL", state.ephemeralOnly, 350);

  ctx.font = "600 19px 'Plus Jakarta Sans', sans-serif";
  ctx.fillStyle = riskColor;
  ctx.fillText("Click panel to view full Safety Audit →", 42, h - 48);
}

/**
 * Projects a real-time 3D mid-air spatial interface around the hologram avatar:
 * - Curved clickable ShapeDate Identity holographic pane (left arc)
 * - Curved clickable D9FMTV Security & Safety Radar pane (right arc)
 * - Lower orbital data ring + 48 instanced rising light-voxel particles
 */
export function createMidAirInterface(maxAnisotropy: number): MidAirInterfaceRig {
  const group = new THREE.Group();
  group.name = "MidAir_3D_Holographic_Interface";
  const disposables: Array<{ dispose: () => void }> = [];

  // Left Curved 3D Pane (ShapeDate Identity)
  const leftCanvas = document.createElement("canvas");
  leftCanvas.width = 600;
  leftCanvas.height = 460;
  const leftTex = new THREE.CanvasTexture(leftCanvas);
  leftTex.colorSpace = THREE.SRGBColorSpace;
  leftTex.anisotropy = maxAnisotropy;
  disposables.push(leftTex);

  const panelGeo = createCurvedPanelGeometry(2.65, 1.38, Math.PI * 0.25);
  disposables.push(panelGeo);

  const leftMat = new THREE.MeshBasicMaterial({
    map: leftTex,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(leftMat);

  const leftPanel = new THREE.Mesh(panelGeo, leftMat);
  leftPanel.position.set(0, 2.34, 0);
  leftPanel.rotation.y = Math.PI + 0.86;
  leftPanel.userData.panelAction = "shapedate" as MidAirPanelAction;
  leftPanel.layers.enable(1);
  leftPanel.renderOrder = 6;
  group.add(leftPanel);

  // Right Curved 3D Pane (Security & Safety Radar)
  const rightCanvas = document.createElement("canvas");
  rightCanvas.width = 600;
  rightCanvas.height = 460;
  const rightTex = new THREE.CanvasTexture(rightCanvas);
  rightTex.colorSpace = THREE.SRGBColorSpace;
  rightTex.anisotropy = maxAnisotropy;
  disposables.push(rightTex);

  const rightMat = new THREE.MeshBasicMaterial({
    map: rightTex,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(rightMat);

  const rightPanel = new THREE.Mesh(panelGeo, rightMat);
  rightPanel.position.set(0, 2.34, 0);
  rightPanel.rotation.y = Math.PI - 0.86;
  rightPanel.userData.panelAction = "safety" as MidAirPanelAction;
  rightPanel.layers.enable(1);
  rightPanel.renderOrder = 6;
  group.add(rightPanel);

  // Subtle orbital telemetry ring around waist height of the projection
  const ringGeo = new THREE.RingGeometry(1.78, 1.81, 72);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x06b6d4,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(ringGeo, ringMat);
  const dataRing = new THREE.Mesh(ringGeo, ringMat);
  dataRing.position.y = 1.16;
  group.add(dataRing);

  // Dashed outer halo arc
  const outerRingGeo = new THREE.TorusGeometry(2.58, 0.008, 8, 96);
  outerRingGeo.rotateX(Math.PI / 2);
  const outerRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.25,
  });
  disposables.push(outerRingGeo, outerRingMat);
  const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
  outerRing.position.y = 1.62;
  group.add(outerRing);

  // Instanced rising holographic dust/voxel particles (48 instances, zero GC in loop)
  const particleCount = 48;
  const particleGeo = new THREE.OctahedronGeometry(0.028, 0);
  const particleMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(particleGeo, particleMat);

  const particles = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
  particles.frustumCulled = false;

  const seeds: Array<{ angle: number; radius: number; speed: number; offset: number; scale: number }> = [];
  for (let i = 0; i < particleCount; i++) {
    seeds.push({
      angle: (i / particleCount) * Math.PI * 2 + (i % 5) * 0.37,
      radius: 0.72 + ((i * 19) % 100) / 100 * 1.18,
      speed: 0.24 + ((i * 13) % 100) / 100 * 0.32,
      offset: (i * 0.17) % 1,
      scale: 0.65 + ((i * 7) % 100) / 100 * 0.75,
    });
  }
  group.add(particles);

  let hoveredPanel: MidAirPanelAction | null = null;
  let leftLift = 0;
  let rightLift = 0;

  return {
    group,
    interactables: [leftPanel, rightPanel],
    updateData: (state: HoloSceneState) => {
      drawShapeDateCanvas(leftCanvas, state);
      leftTex.needsUpdate = true;
      drawSafetyCanvas(rightCanvas, state);
      rightTex.needsUpdate = true;
    },
    setHovered: (panel: MidAirPanelAction | null) => {
      hoveredPanel = panel;
    },
    update: (elapsed, delta, kick, primaryColor) => {
      ringMat.color.copy(primaryColor);
      outerRingMat.color.copy(primaryColor);
      particleMat.color.copy(primaryColor);

      const targetLeft = hoveredPanel === "shapedate" ? 0.12 : 0;
      const targetRight = hoveredPanel === "safety" ? 0.12 : 0;
      leftLift = THREE.MathUtils.damp(leftLift, targetLeft, 10, delta);
      rightLift = THREE.MathUtils.damp(rightLift, targetRight, 10, delta);

      const bob = Math.sin(elapsed * 1.4) * 0.045;
      leftPanel.position.y = 2.34 + bob + leftLift;
      rightPanel.position.y = 2.34 - bob + rightLift;
      leftMat.opacity = hoveredPanel === "shapedate" ? 1.0 : 0.88;
      rightMat.opacity = hoveredPanel === "safety" ? 1.0 : 0.88;

      dataRing.rotation.z = elapsed * 0.35;
      const ringPulse = 1 + kick * 0.045;
      dataRing.scale.set(ringPulse, 1, ringPulse);

      for (let i = 0; i < particleCount; i++) {
        const s = seeds[i];
        const progress = (elapsed * s.speed + s.offset) % 1;
        const y = 0.55 + progress * 3.15;
        const r = s.radius * (0.65 + progress * 0.55);
        const a = s.angle + elapsed * 0.32;
        _dummyObj.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        _dummyObj.rotation.set(elapsed + i, elapsed * 0.8, 0);
        const fadeScale = Math.sin(progress * Math.PI) * s.scale * (1 + kick * 0.25);
        _dummyObj.scale.setScalar(Math.max(0.01, fadeScale));
        _dummyObj.updateMatrix();
        particles.setMatrixAt(i, _dummyObj.matrix);
      }
      particles.instanceMatrix.needsUpdate = true;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
