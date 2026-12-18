// modules/bookface_pedestal.js
// Standalone Three.js ES module for Aetheria / fluidmotiontv.site pedestals
import * as THREE from 'three';
import { createMandelbulbOverlay } from './bookface_mandelbulb_shader.js';

export function createBookfacePedestal({
  scene,
  position = new THREE.Vector3(0, 1.4, 0),
  defaultMp3 = './audio/dawn1music.mp3',
  camera,
  domElement
}) {
  const group = new THREE.Group();
  group.name = 'bookface_it_pedestal';
  group.position.copy(position);
  scene.add(group);

  // 1. Wireframe Face Mesh (low-poly for Quadro P620 / mobile smoothness)
  const geo = new THREE.PlaneGeometry(1.1, 1.35, 28, 34);
  const posAttr = geo.attributes.position;
  const baseZ = new Float32Array(posAttr.count);

  // Sculpt a subtle Mandelbulb-style facial dome / Santa silhouette preset
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const r = Math.sqrt(x * x * 1.4 + y * y);
    const dome = Math.max(0, 0.36 - r * 0.42);
    const fold = Math.sin(x * 8.0) * Math.cos(y * 7.0) * 0.045;
    baseZ[i] = dome + fold;
    posAttr.setZ(i, baseZ[i]);
  }
  geo.computeVertexNormals();

  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x00ffe5,
    wireframe: true,
    transparent: true,
    opacity: 0.85
  });
  const faceMesh = new THREE.Mesh(geo, wireMat);
  faceMesh.userData.isBookface = true;
  group.add(faceMesh);

  const bulbOverlay = createMandelbulbOverlay(geo);
  group.add(bulbOverlay.mesh);

  // 2. Orbiting Harmonic Instrument Nodes (432 Hz anchor cues)
  const nodes = [];
  const nodeGeo = new THREE.OctahedronGeometry(0.055, 0);
  const nodeBaseMat = new THREE.MeshBasicMaterial({ color: 0xffc857, wireframe: true });
  for (let i = 0; i < 6; i++) {
    const mat = nodeBaseMat.clone();
    const m = new THREE.Mesh(nodeGeo, mat);
    const angle = (i / 6) * Math.PI * 2;
    m.position.set(Math.cos(angle) * 0.72, Math.sin(angle) * 0.55, 0.12);
    group.add(m);
    nodes.push({ mesh: m, mat, angle, baseY: m.position.y });
  }
  nodeBaseMat.dispose();

  // 3. Web Audio API (local MP3 only, no Spotify/external embeds)
  const audioEl = new Audio(defaultMp3);
  audioEl.crossOrigin = 'anonymous';
  audioEl.loop = true;

  let audioCtx = null;
  let analyser = null;
  let dataArray = null;
  let sourceNode = null;
  let isPlaying = false;
  let activeObjectUrl = null;

  function ensureAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      dataArray = new Uint8Array(analyser.frequencyBinCount);
      sourceNode = audioCtx.createMediaElementSource(audioEl);
      sourceNode.connect(analyser);
      analyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function toggleAudio() {
    ensureAudio();
    if (isPlaying) {
      audioEl.pause();
      isPlaying = false;
    } else {
      audioEl.play().catch(() => {});
      isPlaying = true;
    }
    return isPlaying;
  }

  const TRACKS = ['./audio/dawn1music.mp3','./audio/peace-to-the-world.mp3','./audio/raw-power.mp3'];
  let trackIdx = 0; // BOOKFACE_AUTO_ADVANCE
  audioEl.loop = false;
  audioEl.addEventListener('ended', () => {
    trackIdx = (trackIdx + 1) % TRACKS.length;
    setTrack(TRACKS[trackIdx]);
    window.dispatchEvent(new CustomEvent('bookface:trackchange', { detail: { index: trackIdx, url: TRACKS[trackIdx] } }));
  });

  function setTrack(url) {
    ensureAudio();
    if (activeObjectUrl && activeObjectUrl !== url) {
      URL.revokeObjectURL(activeObjectUrl);
    }
    activeObjectUrl = url.startsWith('blob:') ? url : null;
    const i = TRACKS.indexOf(url); if (i !== -1) trackIdx = i;
    audioEl.src = url;
    audioEl.play().catch(() => {});
    isPlaying = true;
  }

  // 4. Selfie / Picture -> Vertex Displacement Mapper (Client-Side Canvas)
  function applyImageToFace(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const cvs = document.createElement('canvas');
        const cols = 29;
        const rows = 35;
        cvs.width = cols;
        cvs.height = rows;
        const ctx = cvs.getContext('2d');
        ctx.drawImage(img, 0, 0, cols, rows);
        const px = ctx.getImageData(0, 0, cols, rows).data;

        for (let i = 0; i < posAttr.count; i++) {
          const r = px[i * 4];
          const g = px[i * 4 + 1];
          const b = px[i * 4 + 2];
          const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          baseZ[i] = luma * 0.42;
          posAttr.setZ(i, baseZ[i]);
        }
        posAttr.needsUpdate = true;
        geo.computeVertexNormals();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // 5. FlowTouch Raycast Interaction (tap/drag plays 432 Hz tone & ripples mesh)
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let touchPulse = 0;

  function play432Pulse(freq = 432) {
    ensureAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.36);
  }

  function onPointerDown(ev) {
    if (!camera || !domElement) return;
    const rect = domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(faceMesh, false);
    if (hits.length > 0) {
      touchPulse = 1.0;
      const ratio = 1 + Math.round((hits[0].uv.y || 0.5) * 3) * (1 / 3);
      play432Pulse(432 * ratio);
    }
  }

  if (domElement) {
    domElement.addEventListener('pointerdown', onPointerDown);
  }

  // 6. Per-Frame Update Loop (call inside your existing requestAnimationFrame)
  function update(elapsed) {
    let bass = 0, mids = 0, highs = 0;
    if (analyser && isPlaying) {
      analyser.getByteFrequencyData(dataArray);
      for (let i = 0; i < 8; i++) bass += dataArray[i];
      for (let i = 8; i < 32; i++) mids += dataArray[i];
      for (let i = 32; i < 64; i++) highs += dataArray[i];
      bass /= (8 * 255);
      mids /= (24 * 255);
      highs /= (32 * 255);
    }

    // Decay FlowTouch ripple
    touchPulse *= 0.92;
    bulbOverlay.update({ elapsed, bass, mids, highs, touch: touchPulse });

    // Deform wireframe vertices by frequency band
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const wave =
        Math.sin(y * 6.0 + elapsed * 3.0) * bass * 0.14 +
        Math.cos(x * 7.0 - elapsed * 2.2) * mids * 0.08 +
        Math.sin((x + y) * 10.0 + elapsed * 5.0) * touchPulse * 0.1;
      posAttr.setZ(i, baseZ[i] + wave);
    }
    posAttr.needsUpdate = true;

    // Subtle color shift on highs
    wireMat.color.setHSL(0.48 + highs * 0.25, 0.95, 0.58);

    // Orbit harmonic instrument nodes
    nodes.forEach((n, idx) => {
      const a = n.angle + elapsed * (0.4 + mids * 1.2);
      n.mesh.position.x = Math.cos(a) * (0.72 + bass * 0.15);
      n.mesh.position.y = n.baseY + Math.sin(elapsed * 2 + idx) * 0.08;
      n.mesh.rotation.y += 0.02 + highs * 0.08;
    });

    faceMesh.rotation.y = Math.sin(elapsed * 0.35) * 0.18;
    bulbOverlay.mesh.rotation.y = faceMesh.rotation.y;
  }

  function dispose() {
    if (domElement) domElement.removeEventListener('pointerdown', onPointerDown);
    audioEl.pause();
    if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
    if (audioCtx) audioCtx.close().catch(() => {});
    bulbOverlay.dispose();
    geo.dispose();
    wireMat.dispose();
    nodeGeo.dispose();
    nodes.forEach((n) => n.mat.dispose());
  }

  return { group, update, toggleAudio, setTrack, applyImageToFace, dispose };
}
