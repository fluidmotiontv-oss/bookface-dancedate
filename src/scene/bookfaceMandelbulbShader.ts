import * as THREE from "three";

export interface MandelbulbOverlayRig {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  update: (params: {
    elapsed: number;
    bass?: number;
    mids?: number;
    highs?: number;
    touch?: number;
  }) => void;
  dispose: () => void;
}

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPos;
  varying vec3 vViewDir;
  uniform float uTime;
  uniform float uBass;
  uniform float uMids;
  uniform float uTouch;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);

    // Micro-macra fold displacement layered over the pedestal relief mesh
    vec3 p = position;
    float fold = sin(p.x * 14.0 + uTime * 1.4) * cos(p.y * 12.0 - uTime * 1.1);
    float bulb = pow(abs(sin(length(p.xy) * 9.0 - uTime * 2.2)), 2.0);
    float disp = (fold * (0.03 + uMids * 0.08)) + (bulb * (0.02 + uBass * 0.12)) + (uTouch * 0.06);

    p += normal * disp;
    vPos = p;
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPos;
  varying vec3 vViewDir;

  uniform float uTime;
  uniform float uBass;
  uniform float uMids;
  uniform float uHighs;
  uniform float uTouch;

  // Lightweight Mandelbulb-style orbit trap approximation (bounded 4 iterations)
  float mandelbulbTrap(vec3 p) {
    vec3 z = p;
    float dr = 1.0;
    float r = 0.0;
    float power = 6.0 + uMids * 4.0;

    for (int i = 0; i < 4; i++) {
      r = length(z);
      if (r > 2.0) break;

      float theta = acos(clamp(z.z / max(r, 0.0001), -1.0, 1.0));
      float phi = atan(z.y, z.x);
      dr = pow(r, power - 1.0) * power * dr + 1.0;

      float zr = pow(r, power);
      theta *= power;
      phi *= power;

      z = zr * vec3(
        sin(theta) * cos(phi),
        sin(phi) * sin(theta),
        cos(theta)
      ) + p;
    }
    return clamp(0.5 * log(max(r, 0.0001)) * r / max(dr, 0.0001), 0.0, 1.0);
  }

  void main() {
    float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);

    vec3 probe = vPos * 1.65 + vec3(0.0, 0.0, uTime * 0.25);
    float trap = mandelbulbTrap(probe);

    // Geomagnix lattice bands
    float grid = smoothstep(0.88, 0.99, abs(sin((vUv.x * 26.0) + uTime * 0.6))) * 0.35
               + smoothstep(0.88, 0.99, abs(sin((vUv.y * 26.0) - uTime * 0.5))) * 0.35;

    vec3 cyan = vec3(0.0, 1.0, 0.9);
    vec3 gold = vec3(1.0, 0.78, 0.35);
    vec3 mag  = vec3(0.78, 0.35, 1.0);

    vec3 col = mix(cyan, gold, clamp(trap * 1.4 + uMids * 0.5, 0.0, 1.0));
    col = mix(col, mag, clamp(uHighs * 0.8 + uTouch * 0.5, 0.0, 1.0));
    col += (fresnel * 0.55 + grid * (0.2 + uBass * 0.6)) * vec3(0.8, 0.95, 1.0);

    // Soft elliptical fade so the additive Mandelbulb shell blends gracefully over the 3D face
    vec2 centered = (vUv - 0.5) * vec2(2.05, 1.95);
    float radialFade = 1.0 - smoothstep(0.78, 1.02, length(centered));

    float alpha = clamp((0.20 + fresnel * 0.42 + trap * 0.28 + uTouch * 0.25) * radialFade, 0.0, 0.82);
    if (alpha < 0.01) discard;

    gl_FragColor = vec4(col, alpha);
  }
`;

export function createMandelbulbOverlay(geometry: THREE.BufferGeometry): MandelbulbOverlayRig {
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBass: { value: 0 },
      uMids: { value: 0 },
      uHighs: { value: 0 },
      uTouch: { value: 0 },
    },
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "bookface_mandelbulb_shell";
  mesh.scale.setScalar(1.03);
  mesh.renderOrder = 7;

  return {
    mesh,
    material,
    update: ({ elapsed, bass = 0, mids = 0, highs = 0, touch = 0 }) => {
      material.uniforms.uTime.value = elapsed;
      material.uniforms.uBass.value = bass;
      material.uniforms.uMids.value = mids;
      material.uniforms.uHighs.value = highs;
      material.uniforms.uTouch.value = touch;
    },
    dispose: () => {
      material.dispose();
    },
  };
}
