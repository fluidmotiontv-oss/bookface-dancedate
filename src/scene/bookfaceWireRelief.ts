import * as THREE from "three";
import type { AudioSpectrumFrame } from "../types/holo";
import { createMandelbulbOverlay } from "./bookfaceMandelbulbShader";

export interface BookfaceWireReliefRig {
  group: THREE.Group;
  applySourceToRelief: (source: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement | null) => void;
  triggerTouchPulse: () => void;
  update: (params: {
    elapsed: number;
    delta: number;
    spectrum: AudioSpectrumFrame;
    visible: boolean;
    showMandelbulbShell: boolean;
    explodeAmount: number;
  }) => void;
  dispose: () => void;
}

const COLS = 29;
const ROWS = 35;

/**
 * Low-Poly Audio-Reactive BookFace Wireframe Relief Mesh & 6 Orbiting 432 Hz Harmonic Nodes:
 * - 28x34 wireframe PlaneGeometry sculpted into a Mandelbulb facial dome or mapped directly
 *   from any guest selfie / Santa portrait via client-side luminance-to-Z vertex displacement
 * - Per-frame bass / mid / FlowTouch vertex wave deformation + treble HSL hue shift
 * - 6 orbiting OctahedronGeometry 432 Hz harmonic instrument anchor nodes
 */
