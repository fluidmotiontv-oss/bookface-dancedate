import * as THREE from "three";

export interface ProjectorPedestalRig {
  group: THREE.Group;
  beamMaterial: THREE.ShaderMaterial;
  emitterRing: THREE.Mesh;
  emitterMaterial: THREE.MeshStandardMaterial;
  update: (
    elapsed: number,
    kick: number,
    primaryColor: THREE.Color,
    intensity: number,
    glitchFx: boolean
  ) => void;
  dispose: () => void;
}

function createStageFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#080C14";
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  // Radial vignette
  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.48);
  grad.addColorStop(0, "rgba(6, 182, 212, 0.14)");
  grad.addColorStop(0.45, "rgba(15, 23, 42, 0.12)");
  grad.addColorStop(1, "rgba(7, 9, 15, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric calibration rings
  ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
  ctx.lineWidth = 1.5;
  for (let r = 90; r <= 460; r += 74) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Radial precision spokes (12 compass marks)
  ctx.strokeStyle = "rgba(148, 163, 184, 0.09)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90);
    ctx.lineTo(cx + Math.cos(a) * 460, cy + Math.sin(a) * 460);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 18, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(0, 0, 0, 0.82)");
  grad.addColorStop(0.65, "rgba(0, 0, 0, 0.38)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the composite 9-part D9FMTV Holographic Camera & Emitter Pedestal,
 * grounded flush on y = 0 with optical lenses, brushed titanium plinth,
 * crystal emitter dome, and volumetric projection beam.
 */
export function createProjectorPedestal(
  isSoftwareGl: boolean,
  maxAnisotropy: number
): ProjectorPedestalRig {
  const group = new THREE.Group();
  group.name = "D9FMTV_Projector_Pedestal";

  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Studio Stage Floor Plane (y = 0)
  const floorTex = createStageFloorTexture(maxAnisotropy);
  disposables.push(floorTex);
  const floorGeo = new THREE.CircleGeometry(11, 64);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.72,
    metalness: 0.18,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  disposables.push(floorGeo, floorMat);
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // 2. Contact Shadow beneath pedestal (offset +0.015 on Y to prevent Z-fighting)
  const shadowTex = createContactShadowTexture();
  disposables.push(shadowTex);
  const shadowGeo = new THREE.PlaneGeometry(3.8, 3.8);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  disposables.push(shadowGeo, shadowMat);
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.015;
  group.add(shadowMesh);

  // 3. Primary Silhouette: Hexagonal Beveled Brushed-Titanium Plinth
  const hexShape = new THREE.Shape();
  const hexRadius = 1.38;
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const x = Math.cos(angle) * hexRadius;
    const y = Math.sin(angle) * hexRadius;
    if (i === 0) hexShape.moveTo(x, y);
    else hexShape.lineTo(x, y);
  }
  hexShape.closePath();

  const plinthGeo = new THREE.ExtrudeGeometry(hexShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  plinthGeo.rotateX(-Math.PI / 2);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x1e2532,
    metalness: 0.82,
    roughness: 0.34,
  });
  disposables.push(plinthGeo, plinthMat);
  const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
  plinthMesh.position.y = 0.05;
  plinthMesh.castShadow = true;
  plinthMesh.receiveShadow = true;
  group.add(plinthMesh);

  // 4. Secondary Read: Stepped Machined Aluminum Collar (LatheGeometry)
  const lathePoints = [
    new THREE.Vector2(0.55, 0.0),
    new THREE.Vector2(1.06, 0.0),
    new THREE.Vector2(1.02, 0.14),
    new THREE.Vector2(0.84, 0.19),
    new THREE.Vector2(0.76, 0.14),
    new THREE.Vector2(0.55, 0.12),
  ];
  const collarGeo = new THREE.LatheGeometry(lathePoints, 48);
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.92,
    roughness: 0.18,
  });
  disposables.push(collarGeo, collarMat);
  const collarMesh = new THREE.Mesh(collarGeo, collarMat);
  collarMesh.position.y = 0.32;
  collarMesh.castShadow = true;
  collarMesh.receiveShadow = true;
  group.add(collarMesh);

  // 5. Recessed Emissive Optical Emitter Ring
  const emitterRingGeo = new THREE.TorusGeometry(0.68, 0.032, 16, 64);
  emitterRingGeo.rotateX(Math.PI / 2);
  const emitterMaterial = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.4,
  });
  disposables.push(emitterRingGeo, emitterMaterial);
  const emitterRing = new THREE.Mesh(emitterRingGeo, emitterMaterial);
  emitterRing.position.y = 0.48;
  group.add(emitterRing);

  // 6. Central Optical Collimator Crystal Dome
  const domeGeo = new THREE.SphereGeometry(0.54, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.48);
  const domeMat = new THREE.MeshPhysicalMaterial({
    color: 0xb8f4ff,
    roughness: 0.08,
    metalness: 0.1,
    transmission: isSoftwareGl ? 0 : 0.78,
    transparent: true,
    opacity: isSoftwareGl ? 0.38 : 0.92,
    ior: 1.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    depthWrite: false,
  });
  disposables.push(domeGeo, domeMat);
  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  domeMesh.position.y = 0.36;
  domeMesh.renderOrder = 2;
  group.add(domeMesh);

  // 7, 8, 9. Three Articulated D9FMTV Depth-Camera Sensor Pods around the plinth
  const strutGeo = new THREE.BoxGeometry(0.11, 0.36, 0.14);
  const housingGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.22, 20);
  housingGeo.rotateX(Math.PI / 2);
  const lensGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.04, 20);
  lensGeo.rotateX(Math.PI / 2);
  const accentTrimGeo = new THREE.TorusGeometry(0.078, 0.011, 10, 24);

  const strutMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.65,
    roughness: 0.45,
  });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x0891b2,
    metalness: 0.2,
    roughness: 0.06,
    clearcoat: 1.0,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.35,
  });
  disposables.push(strutGeo, housingGeo, lensGeo, accentTrimGeo, strutMat, lensMat);

  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const podGroup = new THREE.Group();
    podGroup.position.set(Math.cos(angle) * 1.12, 0.32, Math.sin(angle) * 1.12);
    podGroup.lookAt(0, 1.85, 0);

    const strut = new THREE.Mesh(strutGeo, strutMat);
    strut.position.set(0, 0.12, -0.04);
    strut.castShadow = true;
    podGroup.add(strut);

    const housing = new THREE.Mesh(housingGeo, collarMat);
    housing.position.set(0, 0.26, 0.04);
    housing.castShadow = true;
    podGroup.add(housing);

    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.position.set(0, 0.26, 0.15);
    podGroup.add(lens);

    const trim = new THREE.Mesh(accentTrimGeo, emitterMaterial);
    trim.position.set(0, 0.26, 0.165);
    podGroup.add(trim);

    group.add(podGroup);
  }

  // 10. Volumetric Upward Holographic Projection Beam Cone
  const beamGeo = new THREE.CylinderGeometry(1.75, 0.56, 3.25, 48, 1, true);
  const beamMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color("#06B6D4") },
      uIntensity: { value: 0.85 },
      uKick: { value: 0 },
      uGlitchFx: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uKick;
      uniform float uGlitchFx;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;

      float hash1(float n) {
        return fract(sin(n) * 43758.5453123);
      }

      void main() {
        vec3 viewDir = normalize(vViewPos);
        float edgeFade = pow(abs(dot(vNormal, viewDir)), 0.7);
        float verticalFade = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
        float scanFreq = mix(55.0, 140.0, uGlitchFx);
        float scan = mix(0.82, 0.62, uGlitchFx) + mix(0.18, 0.38, uGlitchFx) * sin(vUv.y * scanFreq - uTime * mix(5.0, 14.0, uGlitchFx));

        // Intermittent horizontal glitch slice + chromatic fringe when uGlitchFx is active
        float band = floor(vUv.y * 28.0 + floor(uTime * 11.0));
        float slice = step(0.84, hash1(band)) * uGlitchFx;
        float rays = 0.78 + 0.22 * sin((vUv.x + slice * 0.08) * 37.699 + uTime * 1.1);

        vec3 chromaShift = vec3(
          sin(vUv.y * 42.0 + uTime * 9.0) * 0.5 + 0.5,
          0.3,
          cos(vUv.y * 42.0 - uTime * 8.0) * 0.5 + 0.5
        );
        vec3 beamRgb = mix(uColor, uColor * 0.75 + chromaShift * 0.65, uGlitchFx * (0.45 + slice * 0.55));

        float alpha = verticalFade * edgeFade * scan * rays * (0.24 + uKick * 0.08 + slice * 0.18) * uIntensity;
        gl_FragColor = vec4(beamRgb * (1.1 + uKick * 0.35), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(beamGeo, beamMaterial);
  const beamMesh = new THREE.Mesh(beamGeo, beamMaterial);
  beamMesh.position.y = 2.08;
  beamMesh.renderOrder = 3;
  group.add(beamMesh);

  return {
    group,
    beamMaterial,
    emitterRing,
    emitterMaterial,
    update: (elapsed, kick, primaryColor, intensity, glitchFx) => {
      beamMaterial.uniforms.uTime.value = elapsed;
      beamMaterial.uniforms.uKick.value = kick;
      beamMaterial.uniforms.uIntensity.value = intensity;
      beamMaterial.uniforms.uGlitchFx.value = glitchFx ? 1.0 : 0.0;
      beamMaterial.uniforms.uColor.value.copy(primaryColor);

      emitterMaterial.color.copy(primaryColor);
      emitterMaterial.emissive.copy(primaryColor);
      emitterMaterial.emissiveIntensity = (1.35 + kick * 1.1) * intensity;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
