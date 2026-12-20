import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import {
  AnimationKeyframe, CameraPreset, CustomAssetDefinition, SceneObjectSpec,
  SceneSpec, TransformMode, Vector3Tuple,
} from '../shared-contracts/scene-types';
import { disposeObject3D } from './procedural-models';
import { applyLightingConfig, createStudioLighting, StudioRig } from './studio-lighting';
import {
  createConfiguredRenderer, dampVector3, detectSoftwareWebGL,
  getCameraPresetCoordinates, raycastObjectId, scheduleAfterDraw,
} from './camera-presets';
import { SceneAnimationManager } from './animation-mixer-manager';
import {
  bakeObjectPresetKeyframes, collectExportAnimationClips, ImportedModelBundle, listAnimatableParts,
} from './animation-presets';
import { reconcileSceneObjects } from './scene-reconciler';
import { applyVrmMaterialColors } from './vrm-materials';

export interface ViewportCallbacks {
  onSelectObject: (objectId: string | null) => void;
  onTransformObject: (objectId: string, position: Vector3Tuple, rotation: Vector3Tuple, scale: Vector3Tuple) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

export class ViewportController {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly orbitControls: OrbitControls;
  readonly transformControls: TransformControls;
  readonly objectsGroup = new THREE.Group();
  private readonly rig: StudioRig;
  private readonly isSoftwareGl: boolean;
  private readonly meshMap = new Map<string, THREE.Object3D>();
  private readonly specMap = new Map<string, SceneObjectSpec>();
  private readonly assetRevMap = new Map<string, string>();
  private readonly importedModels: Map<string, ImportedModelBundle>;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly animManager = new SceneAnimationManager();
  private callbacks: ViewportCallbacks;
  private readOnly = false;
  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private camAnimTarget: { pos: THREE.Vector3; look: THREE.Vector3 } | null = null;
  private lastTickTime = performance.now();
  private pointerDownPos = { x: 0, y: 0 };

