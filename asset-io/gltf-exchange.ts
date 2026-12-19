import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { VRMLoaderPlugin, VRMUtils, VRM } from '@pixiv/three-vrm';
import { ImportedAssetRecord, SceneSpec } from '../shared-contracts/scene-types';

export interface ParsedGltfAsset {
  record: ImportedAssetRecord;
  group: THREE.Group;
  animations: THREE.AnimationClip[];
  vrm?: VRM;
}

export async function importGltfFile(file: File): Promise<ParsedGltfAsset> {
  const lower = file.name.toLowerCase();
  if (!lower.endsWith('.glb') && !lower.endsWith('.gltf') && !lower.endsWith('.vrm')) {
    throw new Error('Only .glb, .gltf, and .vrm files are supported.');
  }
  if (file.size > 35 * 1024 * 1024) {
    throw new Error('Asset exceeds the 35 MB browser import limit.');
  }

  return importGltfBuffer(await file.arrayBuffer(), file.name, file.size);
}

/**
 * Parses GLB/glTF/VRM bytes. Used for files picked in the browser and for assets the server
 * imported over MCP.
 *
 * A VRM keeps its real-world scale and its VRM object (spring bones, expressions); other models
 * are normalized to about 2 units tall and set on the ground.
 */
export async function importGltfBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  byteLength: number = buffer.byteLength
): Promise<ParsedGltfAsset> {
  const lower = fileName.toLowerCase();
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));

  const gltf = await new Promise<{ scene: THREE.Group; animations?: THREE.AnimationClip[]; userData?: Record<string, unknown> }>((resolve, reject) => {
    loader.parse(buffer, '', resolve, reject);
  });

  const animations = (gltf.animations ?? []).map((clip) => clip.clone());
  const id = `asset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const record: ImportedAssetRecord = {
    id,
    name: fileName.replace(/\.(glb|gltf|vrm)$/i, ''),
    byteLength,
    format: lower.endsWith('.vrm') ? 'glb' : (lower.endsWith('.glb') ? 'glb' : 'gltf'),
    addedAt: new Date().toISOString(),
    clipNames: animations.map((c, idx) => c.name || `Clip ${idx + 1}`),
  };

  const vrm = gltf.userData?.vrm as VRM | undefined;
  if (vrm) {
    // VRM 0.x models face -Z; this turns them to +Z and leaves VRM 1.0 models as they are.
    VRMUtils.rotateVRM0(vrm);
    // Skinned meshes are often culled wrongly when their bounding volume is the bind pose.
    vrm.scene.traverse((node) => { node.frustumCulled = false; });
    const vrmWrapper = new THREE.Group();
    vrmWrapper.add(vrm.scene);
    return { record, group: vrmWrapper, animations, vrm };
  }

  const root = gltf.scene;
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scaleFactor = 2.0 / maxDim;

  const wrapper = new THREE.Group();
  root.scale.multiplyScalar(scaleFactor);
  root.position.set(-center.x * scaleFactor, -box.min.y * scaleFactor, -center.z * scaleFactor);
  wrapper.add(root);

  return { record, group: wrapper, animations };
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export async function exportGroupToGltf(
  group: THREE.Object3D,
  filename: string,
  binary: boolean,
  animations: THREE.AnimationClip[] = []
): Promise<void> {
  const exporter = new GLTFExporter();
  const result = await new Promise<ArrayBuffer | Record<string, unknown>>((resolve, reject) => {
    exporter.parse(group, resolve, reject, { binary, animations });
  });

  if (result instanceof ArrayBuffer) {
    triggerDownload(new Blob([result], { type: 'model/gltf-binary' }), `${filename}.glb`);
  } else {
    const text = JSON.stringify(result, null, 2);
    triggerDownload(new Blob([text], { type: 'model/gltf+json' }), `${filename}.gltf`);
  }
}

export async function exportAssetAsVrm(
  group: THREE.Object3D,
  filename = 'avatar-asset',
  animations: THREE.AnimationClip[] = [],
  isHumanoid = true
): Promise<void> {
  const exporter = new GLTFExporter();
  const jsonResult = await new Promise<Record<string, unknown>>((resolve, reject) => {
    exporter.parse(
      group,
      (res) => resolve(res as Record<string, unknown>),
      (err) => reject(err),
      { binary: false, animations }
    );
  });

  const vrmMeta = {
    specVersion: '1.0',
    meta: {
      name: filename,
      version: '1.0',
      author: 'AI Studio Anime Workshop',
      allowRedistribution: true,
      commercialUsage: 'Allowed',
      isHumanoid,
    },
    humanoid: isHumanoid ? {
      humanBones: {
        hips: { bone: 'hips' },
        spine: { bone: 'spine' },
        chest: { bone: 'chest' },
        neck: { bone: 'neck' },
        head: { bone: 'head' },
        leftUpperArm: { bone: 'leftUpperArm' },
        rightUpperArm: { bone: 'rightUpperArm' },
        leftLowerArm: { bone: 'leftLowerArm' },
        rightLowerArm: { bone: 'rightLowerArm' },
        leftHand: { bone: 'leftHand' },
        rightHand: { bone: 'rightHand' },
        leftUpperLeg: { bone: 'leftUpperLeg' },
        rightUpperLeg: { bone: 'rightUpperLeg' },
        leftLowerLeg: { bone: 'leftLowerLeg' },
        rightLowerLeg: { bone: 'rightLowerLeg' },
        leftFoot: { bone: 'leftFoot' },
        rightFoot: { bone: 'rightFoot' },
      },
    } : undefined,
    expressions: {
      preset: {
        happy: { hint: 'joy', isBinary: false },
        angry: { hint: 'angry', isBinary: false },
        sad: { hint: 'sorrow', isBinary: false },
        relaxed: { hint: 'fun', isBinary: false },
        surprised: { hint: 'surprised', isBinary: false },
      },
    },
  };
  jsonResult.extensions = {
    ...(jsonResult.extensions as Record<string, unknown> || {}),
    VRMC_vrm: vrmMeta,
  };

  const binaryResult = await new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      group,
      (res) => resolve(res as ArrayBuffer),
      (err) => reject(err),
      { binary: true, animations }
    );
  });

  const blob = new Blob([binaryResult], { type: 'model/gltf-binary' });
  triggerDownload(blob, `${filename.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.vrm`);
}


export function exportSceneJson(scene: SceneSpec): void {
  const safeName = scene.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'scene';
  const blob = new Blob([JSON.stringify(scene, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${safeName}.scene.json`);
}
