import * as THREE from 'three';
import { getPresetDefinition } from '../project-store/preset-catalog';
import {
  AssetBlueprintPart,
  BlueprintPartShape,
  CustomAssetCategory,
  CustomAssetDefinition,
  SceneObjectSpec,
  Vector3Tuple,
} from '../shared-contracts/scene-types';
import { CHARACTER_WORLD_BLUEPRINTS } from './anime-chibi-blueprints';
import { estimateCustomAssetMinY } from './custom-asset-builder';
import { buildSceneObjectMesh, disposeObject3D } from './procedural-models';

function round3(n: number): number {
  return Number(n.toFixed(3));
}

function clampScale(s: number): number {
  return Math.max(0.02, Math.min(40, round3(Math.abs(s))));
}

function mapCategory(kind: string): CustomAssetCategory {
  const cat = getPresetDefinition(kind)?.category;
  if (!cat || cat === 'primitives') return 'custom';
  return cat;
}

function extractGeometryShape(geo: THREE.BufferGeometry, rawScale: THREE.Vector3): {
  shape: BlueprintPartShape;
  scale: Vector3Tuple;
  taper?: number;
} {
  const g = geo as THREE.BufferGeometry & { type: string; parameters?: Record<string, number> };
  const p = g.parameters ?? {};
  if (g.type === 'SphereGeometry') {
    const d = (p.radius ?? 0.5) * 2;
    return { shape: 'sphere', scale: [clampScale(rawScale.x * d), clampScale(rawScale.y * d), clampScale(rawScale.z * d)] };
  }
  if (g.type === 'CylinderGeometry') {
    const rBot = p.radiusBottom ?? 0.5;
    const rTop = p.radiusTop ?? rBot;
    const h = p.height ?? 1;
    if (rTop <= 0.01) {
      return { shape: 'cone', scale: [clampScale(rawScale.x * rBot * 2), clampScale(rawScale.y * h), clampScale(rawScale.z * rBot * 2)] };
    }
    const taper = Math.min(2, Math.max(0.05, round3(rTop / Math.max(0.01, rBot))));
    return { shape: 'cylinder', scale: [clampScale(rawScale.x * rBot * 2), clampScale(rawScale.y * h), clampScale(rawScale.z * rBot * 2)], taper };
  }
  if (g.type === 'ConeGeometry') {
    const d = (p.radius ?? 0.5) * 2;
    const h = p.height ?? 1;
    return { shape: 'cone', scale: [clampScale(rawScale.x * d), clampScale(rawScale.y * h), clampScale(rawScale.z * d)] };
  }
  if (g.type === 'TorusGeometry') {
    const ratio = (p.radius ?? 0.4) / 0.4;
    return { shape: 'torus', scale: [clampScale(rawScale.x * ratio), clampScale(rawScale.y * ratio), clampScale(rawScale.z * ratio)] };
  }
  if (g.type === 'CapsuleGeometry') {
    const r = p.radius ?? 0.3;
    const len = p.length ?? 0.4;
    const sx = (2 * r) / 0.6;
    const sy = len + 2 * r;
    return { shape: 'capsule', scale: [clampScale(rawScale.x * sx), clampScale(rawScale.y * sy), clampScale(rawScale.z * sx)] };
  }
  if (g.type === 'OctahedronGeometry') {
    const d = (p.radius ?? 0.5) * 2;
    return { shape: 'octahedron', scale: [clampScale(rawScale.x * d), clampScale(rawScale.y * d), clampScale(rawScale.z * d)] };
  }
  if (g.type === 'DodecahedronGeometry') {
    const d = (p.radius ?? 0.5) * 2;
    return { shape: 'dodecahedron', scale: [clampScale(rawScale.x * d), clampScale(rawScale.y * d), clampScale(rawScale.z * d)] };
  }
  const w = p.width ?? 1;
  const h = p.height ?? 1;
  const d = p.depth ?? 1;
  return { shape: 'box', scale: [clampScale(rawScale.x * w), clampScale(rawScale.y * h), clampScale(rawScale.z * d)] };
}

