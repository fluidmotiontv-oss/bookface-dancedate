import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { HoloBeatSynth } from "../audio/beatSynth";
import type { CameraPreset, HoloSceneState } from "../types/holo";
import { createHoloHeadAvatar, type HoloHeadRig } from "./holoHeadAvatar";
import { createMidAirInterface, type MidAirInterfaceRig, type MidAirPanelAction } from "./midAirInterface";
import { createProjectorPedestal, type ProjectorPedestalRig } from "./projectorPedestal";

const _primaryColor = new THREE.Color("#06B6D4");
const _accentColor = new THREE.Color("#F59E0B");
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  stage: { pos: [0, 2.55, 6.1], target: [0, 2.05, 0] },
  closeup: { pos: [0, 2.32, 3.15], target: [0, 2.22, 0] },
  overhead: { pos: [3.2, 5.2, 4.4], target: [0, 1.65, 0] },
  interface: { pos: [-2.4, 2.5, 5.2], target: [0, 2.2, 0] },
};

function detectSoftwareWebGL(): boolean {
  const probeCanvas = document.createElement("canvas");
  const gl = probeCanvas.getContext("webgl2");
  if (!gl) return true;
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export interface HoloStageCallbacks {
  onSelectMidAirPanel: (panel: MidAirPanelAction) => void;
  onContextLostChange?: (lost: boolean) => void;
}

export class HoloStageEngine {
  private container: HTMLElement;
  private beatSynth: HoloBeatSynth;
  private callbacks: HoloStageCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private clock: THREE.Clock;
  private raycaster: THREE.Raycaster;

  private pedestal: ProjectorPedestalRig;
  private holoHead: HoloHeadRig;
  private midAirUi: MidAirInterfaceRig;
  private rimLight: THREE.DirectionalLight;
  private emitterBounce: THREE.PointLight;
  private envTexture: THREE.Texture;
  private currentSelfieTexture: THREE.Texture | null = null;

  private state: HoloSceneState;
  private frameId = 0;
  private disposed = false;
  private isContextLost = false;
  private isTransitioningCamera = false;
  private lastRaycastMs = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private reactionImpulse = 0;
  private lastReactionNonce = 0;

  constructor(
    container: HTMLElement,
    initialState: HoloSceneState,
    beatSynth: HoloBeatSynth,
    callbacks: HoloStageCallbacks
  ) {
    this.container = container;
    this.state = initialState;
    this.beatSynth = beatSynth;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.raycaster.layers.set(1);

    // 1. Renderer setup (r160+ color pipeline + software WebGL guard)
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: "high-performance",
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 300);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    container.appendChild(this.renderer.domElement);

    // 2. Scene, horizon-matched FogExp2, and mandatory Studio RoomEnvironment PMREM
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#07090F");
    this.scene.fog = new THREE.FogExp2("#07090F", 0.055);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    // 3. Camera & OrbitControls
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    const startCam = CAMERA_PRESETS[initialState.cameraPreset];
    this.camera.position.set(...startCam.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...startCam.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 10.5;
    this.controls.minPolarAngle = 0.18;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.enablePan = false;
    this.controls.addEventListener("start", () => {
      this.isTransitioningCamera = false;
    });
    this.controls.update();

    // 4. Balanced 3-Point Studio Lighting (warm key + cool hemisphere fill + crisp rim)
    const hemiLight = new THREE.HemisphereLight(0x8ec5ff, 0x0f172a, 0.72);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.55);
    keyLight.position.set(4.5, 6.8, 5.2);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    this.rimLight = new THREE.DirectionalLight(initialState.rimColor, 1.25);
    this.rimLight.position.set(-4.2, 3.6, -4.5);
    this.scene.add(this.rimLight);

    this.emitterBounce = new THREE.PointLight(initialState.primaryColor, 1.8, 8, 1.6);
    this.emitterBounce.position.set(0, 0.9, 0);
    this.scene.add(this.emitterBounce);

    // 5. Composite 3D Assemblies
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.pedestal = createProjectorPedestal(this.isSoftwareGl, maxAnisotropy);
    this.scene.add(this.pedestal.group);

    this.holoHead = createHoloHeadAvatar();
    this.scene.add(this.holoHead.group);

    this.midAirUi = createMidAirInterface(maxAnisotropy);
    this.midAirUi.updateData(initialState);
    this.scene.add(this.midAirUi.group);

    // Pre-warm shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    window.addEventListener("resize", this.handleResize);
    this.renderer.domElement.addEventListener("pointermove", this.handlePointerMove);
    this.renderer.domElement.addEventListener("pointerdown", this.handlePointerDown);
    this.renderer.domElement.addEventListener("pointerup", this.handlePointerUp);
    this.renderer.domElement.addEventListener("webglcontextlost", this.handleContextLost);
    this.renderer.domElement.addEventListener("webglcontextrestored", this.handleContextRestored);

    this.tick();
  }

  getMaxAnisotropy(): number {
    return this.renderer.capabilities.getMaxAnisotropy();
  }

  updateState(nextState: HoloSceneState): void {
    const presetChanged = nextState.cameraPreset !== this.state.cameraPreset;
    const geometryChanged = nextState.geometryType !== this.state.geometryType;
    const duetChanged = nextState.duetPartner?.id !== this.state.duetPartner?.id;

    this.state = nextState;

    if (geometryChanged) {
      this.holoHead.setGeometryType(nextState.geometryType);
    }
    if (duetChanged) {
      this.holoHead.setDuetPartner(nextState.duetPartner);
    }
    if (presetChanged) {
      const target = CAMERA_PRESETS[nextState.cameraPreset];
      _camGoalPos.set(...target.pos);
      _camGoalTarget.set(...target.target);
      this.isTransitioningCamera = true;
    }
    if (nextState.reactionNonce !== this.lastReactionNonce) {
      this.lastReactionNonce = nextState.reactionNonce;
      this.reactionImpulse = 1.0;
    }

    this.rimLight.color.set(nextState.rimColor);
    this.emitterBounce.color.set(nextState.primaryColor);
    this.midAirUi.updateData(nextState);
  }

  setSelfieTexture(texture: THREE.Texture | null): void {
    if (this.currentSelfieTexture && this.currentSelfieTexture !== texture) {
      this.currentSelfieTexture.dispose();
    }
    this.currentSelfieTexture = texture;
    this.holoHead.setSelfieTexture(texture);
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 300);
    const height = Math.max(this.container.clientHeight, 300);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerMove = (e: PointerEvent): void => {
    const now = performance.now();
    if (now - this.lastRaycastMs < 55) return;
    this.lastRaycastMs = now;

    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.midAirUi.interactables, false);
    if (hits.length > 0) {
      const action = hits[0].object.userData.panelAction as MidAirPanelAction | undefined;
      this.midAirUi.setHovered(action ?? null);
      this.renderer.domElement.style.cursor = "pointer";
    } else {
      this.midAirUi.setHovered(null);
      this.renderer.domElement.style.cursor = "grab";
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent): void => {
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 6) return; // Dragged orbit, not a click

    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.midAirUi.interactables, false);
    if (hits.length > 0) {
      const action = hits[0].object.userData.panelAction as MidAirPanelAction | undefined;
      if (action) {
        this.callbacks.onSelectMidAirPanel(action);
      }
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.isContextLost = true;
    this.callbacks.onContextLostChange?.(true);
  };

  private handleContextRestored = (): void => {
    this.isContextLost = false;
    this.callbacks.onContextLostChange?.(false);
    this.tick();
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed || this.isContextLost) return;

    const delta = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.getElapsedTime();
    const { beatPhase, kickEnvelope, barPhase } = this.beatSynth.sampleRhythm(performance.now());

    _primaryColor.set(this.state.primaryColor);
    _accentColor.set(this.state.accentColor);

    if (this.isTransitioningCamera) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camGoalPos.x, 5.5, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camGoalPos.y, 5.5, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camGoalPos.z, 5.5, delta);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _camGoalTarget.x, 5.5, delta);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _camGoalTarget.y, 5.5, delta);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _camGoalTarget.z, 5.5, delta);
      if (
        this.camera.position.distanceTo(_camGoalPos) < 0.03 &&
        this.controls.target.distanceTo(_camGoalTarget) < 0.03
      ) {
        this.isTransitioningCamera = false;
      }
    }

    this.controls.update();

    this.pedestal.update(
      elapsed,
      this.state.isDancing ? kickEnvelope : 0,
      _primaryColor,
      this.state.projectionIntensity
    );

    this.reactionImpulse = Math.max(0, this.reactionImpulse - delta * 0.72);

    this.holoHead.update({
      elapsed,
      delta,
      kick: kickEnvelope,
      beatPhase,
      barPhase,
      primaryColor: _primaryColor,
      accentColor: _accentColor,
      danceStyle: this.state.danceStyle,
      isDancing: this.state.isDancing,
      explodeAmount: this.state.explodeAmount,
      projectionIntensity: this.state.projectionIntensity,
      faceAbstraction: this.state.faceAbstraction,
      headScale: this.state.headScale,
      showCrown: this.state.showCrown,
      showFins: this.state.showFins,
      rosNodeMode: this.state.rosNodeMode,
      reactionImpulse: this.reactionImpulse,
      reactionKind: this.state.reactionKind,
    });

    this.midAirUi.update(
      elapsed,
      delta,
      this.state.isDancing ? kickEnvelope : 0,
      _primaryColor
    );

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = window.requestAnimationFrame(this.tick);
    }
  };

  dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener("resize", this.handleResize);
    this.renderer.domElement.removeEventListener("pointermove", this.handlePointerMove);
    this.renderer.domElement.removeEventListener("pointerdown", this.handlePointerDown);
    this.renderer.domElement.removeEventListener("pointerup", this.handlePointerUp);
    this.renderer.domElement.removeEventListener("webglcontextlost", this.handleContextLost);
    this.renderer.domElement.removeEventListener("webglcontextrestored", this.handleContextRestored);

    this.controls.dispose();
    this.pedestal.dispose();
    this.holoHead.dispose();
    this.midAirUi.dispose();
    this.envTexture.dispose();
    if (this.currentSelfieTexture) {
      this.currentSelfieTexture.dispose();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