export function createBookfaceWireRelief(): BookfaceWireReliefRig {
  const group = new THREE.Group();
  group.name = "Bookface_Wireframe_Relief_432Hz";

  // 1. Low-poly 28x34 wireframe relief mesh (smooth on mobile & modest GPUs)
  const geo = new THREE.PlaneGeometry(1.12, 1.38, COLS - 1, ROWS - 1);
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const baseZ = new Float32Array(posAttr.count);

  const sculptDefaultMandelDome = () => {
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const r = Math.sqrt(x * x * 1.4 + y * y);
      const dome = Math.max(0, 0.36 - r * 0.42);
      const fold = Math.sin(x * 8.0) * Math.cos(y * 7.0) * 0.045;
      baseZ[i] = dome + fold;
      posAttr.setZ(i, baseZ[i]);
    }
    posAttr.needsUpdate = true;
    geo.computeVertexNormals();
  };

  sculptDefaultMandelDome();

  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x00ffe5,
    wireframe: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const faceMesh = new THREE.Mesh(geo, wireMat);
  faceMesh.position.set(0, 0, 0.34);
  faceMesh.renderOrder = 6;
  group.add(faceMesh);

  // 1b. Additive GLSL Mandelbulb Orbit-Trap & Geomagnix Lattice Shell layered over faceMesh
  const bulbOverlay = createMandelbulbOverlay(geo);
  bulbOverlay.mesh.position.copy(faceMesh.position);
  group.add(bulbOverlay.mesh);

  // 2. Six Orbiting 432 Hz Harmonic Instrument Nodes
  const nodeGeo = new THREE.OctahedronGeometry(0.06, 0);
  const nodes: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    angle: number;
    baseY: number;
  }> = [];

  for (let i = 0; i < 6; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffc857,
      wireframe: true,
      transparent: true,
      opacity: 0.9,
    });
    const m = new THREE.Mesh(nodeGeo, mat);
    const angle = (i / 6) * Math.PI * 2;
    const baseY = Math.sin(angle) * 0.62;
    m.position.set(Math.cos(angle) * 0.86, baseY, 0.24);
    group.add(m);
    nodes.push({ mesh: m, mat, angle, baseY });
  }

  // Reusable offscreen 29x35 canvas for luminance -> vertex-Z displacement
  const samplerCanvas = document.createElement("canvas");
  samplerCanvas.width = COLS;
  samplerCanvas.height = ROWS;
  const samplerCtx = samplerCanvas.getContext("2d", { willReadFrequently: true });

  let touchPulse = 0;

  return {
    group,
    applySourceToRelief: (source) => {
      if (!source || !samplerCtx) {
        sculptDefaultMandelDome();
        return;
      }

      const srcW =
        source instanceof HTMLVideoElement
          ? source.videoWidth
          : source instanceof HTMLImageElement
          ? source.naturalWidth
          : source.width;
      const srcH =
        source instanceof HTMLVideoElement
          ? source.videoHeight
          : source instanceof HTMLImageElement
          ? source.naturalHeight
          : source.height;

      if (!srcW || !srcH) {
        sculptDefaultMandelDome();
        return;
      }

      const side = Math.min(srcW, srcH);
      const sx = (srcW - side) / 2;
      const sy = (srcH - side) / 2;

      samplerCtx.clearRect(0, 0, COLS, ROWS);
      samplerCtx.drawImage(source, sx, sy, side, side, 0, 0, COLS, ROWS);
      const px = samplerCtx.getImageData(0, 0, COLS, ROWS).data;

      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const y = posAttr.getY(i);
        const r = px[i * 4];
        const g = px[i * 4 + 1];
        const b = px[i * 4 + 2];
        const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        // Blend pixel luminance relief with gentle elliptical face dome so edges wrap cleanly
        const radial = Math.sqrt(x * x * 1.4 + y * y);
        const edgeMask = Math.max(0, 1.0 - radial * 1.15);
        baseZ[i] = luma * 0.42 * (0.45 + 0.55 * edgeMask) + edgeMask * 0.08;
        posAttr.setZ(i, baseZ[i]);
      }
      posAttr.needsUpdate = true;
      geo.computeVertexNormals();
    },
    triggerTouchPulse: () => {
      touchPulse = 1.0;
    },
    update: ({ elapsed, delta, spectrum, visible, showMandelbulbShell, explodeAmount }) => {
      group.visible = visible || showMandelbulbShell;
      faceMesh.visible = visible;
      bulbOverlay.mesh.visible = showMandelbulbShell;
      for (let idx = 0; idx < nodes.length; idx++) {
        nodes[idx].mesh.visible = visible;
      }
      if (!visible && !showMandelbulbShell) return;

      const bass = spectrum.bass;
      const mids = spectrum.mid;
      const highs = spectrum.treble;

      // Frame-rate independent FlowTouch ripple decay (equivalent to 0.92 per 60fps tick)
      touchPulse *= Math.pow(0.92, delta * 60);

      // Deform shared relief geometry vertices live by bass, mids, and FlowTouch pulse
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const y = posAttr.getY(i);
        const wave =
          Math.sin(y * 6.0 + elapsed * 3.0) * bass * 0.14 +
          Math.cos(x * 7.0 - elapsed * 2.2) * mids * 0.08 +
          Math.sin((x + y) * 10.0 + elapsed * 5.0) * touchPulse * 0.11;
        posAttr.setZ(i, baseZ[i] + wave);
      }
      posAttr.needsUpdate = true;

      // Subtle iridescent cyan -> violet hue shift on high frequencies
      wireMat.color.setHSL(0.48 + highs * 0.25, 0.95, 0.58);
      faceMesh.position.z = 0.34 + explodeAmount * 0.22;
      faceMesh.rotation.y = Math.sin(elapsed * 0.35) * 0.14;

      if (showMandelbulbShell) {
        bulbOverlay.mesh.position.z = faceMesh.position.z + 0.025;
        bulbOverlay.mesh.rotation.y = faceMesh.rotation.y;
        bulbOverlay.update({ elapsed, bass, mids, highs, touch: touchPulse });
      }

      if (visible) {
        // Orbit 6 harmonic 432 Hz instrument anchor nodes
        for (let idx = 0; idx < nodes.length; idx++) {
          const n = nodes[idx];
          const a = n.angle + elapsed * (0.4 + mids * 1.2);
          const orbitR = 0.86 + bass * 0.16 + explodeAmount * 0.24;
          n.mesh.position.x = Math.cos(a) * orbitR;
          n.mesh.position.y = n.baseY + Math.sin(elapsed * 2.0 + idx) * 0.08;
          n.mesh.position.z = 0.22 + Math.sin(a) * 0.24;
          n.mesh.rotation.y += (0.02 + highs * 0.08) * (delta * 60);
          n.mat.color.setHSL(0.11 + highs * 0.12, 0.96, 0.64);
        }
      }
    },
    dispose: () => {
      bulbOverlay.dispose();
      geo.dispose();
      wireMat.dispose();
      nodeGeo.dispose();
      nodes.forEach((n) => n.mat.dispose());
    },
  };
}
