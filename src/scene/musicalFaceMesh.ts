import * as THREE from "three";
import type {
  AudioSpectrumFrame,
  FlowTouchZone,
  InstrumentStyle,
  SpectralExpression,
  WireframeOverlayType,
} from "../types/holo";

export interface MusicalFaceMeshRig {
  group: THREE.Group;
  touchCollider: THREE.Mesh;
  triggerTouchRipple: (localPoint: THREE.Vector3, zone: FlowTouchZone) => void;
  update: (params: {
    elapsed: number;
    delta: number;
    spectrum: AudioSpectrumFrame;
    primaryColor: THREE.Color;
    accentColor: THREE.Color;
    instrumentMesh: boolean;
    instrumentWireframe: boolean;
    instrumentStyle: InstrumentStyle;
    wireframeOverlay: WireframeOverlayType;
    spectralExpression: SpectralExpression;
    apexIntensity: number;
    cuckooIntensity: number;
    explodeAmount: number;
  }) => void;
  dispose: () => void;
}

/**
 * Generates a procedural Geomagnix-inspired Micro-Macro Mandelbulb spherical harmonic
 * BufferGeometry by displacing icosahedron vertices along multi-frequency fractal lobes.
 */
export function buildMandelbulbGeometry(radius = 0.92, detail = 4): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const r0 = v.length();
    if (r0 < 1e-5) continue;
    const theta = Math.acos(THREE.MathUtils.clamp(v.y / r0, -1, 1));
    const phi = Math.atan2(v.z, v.x);

    // Macro 4-lobe + Micro 8-lobe Mandelbulb-style spherical harmonic modulation
    const macro = 0.19 * Math.sin(4 * theta) * Math.cos(4 * phi);
    const micro = 0.11 * Math.sin(8 * theta + 0.5) * Math.sin(6 * phi);
    const ridge = 0.055 * Math.cos(12 * theta) * Math.cos(8 * phi);
    const scale = 1.0 + macro + micro + ridge;

    v.multiplyScalar(scale);
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Maps a local point on the front face dome to the corresponding musical instrument zone.
 */
export function classifyFaceTouchZone(localPoint: THREE.Vector3): FlowTouchZone {
  const x = localPoint.x;
  const y = localPoint.y;

  if (y > 0.28) return "brow";
  if (y < -0.16) return "mouth";
  if (Math.abs(x) > 0.36 && y <= 0.08) {
    return x < 0 ? "cheek_l" : "cheek_r";
  }
  if (y >= 0.02 && Math.abs(x) > 0.13) {
    return x < 0 ? "eye_l" : "eye_r";
  }
  return "nose";
}

/**
 * Composite 3D Musical Instrument Face Mesh + Superimposed 3D Wireframe Objects + FlowTouch Ripple:
 * - Eyes: Spinning 3D Cymbal / Turntable Discs with glowing wireframe rims & pulsing needles
 * - Brows: Articulated Brass Synth-Horn Wave Arches
 * - Nose: Resonant Acoustic Tuning Fork + String Bridge
 * - Mouth: 9-Key Curved Holographic Piano / Xylophone Equalizer Arc driven by live 9-band FFT
 * - Cheeks: Dual Bass Drum Pads / Flared Brass Bells pumping on low frequencies
 * - Superimposed 3D Wireframe Objects: Santa Wireframe Cap, Mandelbulb Lattice, Prism Star, Sound Orb
 */
