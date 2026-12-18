import * as THREE from 'three';
import { CameraPreset, Vector3Tuple } from '../shared-contracts/scene-types';

export function detectSoftwareWebGL(): boolean {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export function createConfiguredRenderer(
  container: HTMLElement,
  isSoftwareGl: boolean
): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);
  return renderer;
}

export function scheduleAfterDraw(
  renderer: THREE.WebGLRenderer,
  setTimer: (id: number) => void,
  cb: () => void
): void {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
    if (state === gl.UNSIGNALED) setTimer(window.setTimeout(poll, 5));
    else {
      if (sync) gl.deleteSync(sync);
      setTimer(window.setTimeout(cb, 80));
    }
  };
  setTimer(window.setTimeout(poll, 5));
}

export function getCameraPresetCoordinates(preset: CameraPreset): {
  position: Vector3Tuple;
  target: Vector3Tuple;
} {
  switch (preset) {
    case 'front':
      return { position: [0, 2.0, 8.2], target: [0, 0.9, 0] };
    case 'top':
      return { position: [0, 9.5, 0.01], target: [0, 0, 0] };
    case 'side':
      return { position: [8.2, 2.0, 0], target: [0, 0.9, 0] };
    case 'isometric':
    default:
      return { position: [5.4, 3.8, 6.2], target: [0, 0.9, 0] };
  }
}

export function dampVector3(
  current: THREE.Vector3,
  target: THREE.Vector3,
  lambda: number,
  dt: number
): boolean {
  current.x = THREE.MathUtils.damp(current.x, target.x, lambda, dt);
  current.y = THREE.MathUtils.damp(current.y, target.y, lambda, dt);
  current.z = THREE.MathUtils.damp(current.z, target.z, lambda, dt);
  return current.distanceToSquared(target) < 0.0004;
}

export function raycastObjectId(
  event: PointerEvent,
  dom: HTMLElement,
  camera: THREE.Camera,
  group: THREE.Group,
  raycaster: THREE.Raycaster,
  pointer: THREE.Vector2
): string | null {
  const rect = dom.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(group.children, true);
  let curr: THREE.Object3D | null = hits.length > 0 ? hits[0].object : null;
  while (curr && !curr.userData.objectId) curr = curr.parent;
  return (curr?.userData.objectId as string) ?? null;
}