  constructor(
    private readonly container: HTMLElement,
    importedModels: Map<string, ImportedModelBundle>,
    callbacks: ViewportCallbacks
  ) {
    this.importedModels = importedModels;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = createConfiguredRenderer(container, this.isSoftwareGl);
    const aspect = Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 200);
    this.camera.position.set(5.4, 3.8, 6.2);
    this.orbitControls = new OrbitControls(this.camera, this.renderer.domElement);
    this.orbitControls.enableDamping = !this.isSoftwareGl;
    this.orbitControls.dampingFactor = 0.06;
    this.orbitControls.maxPolarAngle = Math.PI / 2 - 0.02;
    this.orbitControls.minDistance = 1.5;
    this.orbitControls.maxDistance = 40;
    this.orbitControls.target.set(0, 0.9, 0);
    this.transformControls = new TransformControls(this.camera, this.renderer.domElement);
    this.scene.add(this.transformControls.getHelper(), this.objectsGroup);
    this.rig = createStudioLighting(this.scene, this.renderer, this.isSoftwareGl);
    if (!this.isSoftwareGl) this.renderer.compile(this.scene, this.camera);
    this.bindEvents();
    this.requestRender();
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    this.orbitControls.addEventListener('change', () => this.requestRender());
    this.orbitControls.addEventListener('start', () => { this.camAnimTarget = null; });
    this.transformControls.addEventListener('dragging-changed', (e) => { this.orbitControls.enabled = !e.value; });
    this.transformControls.addEventListener('change', () => this.requestRender());
    this.transformControls.addEventListener('objectChange', () => {
      const obj = this.transformControls.object;
      if (!obj?.userData.objectId) return;
      this.callbacks.onTransformObject(
        obj.userData.objectId as string,
        [obj.position.x, obj.position.y, obj.position.z],
        [obj.rotation.x, obj.rotation.y, obj.rotation.z],
        [obj.scale.x, obj.scale.y, obj.scale.z]
      );
    });
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.callbacks.onContextLost?.(); });
    dom.addEventListener('webglcontextrestored', () => { this.callbacks.onContextRestored?.(); this.requestRender(); });
    window.addEventListener('resize', this.onResize);
  }

  private onPointerDown = (e: PointerEvent): void => { this.pointerDownPos = { x: e.clientX, y: e.clientY }; };
  private onPointerUp = (e: PointerEvent): void => {
    if (this.readOnly || this.transformControls.dragging) return;
    if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 5) return;
    const hitId = raycastObjectId(e, this.renderer.domElement, this.camera, this.objectsGroup, this.raycaster, this.pointer);
    this.callbacks.onSelectObject(hitId);
  };
  private onResize = (): void => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.requestRender();
  };
  requestRender = (): void => {
    if (this.renderBusy) { this.renderDirty = true; return; }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      this.renderDirty = false;
      const now = performance.now();
      const dt = Math.min((now - this.lastTickTime) / 1000, 0.05);
      this.lastTickTime = now;
      let keepAnimating = this.animManager.update(dt);
      if (this.camAnimTarget) {
        const pDone = dampVector3(this.camera.position, this.camAnimTarget.pos, 7, dt);
        const tDone = dampVector3(this.orbitControls.target, this.camAnimTarget.look, 7, dt);
        if (pDone && tDone) this.camAnimTarget = null;
        else keepAnimating = true;
      }
      this.orbitControls.update();
      this.renderer.render(this.scene, this.camera);
      const done = () => { this.renderBusy = false; if (this.renderDirty || keepAnimating) this.requestRender(); };
      if (this.isSoftwareGl) scheduleAfterDraw(this.renderer, (id) => (this.frameId = id), done);
      else done();
    });
  };

  /** Pushes each imported VRM object's saved material tints and expression weights onto its live VRM. */
  private applyVrmCustomization(specs: SceneObjectSpec[]): void {
    for (const spec of specs) {
      const vrm = spec.importedAssetId ? this.importedModels.get(spec.importedAssetId)?.vrm : undefined;
      const wrapper = this.meshMap.get(spec.id);
      if (!vrm || !wrapper || !wrapper.getObjectByProperty('uuid', vrm.scene.uuid)) continue;

      applyVrmMaterialColors(vrm, spec.vrmMaterialColors);

      const manager = vrm.expressionManager;
      if (!manager) continue;
      for (const [name, weight] of Object.entries(spec.vrmExpressions ?? {})) {
        if (manager.getExpression(name)) manager.setValue(name, THREE.MathUtils.clamp(weight, 0, 1));
      }
    }
  }

  syncScene(
    sceneSpec: SceneSpec, selectedId: string | null, mode: TransformMode,
    readOnly: boolean, customAssets: CustomAssetDefinition[] = []
  ): void {
    this.readOnly = readOnly;
    const customMap = new Map(customAssets.map((a) => [a.id, a]));
    applyLightingConfig(this.rig, sceneSpec.lighting, this.scene, this.renderer, sceneSpec.showGrid, sceneSpec.background);
    reconcileSceneObjects(
      sceneSpec, this.objectsGroup, this.meshMap, this.specMap, this.importedModels,
      customMap, this.assetRevMap, this.transformControls, selectedId, mode, readOnly
    );
    this.applyVrmCustomization(sceneSpec.objects);
    this.animManager.syncObjects(
      sceneSpec.objects, this.meshMap, this.importedModels,
      Boolean(sceneSpec.animationPlaying), sceneSpec.animationTime
    );
    this.requestRender();
  }
  getAnimatableParts(objectId: string | null): string[] {
    if (!objectId) return [];
    const obj = this.meshMap.get(objectId);
    return obj ? listAnimatableParts(obj) : [];
  }
  getExportAnimations(): THREE.AnimationClip[] {
    return collectExportAnimationClips(this.objectsGroup, this.specMap, this.importedModels);
  }
  getSelectedAssetExportInfo(objectId: string | null): { group: THREE.Object3D; name: string; isHumanoid: boolean } | null {
    if (!objectId) return null;
    const obj = this.meshMap.get(objectId);
    if (!obj) return null;
    const spec = this.specMap.get(objectId);
    const kind = spec?.kind ?? '';
    const name = spec?.name ?? obj.name ?? 'asset';
    const isHumanoid = ['lily', 'anime-hero', 'chibi'].includes(kind) || name.toLowerCase().includes('lily') || name.toLowerCase().includes('hero') || name.toLowerCase().includes('chibi');
    return { group: obj, name, isHumanoid };
  }
  seekAnimationTime(seconds: number): void { this.animManager.seekTime(seconds); this.requestRender(); }
  bakeObjectPreset(spec: SceneObjectSpec): AnimationKeyframe[] {
    const obj = this.meshMap.get(spec.id);
    return obj ? bakeObjectPresetKeyframes(spec, obj) : [];
  }
  animateCameraPreset(preset: CameraPreset): void {
    const coords = getCameraPresetCoordinates(preset);
    this.camAnimTarget = { pos: new THREE.Vector3(...coords.position), look: new THREE.Vector3(...coords.target) };
    this.requestRender();
  }

  captureScreenshotDataUrl(): string {
    this.transformControls.getHelper().visible = false;
    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');
    if (!this.readOnly && this.transformControls.object) {
      this.transformControls.getHelper().visible = true;
      this.requestRender();
    }
    return dataUrl;
  }

  dispose(): void {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.animManager.dispose();
    window.removeEventListener('resize', this.onResize);
    this.orbitControls.dispose();
    this.transformControls.dispose();
    this.rig.envTexture.dispose();
    this.objectsGroup.traverse((c) => { if (c instanceof THREE.Mesh) disposeObject3D(c); });
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) this.container.removeChild(this.renderer.domElement);
  }
}