export function convertSceneObjectToBlueprint(
  spec: SceneObjectSpec,
  existingId?: string
): CustomAssetDefinition {
  const id = existingId ?? `asset_${spec.kind}_${Date.now().toString(36).slice(-4)}`;
  const now = new Date().toISOString();
  const presetBp = CHARACTER_WORLD_BLUEPRINTS[spec.kind];
  if (presetBp) {
    const parts = structuredClone(presetBp.parts);
    return {
      id,
      name: `${spec.name} Custom`,
      category: presetBp.category,
      description: presetBp.description,
      defaultY: presetBp.defaultY,
      parts,
      defaultAnimation: spec.animation ? structuredClone(spec.animation) : undefined,
      createdBy: 'studio',
      updatedAt: now,
    };
  }

  const neutralSpec: SceneObjectSpec = { ...spec, position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] };
  const wrapper = buildSceneObjectMesh(neutralSpec, new Map(), new Map());
  const animRoot = wrapper.getObjectByName('animRoot') ?? wrapper;
  animRoot.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(animRoot.matrixWorld).invert();

  const parts: AssetBlueprintPart[] = [];
  const seen = new Set<string>();
  const localMat = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const eul = new THREE.Euler();

  animRoot.traverse((child) => {
    if (parts.length >= 48 || !(child instanceof THREE.Mesh)) return;
    localMat.multiplyMatrices(invRoot, child.matrixWorld);
    localMat.decompose(pos, quat, scl);
    eul.setFromQuaternion(quat, 'XYZ');
    const geom = extractGeometryShape(child.geometry, scl);
    const mat = (Array.isArray(child.material) ? child.material[0] : child.material) as THREE.MeshStandardMaterial | undefined;
    const rawName = child.name || (child.parent && child.parent !== animRoot ? child.parent.name : '') || geom.shape;
    const cleanBase = rawName.replace(/[.[\]]/g, '_');
    const uniqueName = seen.has(cleanBase) ? `${cleanBase}_${parts.length + 1}` : cleanBase;
    seen.add(uniqueName);
    const parentName = child.parent && child.parent !== animRoot && child.parent.name ? child.parent.name : undefined;

    parts.push({
      name: uniqueName,
      parent: parentName && parentName !== uniqueName && seen.has(parentName) ? parentName : undefined,
      shape: geom.shape,
      position: [round3(pos.x), round3(pos.y), round3(pos.z)],
      rotation: [round3(eul.x), round3(eul.y), round3(eul.z)],
      scale: geom.scale,
      taper: geom.taper,
      color: mat?.color ? `#${mat.color.getHexString()}` : spec.material.color,
      roughness: mat?.roughness ?? spec.material.roughness,
      metalness: mat?.metalness ?? spec.material.metalness,
      opacity: mat && mat.opacity < 0.99 ? round3(mat.opacity) : undefined,
      emissive: mat?.emissive && mat.emissive.getHex() > 0 ? `#${mat.emissive.getHexString()}` : undefined,
      emissiveIntensity: mat?.emissiveIntensity && mat.emissiveIntensity > 0 ? round3(mat.emissiveIntensity) : undefined,
      tintable: Boolean(child.userData.tintTarget),
    });
  });

  disposeObject3D(wrapper);

  return {
    id,
    name: `${spec.name} Custom`,
    category: mapCategory(spec.kind),
    description: getPresetDefinition(spec.kind)?.description ?? `Customized multi-part ${spec.name} blueprint.`,
    defaultY: estimateCustomAssetMinY(parts),
    parts,
    defaultAnimation: spec.animation ? structuredClone(spec.animation) : undefined,
    createdBy: 'studio',
    updatedAt: now,
  };
}
