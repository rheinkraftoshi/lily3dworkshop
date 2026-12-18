import * as THREE from 'three';
import {
  AssetBlueprintPart,
  BlueprintPartShape,
  CustomAssetDefinition,
} from '../shared-contracts/scene-types';

function createPartGeometry(shape: BlueprintPartShape, taper?: number): THREE.BufferGeometry {
  switch (shape) {
    case 'sphere':
      return new THREE.SphereGeometry(0.5, 28, 20);
    case 'cylinder': {
      const topScale = Math.min(2, Math.max(0.05, taper ?? 1));
      return new THREE.CylinderGeometry(0.5 * topScale, 0.5, 1, 28);
    }
    case 'cone':
      return new THREE.ConeGeometry(0.5, 1, 28);
    case 'torus':
      return new THREE.TorusGeometry(0.4, 0.12, 18, 42);
    case 'octahedron':
      return new THREE.OctahedronGeometry(0.5, 0);
    case 'dodecahedron':
      return new THREE.DodecahedronGeometry(0.5, 0);
    case 'capsule':
      return new THREE.CapsuleGeometry(0.3, 0.4, 8, 18);
    case 'box':
    default:
      return new THREE.BoxGeometry(1, 1, 1);
  }
}

function createPartMaterial(part: AssetBlueprintPart): THREE.MeshPhysicalMaterial {
  const opacity = part.opacity ?? 1;
  const isTranslucent = opacity < 0.99;
  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(part.color),
    roughness: part.roughness,
    metalness: part.metalness,
    transparent: isTranslucent,
    opacity,
    depthWrite: !isTranslucent,
    clearcoat: part.metalness > 0.6 ? 0.25 : 0.08,
    clearcoatRoughness: 0.2,
  });

  if (part.emissive) {
    material.emissive = new THREE.Color(part.emissive);
    material.emissiveIntensity = part.emissiveIntensity ?? 1;
  }

  return material;
}

export function createCustomAssetAssembly(asset?: CustomAssetDefinition): THREE.Group {
  const group = new THREE.Group();
  if (!asset || asset.parts.length === 0) {
    const fallbackMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#64748b'),
      roughness: 0.6,
      metalness: 0.1,
      wireframe: true,
    });
    const placeholder = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), fallbackMat);
    placeholder.position.y = 0.4;
    group.add(placeholder);
    return group;
  }

  const seenNames = new Set<string>();
  const nodeMap = new Map<string, THREE.Object3D>();
  const pendingParents: Array<{ mesh: THREE.Object3D; parentName: string }> = [];

  asset.parts.forEach((part, index) => {
    const geometry = createPartGeometry(part.shape, part.taper);
    const material = createPartMaterial(part);
    const mesh = new THREE.Mesh(geometry, material);
    const baseName = (part.name?.trim() || `${part.shape}_${index + 1}`).replace(/[.[\]]/g, '_');
    const uniqueName = seenNames.has(baseName) ? `${baseName}_${index + 1}` : baseName;
    seenNames.add(uniqueName);
    mesh.rotation.set(...part.rotation);
    mesh.scale.set(...part.scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (part.tintable) mesh.userData.tintTarget = true;

    let rootNode: THREE.Object3D = mesh;
    if (part.pivot) {
      const joint = new THREE.Group();
      joint.name = uniqueName;
      joint.position.set(...part.pivot);
      mesh.position.set(part.position[0] - part.pivot[0], part.position[1] - part.pivot[1], part.position[2] - part.pivot[2]);
      joint.add(mesh);
      rootNode = joint;
    } else {
      mesh.name = uniqueName;
      mesh.position.set(...part.position);
    }

    group.add(rootNode);
    nodeMap.set(uniqueName, rootNode);
    if (part.parent?.trim()) {
      pendingParents.push({ mesh: rootNode, parentName: part.parent.trim() });
    }
  });

  if (pendingParents.length > 0) {
    group.updateMatrixWorld(true);
    for (const { mesh, parentName } of pendingParents) {
      const target = nodeMap.get(parentName);
      if (target && target !== mesh) {
        target.updateWorldMatrix(true, false);
        target.attach(mesh);
      }
    }
  }

  return group;
}

export function estimateCustomAssetMinY(parts: AssetBlueprintPart[]): number {
  if (parts.length === 0) return 0;
  let minY = Number.POSITIVE_INFINITY;
  for (const part of parts) {
    const halfH = Math.abs(part.scale[1]) * 0.5;
    const bottom = part.position[1] - halfH;
    if (bottom < minY) minY = bottom;
  }
  return Number.isFinite(minY) && minY < 0 ? Number((-minY).toFixed(3)) : 0;
}