export function createMusicalFaceMesh(): MusicalFaceMeshRig {
  const group = new THREE.Group();
  group.name = "Musical_Instrument_Face_Mesh";

  const disposables: Array<{ dispose: () => void }> = [];

  // Invisible front-face dome collider on Layer 2 for crisp FlowTouch raycasting
  const colliderGeo = new THREE.SphereGeometry(0.74, 24, 20, -Math.PI * 0.45, Math.PI * 0.9, Math.PI * 0.16, Math.PI * 0.68);
  colliderGeo.rotateY(Math.PI * 0.5);
  const colliderMat = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  disposables.push(colliderGeo, colliderMat);
  const touchCollider = new THREE.Mesh(colliderGeo, colliderMat);
  touchCollider.position.z = 0.08;
  touchCollider.layers.set(2);
  group.add(touchCollider);

  // Shared instrument materials (style & wireframe dynamically switched in update)
  const primaryInstMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.65,
    metalness: 0.85,
    roughness: 0.2,
    transparent: true,
    opacity: 0.86,
  });
  const accentInstMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.8,
    metalness: 0.88,
    roughness: 0.18,
    transparent: true,
    opacity: 0.9,
  });
  const wireLineMat = new THREE.LineBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.85,
  });
  disposables.push(primaryInstMat, accentInstMat, wireLineMat);

  // =========================================================================
  // PART A: 3D MUSICAL INSTRUMENTS FORMING A HARMONIC FACE MESH
  // =========================================================================
  const instrumentsGroup = new THREE.Group();
  group.add(instrumentsGroup);

  // 1. EYES — Dual Spinning Cymbal / Vinyl Turntable Discs
  const eyeDiscGeo = new THREE.CylinderGeometry(0.155, 0.155, 0.022, 24);
  eyeDiscGeo.rotateX(Math.PI / 2);
  const eyeRimGeo = new THREE.TorusGeometry(0.162, 0.012, 8, 28);
  const eyeHubGeo = new THREE.OctahedronGeometry(0.042, 0);
  const toneArmGeo = new THREE.BoxGeometry(0.14, 0.014, 0.014);
  const eyeEdgesGeo = new THREE.EdgesGeometry(eyeDiscGeo, 15);
  disposables.push(eyeDiscGeo, eyeRimGeo, eyeHubGeo, toneArmGeo, eyeEdgesGeo);

  const makeEyeTurntable = (side: -1 | 1) => {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(side * 0.25, 0.14, 0.66);
    eyeGrp.rotation.y = side * 0.28;

    const platter = new THREE.Group();
    const disc = new THREE.Mesh(eyeDiscGeo, primaryInstMat);
    const wire = new THREE.LineSegments(eyeEdgesGeo, wireLineMat);
    const rim = new THREE.Mesh(eyeRimGeo, accentInstMat);
    const hub = new THREE.Mesh(eyeHubGeo, accentInstMat);
    hub.position.z = 0.02;

    // Radial groove tick on platter so rotation is visibly musical
    const tick = new THREE.Mesh(toneArmGeo, accentInstMat);
    tick.position.set(0.055, 0, 0.018);
    platter.add(disc, wire, rim, hub, tick);

    eyeGrp.add(platter);
    instrumentsGroup.add(eyeGrp);
    return { eyeGrp, platter };
  };

  const leftEye = makeEyeTurntable(-1);
  const rightEye = makeEyeTurntable(1);

  // 2. BROWS — Articulated Brass Synth-Horn Wave Arches
  const browGeo = new THREE.TorusGeometry(0.18, 0.019, 8, 16, Math.PI * 0.62);
  const browEdgesGeo = new THREE.EdgesGeometry(browGeo, 12);
  disposables.push(browGeo, browEdgesGeo);

  const makeBrowHorn = (side: -1 | 1) => {
    const browGrp = new THREE.Group();
    browGrp.position.set(side * 0.25, 0.31, 0.62);
    browGrp.rotation.y = side * 0.26;
    browGrp.rotation.z = side * -0.18 + Math.PI * 0.19;

    const mesh = new THREE.Mesh(browGeo, accentInstMat);
    const wire = new THREE.LineSegments(browEdgesGeo, wireLineMat);
    browGrp.add(mesh, wire);
    instrumentsGroup.add(browGrp);
    return browGrp;
  };

  const leftBrow = makeBrowHorn(-1);
  const rightBrow = makeBrowHorn(1);

  // 3. NOSE — Acoustic Tuning Fork / Synth String Bridge
  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, -0.02, 0.72);
  instrumentsGroup.add(noseGroup);

  const forkStemGeo = new THREE.CylinderGeometry(0.015, 0.022, 0.14, 8);
  const forkProngGeo = new THREE.BoxGeometry(0.016, 0.18, 0.016);
  const noseBridgeGeo = new THREE.TorusGeometry(0.048, 0.01, 6, 14, Math.PI);
  noseBridgeGeo.rotateZ(Math.PI);
  disposables.push(forkStemGeo, forkProngGeo, noseBridgeGeo);

  const noseStem = new THREE.Mesh(forkStemGeo, accentInstMat);
  noseStem.position.y = -0.06;
  const noseArc = new THREE.Mesh(noseBridgeGeo, primaryInstMat);
  noseArc.position.y = 0.01;
  const leftProng = new THREE.Mesh(forkProngGeo, primaryInstMat);
  leftProng.position.set(-0.046, 0.09, 0);
  const rightProng = new THREE.Mesh(forkProngGeo, primaryInstMat);
  rightProng.position.set(0.046, 0.09, 0);
  noseGroup.add(noseStem, noseArc, leftProng, rightProng);

  // 4. MOUTH — 9-Key Curved Holographic Piano / Xylophone Equalizer Arc
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.28, 0.62);
  instrumentsGroup.add(mouthGroup);

  const keyGeo = new THREE.BoxGeometry(0.052, 0.095, 0.042);
  const keyEdgesGeo = new THREE.EdgesGeometry(keyGeo, 15);
  disposables.push(keyGeo, keyEdgesGeo);

  const pianoKeys: Array<{
    pivot: THREE.Group;
    mesh: THREE.Mesh;
    mat: THREE.MeshStandardMaterial;
    baseY: number;
    baseZ: number;
  }> = [];

  for (let i = 0; i < 9; i++) {
    const t = (i - 4) / 4; // -1..+1
    const angle = t * 0.56;
    const x = Math.sin(angle) * 0.54;
    const z = (Math.cos(angle) - 1) * 0.54 + 0.06;
    const smileCurveY = t * t * 0.085; // Happy musical smile arc

    const keyMat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0xf8fafc : 0x38bdf8,
      emissive: i % 2 === 0 ? 0x06b6d4 : 0xf59e0b,
      emissiveIntensity: 0.5,
      metalness: 0.72,
      roughness: 0.22,
      transparent: true,
      opacity: 0.9,
    });
    disposables.push(keyMat);

    const pivot = new THREE.Group();
    pivot.position.set(x, smileCurveY, z);
    pivot.rotation.y = angle;

    const mesh = new THREE.Mesh(keyGeo, keyMat);
    const wire = new THREE.LineSegments(keyEdgesGeo, wireLineMat);
    pivot.add(mesh, wire);
    mouthGroup.add(pivot);

    pianoKeys.push({ pivot, mesh, mat: keyMat, baseY: smileCurveY, baseZ: z });
  }

  // 5. CHEEKS — Dual Bass Drum Pads / Flared Brass Bells
  const cheekConeGeo = new THREE.CylinderGeometry(0.045, 0.13, 0.14, 14, 1, true);
  cheekConeGeo.rotateX(Math.PI / 2);
  const cheekPadGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.025, 16);
  cheekPadGeo.rotateX(Math.PI / 2);
  const cheekEdgeGeo = new THREE.EdgesGeometry(cheekConeGeo, 14);
  disposables.push(cheekConeGeo, cheekPadGeo, cheekEdgeGeo);

  const makeCheekDrum = (side: -1 | 1) => {
    const grp = new THREE.Group();
    grp.position.set(side * 0.53, -0.07, 0.45);
    grp.rotation.y = side * 0.68;

    const cone = new THREE.Mesh(cheekConeGeo, accentInstMat);
    const pad = new THREE.Mesh(cheekPadGeo, primaryInstMat);
    pad.position.z = 0.065;
    const wire = new THREE.LineSegments(cheekEdgeGeo, wireLineMat);
    grp.add(cone, pad, wire);
    instrumentsGroup.add(grp);
    return grp;
  };

  const leftCheek = makeCheekDrum(-1);
  const rightCheek = makeCheekDrum(1);

  // =========================================================================
  // PART B: SUPERIMPOSED 3D WIREFRAME OBJECTS
  // =========================================================================
  const overlayGroup = new THREE.Group();
  group.add(overlayGroup);

  const overlayWireCyan = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
  });
  const overlayWireGold = new THREE.LineBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.9,
  });
  const overlayWireRed = new THREE.LineBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.92,
  });
  const overlayWireWhite = new THREE.LineBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.92,
  });
  disposables.push(overlayWireCyan, overlayWireGold, overlayWireRed, overlayWireWhite);

  // Overlay 1: 3D Geometric Wireframe Santa Hat + Golden Sleigh-Bell Pom
  const santaCapGroup = new THREE.Group();
  santaCapGroup.position.set(0, 0.68, 0.02);
  santaCapGroup.visible = false;
  overlayGroup.add(santaCapGroup);

  const hatBrimGeo = new THREE.TorusGeometry(0.72, 0.12, 10, 24);
  hatBrimGeo.rotateX(Math.PI / 2);
  const hatBrimWireGeo = new THREE.WireframeGeometry(hatBrimGeo);
  const hatBrimMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.35,
    metalness: 0.25,
    roughness: 0.5,
    transparent: true,
    opacity: 0.42,
    flatShading: true,
  });
  const hatBrimMesh = new THREE.Mesh(hatBrimGeo, hatBrimMat);
  const hatBrimWire = new THREE.LineSegments(hatBrimWireGeo, overlayWireWhite);

  // Curved multi-segment festive cone leaning playfully to the side
  const hatConeGeo = new THREE.ConeGeometry(0.68, 1.05, 16, 4);
  const hatPos = hatConeGeo.attributes.position;
  for (let i = 0; i < hatPos.count; i++) {
    const y = hatPos.getY(i); // -0.525 .. +0.525
    const hNorm = (y + 0.525) / 1.05;
    // Playful Santa cap droop to the right
    hatPos.setX(i, hatPos.getX(i) + hNorm * hNorm * 0.48);
    hatPos.setZ(i, hatPos.getZ(i) - hNorm * hNorm * 0.14);
  }
  hatConeGeo.computeVertexNormals();
  const hatConeWireGeo = new THREE.WireframeGeometry(hatConeGeo);
  const hatConeMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.52,
    metalness: 0.45,
    roughness: 0.3,
    transparent: true,
    opacity: 0.34,
    flatShading: true,
  });
  const hatConeMesh = new THREE.Mesh(hatConeGeo, hatConeMat);
  hatConeMesh.position.y = 0.52;
  const hatConeWire = new THREE.LineSegments(hatConeWireGeo, overlayWireRed);
  hatConeWire.position.y = 0.52;

  const pomGeo = new THREE.IcosahedronGeometry(0.17, 1);
  const pomWireGeo = new THREE.WireframeGeometry(pomGeo);
  const pomMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    metalness: 0.85,
    roughness: 0.18,
    flatShading: true,
  });
  const pomGroup = new THREE.Group();
  pomGroup.position.set(0.52, 1.02, -0.15);
  pomGroup.add(new THREE.Mesh(pomGeo, pomMat), new THREE.LineSegments(pomWireGeo, overlayWireGold));

  santaCapGroup.add(hatBrimMesh, hatBrimWire, hatConeMesh, hatConeWire, pomGroup);
  disposables.push(
    hatBrimGeo,
    hatBrimWireGeo,
    hatBrimMat,
    hatConeGeo,
    hatConeWireGeo,
    hatConeMat,
    pomGeo,
    pomWireGeo,
    pomMat
  );

  // Overlay 2: Geomagnix Micro-Macro Mandelbulb Wireframe Lattice
  const mandelOverlayGroup = new THREE.Group();
  mandelOverlayGroup.visible = false;
  overlayGroup.add(mandelOverlayGroup);

  const macroMandelGeo = buildMandelbulbGeometry(1.12, 3);
  const macroMandelWireGeo = new THREE.WireframeGeometry(macroMandelGeo);
  const microMandelGeo = buildMandelbulbGeometry(0.84, 2);
  const microMandelWireGeo = new THREE.WireframeGeometry(microMandelGeo);
  const macroMandelLines = new THREE.LineSegments(macroMandelWireGeo, overlayWireCyan);
  const microMandelLines = new THREE.LineSegments(microMandelWireGeo, overlayWireGold);
  mandelOverlayGroup.add(macroMandelLines, microMandelLines);
  disposables.push(macroMandelGeo, macroMandelWireGeo, microMandelGeo, microMandelWireGeo);

  // Overlay 3: Stellated Prism Star Wireframe
  const prismStarGroup = new THREE.Group();
  prismStarGroup.visible = false;
  overlayGroup.add(prismStarGroup);

  const starGeoA = new THREE.TetrahedronGeometry(1.18, 0);
  const starGeoB = new THREE.TetrahedronGeometry(1.18, 0);
  starGeoB.rotateX(Math.PI);
  starGeoB.rotateY(Math.PI / 3);
  const starWireA = new THREE.EdgesGeometry(starGeoA, 1);
  const starWireB = new THREE.EdgesGeometry(starGeoB, 1);
  const starLinesA = new THREE.LineSegments(starWireA, overlayWireCyan);
  const starLinesB = new THREE.LineSegments(starWireB, overlayWireGold);
  prismStarGroup.add(starLinesA, starLinesB);
  disposables.push(starGeoA, starGeoB, starWireA, starWireB);

  // Overlay 4: Geodesic Sound Orb Wireframe
  const soundOrbGroup = new THREE.Group();
  soundOrbGroup.visible = false;
  overlayGroup.add(soundOrbGroup);

  const orbGeo = new THREE.IcosahedronGeometry(1.14, 2);
  const orbWireGeo = new THREE.WireframeGeometry(orbGeo);
  const orbEqRingGeo = new THREE.TorusGeometry(1.26, 0.012, 8, 48);
  const orbLines = new THREE.LineSegments(orbWireGeo, overlayWireCyan);
  const orbEqRing = new THREE.Mesh(orbEqRingGeo, accentInstMat);
  orbEqRing.rotation.x = Math.PI / 2;
  soundOrbGroup.add(orbLines, orbEqRing);
  disposables.push(orbGeo, orbWireGeo, orbEqRingGeo);

  // =========================================================================
  // PART C: FLOWTOUCH 3D RIPPLE RING FEEDBACK
  // =========================================================================
  const rippleGeo = new THREE.RingGeometry(0.08, 0.125, 28);
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(rippleGeo, rippleMat);
  const rippleMesh = new THREE.Mesh(rippleGeo, rippleMat);
  rippleMesh.renderOrder = 8;
  group.add(rippleMesh);

  let touchImpulse = 0;
  let lastTouchedZone: FlowTouchZone | null = null;
  const rippleNormal = new THREE.Vector3();

  return {
    group,
    touchCollider,
    triggerTouchRipple: (localPoint: THREE.Vector3, zone: FlowTouchZone) => {
      touchImpulse = 1.0;
      lastTouchedZone = zone;
      rippleMesh.position.copy(localPoint).multiplyScalar(1.04);
      rippleNormal.copy(localPoint).normalize();
      rippleMesh.lookAt(
        rippleMesh.position.x + rippleNormal.x,
        rippleMesh.position.y + rippleNormal.y,
        rippleMesh.position.z + rippleNormal.z
      );
      rippleMesh.scale.setScalar(0.75);
    },
    update: ({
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
      explodeAmount,
    }) => {
      instrumentsGroup.visible = instrumentMesh;

      // Resolve active Spectral Rhythm Expression
      const activeExpr: Exclude<SpectralExpression, "auto"> =
        spectralExpression !== "auto"
          ? spectralExpression
          : cuckooIntensity > 0.25
          ? "cuckoo"
          : apexIntensity > 0.55
          ? "divine"
          : spectrum.bass > 0.52
          ? "hyper"
          : spectrum.treble > 0.34
          ? "joy"
          : "trance";

      // Apply instrument material style + wireframe toggle
      primaryInstMat.wireframe = instrumentWireframe;
      accentInstMat.wireframe = instrumentWireframe;

      if (instrumentStyle === "brass") {
        primaryInstMat.color.set("#F59E0B");
        primaryInstMat.emissive.set("#D97706");
        accentInstMat.color.set("#FB7185");
        accentInstMat.emissive.set("#E11D48");
        wireLineMat.color.set("#FEF3C7");
      } else if (instrumentStyle === "wire") {
        primaryInstMat.color.copy(primaryColor);
        primaryInstMat.emissive.copy(primaryColor);
        primaryInstMat.wireframe = true;
        accentInstMat.color.copy(accentColor);
        accentInstMat.emissive.copy(accentColor);
        accentInstMat.wireframe = true;
        wireLineMat.color.copy(primaryColor);
      } else {
        primaryInstMat.color.copy(primaryColor);
        primaryInstMat.emissive.copy(primaryColor);
        accentInstMat.color.copy(accentColor);
        accentInstMat.emissive.copy(accentColor);
        wireLineMat.color.set("#E0F2FE");
      }

      // Radiant golden shift during 18-minute Apex "Facial Spatial Divine" alignment
      const divineBoost = activeExpr === "divine" ? Math.max(0.75, apexIntensity) : apexIntensity * 0.6;
      if (divineBoost > 0.05) {
        primaryInstMat.emissiveIntensity = 0.65 + divineBoost * 0.95;
        accentInstMat.emissiveIntensity = 0.8 + divineBoost * 1.1;
      } else {
        primaryInstMat.emissiveIntensity = 0.65;
        accentInstMat.emissiveIntensity = 0.8;
      }

      overlayWireCyan.color.copy(primaryColor);
      overlayWireGold.color.copy(accentColor);

      // Decay FlowTouch ripple
      if (touchImpulse > 0.005) {
        touchImpulse = Math.max(0, touchImpulse - delta * 2.4);
        rippleMat.opacity = touchImpulse * 0.9;
        rippleMat.color.copy(accentColor);
        const s = 0.8 + (1 - touchImpulse) * 2.4;
        rippleMesh.scale.setScalar(s);
      } else {
        rippleMat.opacity = 0;
      }

      // Animate 3D Instrument Face Mesh to real-time FFT spectrum + Spectral Rhythm Expression + FlowTouch
      if (instrumentMesh) {
        const expOffset = explodeAmount * 0.24 + divineBoost * 0.06;
        const bass = spectrum.bass;
        const mid = spectrum.mid;
        const treble = spectrum.treble;

        // 1. Turntable / Cymbal Eyes — speed, symmetry & playful Cuckoo wink
        const spinMult = activeExpr === "hyper" ? 1.85 : activeExpr === "trance" ? 0.48 : 1.0;
        const spinRate =
          (1.6 + treble * 7.5 + (lastTouchedZone === "eye_l" || lastTouchedZone === "eye_r" ? touchImpulse * 6 : 0)) *
          spinMult;
        leftEye.platter.rotation.z += delta * spinRate;
        rightEye.platter.rotation.z -= delta * spinRate;

        const baseEyeScale =
          1.0 +
          treble * 0.24 +
          divineBoost * 0.14 +
          (lastTouchedZone === "eye_l" || lastTouchedZone === "eye_r" ? touchImpulse * 0.22 : 0);
        const cuckooWink =
          activeExpr === "cuckoo" ? 0.55 + 0.45 * Math.abs(Math.cos(elapsed * 8.5)) : 1.0;
        leftEye.eyeGrp.scale.set(baseEyeScale, baseEyeScale * cuckooWink, baseEyeScale);
        rightEye.eyeGrp.scale.setScalar(baseEyeScale);
        leftEye.eyeGrp.position.x = -0.25 - divineBoost * 0.035;
        rightEye.eyeGrp.position.x = 0.25 + divineBoost * 0.035;
        leftEye.eyeGrp.position.z = 0.66 + expOffset;
        rightEye.eyeGrp.position.z = 0.66 + expOffset;

        // 2. Brass Horn Brows — Spectral Rhythm Expression posture
        const exprBrowLift =
          activeExpr === "divine"
            ? 0.085
            : activeExpr === "joy"
            ? 0.065
            : activeExpr === "hyper"
            ? -0.025
            : activeExpr === "cuckoo"
            ? 0.04
            : 0.0;
        const browLift =
          0.31 + exprBrowLift + mid * 0.095 + (lastTouchedZone === "brow" ? touchImpulse * 0.08 : 0);
        const cuckooAsym = activeExpr === "cuckoo" ? Math.sin(elapsed * 9.0) * 0.075 : 0;
        leftBrow.position.y = browLift + cuckooAsym;
        rightBrow.position.y = browLift - cuckooAsym * 0.5;
        leftBrow.position.z = 0.62 + expOffset;
        rightBrow.position.z = 0.62 + expOffset;

        const browTilt =
          activeExpr === "hyper"
            ? -0.24
            : activeExpr === "divine"
            ? 0.22
            : activeExpr === "joy"
            ? 0.16
            : activeExpr === "trance"
            ? 0.0
            : 0.1;
        leftBrow.rotation.z = 0.19 + browTilt + Math.sin(elapsed * 4.5) * 0.06 + mid * 0.14;
        rightBrow.rotation.z = 0.19 - browTilt - Math.sin(elapsed * 4.5) * 0.06 - mid * 0.14;

        // 3. Acoustic Tuning Fork Nose resonates with mids + divine lift
        const forkVib =
          Math.sin(elapsed * 32) *
          (0.008 + mid * 0.022 + (lastTouchedZone === "nose" ? touchImpulse * 0.035 : 0));
        leftProng.position.x = -0.046 - Math.abs(forkVib) - divineBoost * 0.01;
        rightProng.position.x = 0.046 + Math.abs(forkVib) + divineBoost * 0.01;
        noseGroup.position.z = 0.72 + expOffset + mid * 0.04;

        // 4. 9-Key Curved Piano Mouth — Spectral Rhythm Expression + live 9-band FFT!
        mouthGroup.position.z = 0.62 + expOffset;
        for (let i = 0; i < pianoKeys.length; i++) {
          const key = pianoKeys[i];
          const t = (i - 4) / 4; // -1..+1
          const band = spectrum.bands[i] ?? 0;
          const touchBoost = lastTouchedZone === "mouth" ? touchImpulse * 0.55 : 0;
          const level = Math.min(1.3, band + touchBoost + divineBoost * 0.22);

          // Expression-driven mouth curvature
          let exprY = key.baseY;
          let exprScaleY = 0.85 + level * 1.45;
          if (activeExpr === "divine") {
            exprY = t * t * 0.135 + 0.02; // Luminous wide golden smile
            exprScaleY = 0.95 + level * 1.35 + (1 - Math.abs(t)) * 0.35;
          } else if (activeExpr === "joy") {
            exprY = t * t * 0.15 + Math.sin(elapsed * 6 + i * 0.4) * 0.015;
          } else if (activeExpr === "hyper") {
            exprY = -0.02 + Math.abs(t) * 0.06;
            exprScaleY = 1.05 + level * 1.95;
          } else if (activeExpr === "trance") {
            exprY = Math.sin(elapsed * 3.8 + i * 0.65) * 0.045;
            exprScaleY = 0.8 + level * 1.1;
          } else if (activeExpr === "cuckoo") {
            // Round "O" chime bounce concentrated in center keys!
            const centerWeight = Math.max(0, 1 - Math.abs(t) * 1.4);
            const chimePulse = Math.abs(Math.sin(elapsed * 10.5));
            exprY = key.baseY * 0.5 - centerWeight * 0.04 * chimePulse;
            exprScaleY = 0.75 + centerWeight * (1.2 + chimePulse * 1.2) + level * 0.7;
          }

          key.pivot.position.y = exprY;
          key.mesh.scale.y = exprScaleY;
          key.pivot.position.z = key.baseZ + level * 0.085;
          key.mat.wireframe = instrumentWireframe || instrumentStyle === "wire";
          key.mat.emissive.copy(
            divineBoost > 0.5 ? accentColor : i % 2 === 0 ? primaryColor : accentColor
          );
          key.mat.emissiveIntensity = 0.35 + level * 1.65 + divineBoost * 0.5;
        }

        // 5. Cheek Bass Drum Pads pump outward on low frequencies + divine symmetry expansion
        const cheekPump =
          1.0 +
          bass * 0.42 +
          divineBoost * 0.18 +
          (lastTouchedZone === "cheek_l" || lastTouchedZone === "cheek_r" ? touchImpulse * 0.35 : 0);
        leftCheek.scale.set(cheekPump, cheekPump, 1.0 + bass * 0.5);
        rightCheek.scale.set(cheekPump, cheekPump, 1.0 + bass * 0.5);
        leftCheek.position.x = -0.53 - expOffset * 0.8 - divineBoost * 0.05;
        rightCheek.position.x = 0.53 + expOffset * 0.8 + divineBoost * 0.05;
      }

      // Animate Superimposed 3D Wireframe Objects
      santaCapGroup.visible = wireframeOverlay === "santa_cap";
      mandelOverlayGroup.visible = wireframeOverlay === "mandel_lattice";
      prismStarGroup.visible = wireframeOverlay === "prism_star";
      soundOrbGroup.visible = wireframeOverlay === "sound_orb";

      if (santaCapGroup.visible) {
        santaCapGroup.position.y = 0.68 + explodeAmount * 0.25 + spectrum.bass * 0.07;
        santaCapGroup.rotation.z = Math.sin(elapsed * 2.6) * 0.065;
        pomGroup.position.y = 1.02 + Math.sin(elapsed * 5.2) * 0.055 + spectrum.treble * 0.08;
        pomGroup.rotation.y = elapsed * 2.2;
      }

      if (mandelOverlayGroup.visible) {
        const macroS = 1.0 + spectrum.bass * 0.18 + explodeAmount * 0.22;
        const microS = 1.0 + spectrum.treble * 0.22;
        macroMandelLines.scale.setScalar(macroS);
        microMandelLines.scale.setScalar(microS);
        macroMandelLines.rotation.y = elapsed * 0.42;
        macroMandelLines.rotation.x = Math.sin(elapsed * 0.65) * 0.22;
        microMandelLines.rotation.y = -elapsed * 0.78;
        microMandelLines.rotation.z = elapsed * 0.35;
      }

      if (prismStarGroup.visible) {
        const s = 1.0 + spectrum.energy * 0.2 + explodeAmount * 0.25;
        prismStarGroup.scale.setScalar(s);
        starLinesA.rotation.y = elapsed * 0.6;
        starLinesA.rotation.x = elapsed * 0.32;
        starLinesB.rotation.y = -elapsed * 0.52;
        starLinesB.rotation.z = elapsed * 0.4;
      }

      if (soundOrbGroup.visible) {
        const s = 1.0 + spectrum.energy * 0.24 + explodeAmount * 0.25;
        orbLines.scale.setScalar(s);
        orbLines.rotation.y = elapsed * 0.35;
        orbLines.rotation.x = Math.sin(elapsed * 0.5) * 0.18;
        orbEqRing.scale.setScalar(1.0 + spectrum.bass * 0.26);
        orbEqRing.rotation.z = elapsed * 1.1;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
