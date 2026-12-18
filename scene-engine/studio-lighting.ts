import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LightingConfig, LightingPreset } from '../shared-contracts/scene-types';

export const PRESET_BACKGROUNDS: Record<LightingPreset, string> = {
  'studio-neutral': '#11151c',
  'warm-daylight': '#191c22',
  'night-rim': '#090b10',
};

export interface StudioRig {
  keyLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  grid: THREE.GridHelper;
  floorShadow: THREE.Mesh;
  envTexture: THREE.Texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 126);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.18)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createStudioLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): StudioRig {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  pmremGenerator.dispose();

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1a1f29, 0.9);
  hemiLight.position.set(0, 14, 0);

  const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
  keyLight.position.set(7, 11, 6);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 32;
  keyLight.shadow.camera.left = -9;
  keyLight.shadow.camera.right = 9;
  keyLight.shadow.camera.top = 9;
  keyLight.shadow.camera.bottom = -9;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;

  const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.15);
  rimLight.position.set(-7, 6, -8);

  const floorPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.ShadowMaterial({ opacity: 0.28 })
  );
  floorPlane.rotation.x = -Math.PI / 2;
  floorPlane.position.y = 0;
  floorPlane.receiveShadow = true;

  const floorShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.y = 0.003;

  const grid = new THREE.GridHelper(24, 24, 0x3b475a, 0x222936);
  grid.position.y = 0.006;

  scene.add(hemiLight, keyLight, rimLight, floorPlane, floorShadow, grid);
  return { keyLight, hemiLight, rimLight, grid, floorShadow, envTexture };
}

export function applyLightingConfig(
  rig: StudioRig,
  config: LightingConfig,
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  showGrid: boolean,
  backgroundHex?: string
): void {
  rig.grid.visible = showGrid;
  rig.keyLight.intensity = config.keyIntensity;
  rig.hemiLight.intensity = config.fillIntensity;
  renderer.toneMappingExposure = config.exposure;

  const customBg = backgroundHex && /^#[0-9a-fA-F]{6}$/.test(backgroundHex) ? backgroundHex : null;
  if (config.preset === 'warm-daylight') {
    const bgHex = customBg ?? '#191c22';
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.022);
    rig.keyLight.color.set('#ffe4bd');
    rig.hemiLight.color.set('#fef3c7');
    rig.rimLight.color.set('#fdba74');
    rig.rimLight.intensity = 0.9;
  } else if (config.preset === 'night-rim') {
    const bgHex = customBg ?? '#090b10';
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.028);
    rig.keyLight.color.set('#c7d2fe');
    rig.hemiLight.color.set('#1e293b');
    rig.rimLight.color.set('#38bdf8');
    rig.rimLight.intensity = 2.0;
  } else {
    const bgHex = customBg ?? '#11151c';
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.024);
    rig.keyLight.color.set('#fff1dc');
    rig.hemiLight.color.set('#dbeafe');
    rig.rimLight.color.set('#93c5fd');
    rig.rimLight.intensity = 1.15;
  }
}
