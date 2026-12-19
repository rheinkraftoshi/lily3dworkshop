import * as THREE from 'three';
import { CustomAssetDefinition, MaterialSpec, SceneObjectSpec } from '../shared-contracts/scene-types';
import { ImportedModelBundle } from './animation-presets';
import {
  createBoulderAssembly, createGrassPatchAssembly, createOakTreeAssembly,
  createPineTreeAssembly, createRockClusterAssembly, createShrubBushAssembly,
} from './nature-rock-builders';
import {
  createLanternPostAssembly, createStoneArchAssembly, createTimberBenchAssembly, createWoodenCrateAssembly,
} from './arch-prop-builders';
import {
  createExplorerFigureAssembly, createRedFoxAssembly, createSongbirdAssembly,
  createVillagerFigureAssembly, createWoodlandDeerAssembly,
} from './people-animal-builders';
import {
  createBrookPondAssembly, createCampfireHearthAssembly, createGrassyHillAssembly, createWoodenFenceAssembly,
} from './landscape-setting-builders';
import { createCustomAssetAssembly } from './custom-asset-builder';
import { CHARACTER_WORLD_BLUEPRINTS } from './anime-chibi-blueprints';
import { createImportedInstance } from './imported-instance';

export function createPbrMaterial(spec: MaterialSpec): THREE.MeshPhysicalMaterial {
  const isTranslucent = spec.opacity < 0.99;
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.color),
    roughness: spec.roughness,
    metalness: spec.metalness,
    transparent: isTranslucent,
    opacity: spec.opacity,
    clearcoat: spec.preset === 'cobalt-enamel' ? 0.65 : 0.12,
    clearcoatRoughness: 0.18,
    depthWrite: !isTranslucent,
  });
}

function createGyroAssembly(baseMaterial: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const darkSlate = new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.68, metalness: 0.35 });
  const accentMetal = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.88 });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.05, 0.22, 40), darkSlate);
  plinth.position.y = 0.11;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.26, 32), accentMetal);
  collar.position.y = 0.35;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.65, 24), darkSlate);
  stem.position.y = 0.78;
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.055, 20, 64), baseMaterial);
  outerRing.name = 'outerRing';
  outerRing.position.y = 1.48;
  outerRing.rotation.x = 0.25;
  outerRing.userData.tintTarget = true;
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 20, 56), accentMetal);
  innerRing.name = 'innerRing';
  innerRing.position.y = 1.48;
  innerRing.rotation.y = Math.PI / 3;
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), baseMaterial);
  core.name = 'core';
  core.position.y = 1.48;
  core.userData.tintTarget = true;

  group.add(plinth, collar, stem, outerRing, innerRing, core);
  return group;
}

function createStudioLampAssembly(baseMaterial: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const brassAccent = new THREE.MeshStandardMaterial({ color: 0xd4a656, roughness: 0.24, metalness: 0.9 });
  const bulbEmissive = new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffd28a, emissiveIntensity: 1.4, roughness: 0.2 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.12, 32), baseMaterial);
  base.position.y = 0.06;
  base.userData.tintTarget = true;
  const lowerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.05, 18), baseMaterial);
  lowerArm.position.set(0.12, 0.6, 0);
  lowerArm.rotation.z = -0.22;
  lowerArm.userData.tintTarget = true;
  const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 20), brassAccent);
  elbow.position.set(0.24, 1.1, 0);
  elbow.rotation.x = Math.PI / 2;
  const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.92, 18), baseMaterial);
  upperArm.name = 'armL';
  upperArm.position.set(0.55, 1.4, 0);
  upperArm.rotation.z = -0.78;
  upperArm.userData.tintTarget = true;
  const shadeMat = baseMaterial.clone();
  shadeMat.side = THREE.DoubleSide;
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.42, 32, 1, true), shadeMat);
  shade.name = 'head';
  shade.position.set(0.95, 1.62, 0);
  shade.rotation.z = -0.65;
  shade.userData.tintTarget = true;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 18), bulbEmissive);
  bulb.position.set(0.98, 1.56, 0);

  group.add(base, lowerArm, elbow, upperArm, shade, bulb);
  return group;
}

const ASSEMBLY_BUILDERS: Record<string, (mat: THREE.MeshPhysicalMaterial) => THREE.Group> = {
  'gyro-sculpture': createGyroAssembly,
  'studio-lamp': createStudioLampAssembly,
  'oak-tree': createOakTreeAssembly,
  'pine-tree': createPineTreeAssembly,
  'grass-patch': createGrassPatchAssembly,
  'shrub-bush': createShrubBushAssembly,
  boulder: createBoulderAssembly,
  'rock-cluster': createRockClusterAssembly,
  'stone-arch': createStoneArchAssembly,
  'timber-bench': createTimberBenchAssembly,
  'lantern-post': createLanternPostAssembly,
  'wooden-crate': createWoodenCrateAssembly,
  'explorer-figure': createExplorerFigureAssembly,
  'villager-figure': createVillagerFigureAssembly,
  'woodland-deer': createWoodlandDeerAssembly,
  'red-fox': createRedFoxAssembly,
  songbird: createSongbirdAssembly,
  'grassy-hill': createGrassyHillAssembly,
  'brook-pond': createBrookPondAssembly,
  'campfire-hearth': createCampfireHearthAssembly,
  'wooden-fence': createWoodenFenceAssembly,
};

export function buildSceneObjectMesh(
  spec: SceneObjectSpec,
  importedModels: Map<string, ImportedModelBundle>,
  customAssets?: Map<string, CustomAssetDefinition>
): THREE.Object3D {
  const material = createPbrMaterial(spec.material);
  const assemblyBuilder = ASSEMBLY_BUILDERS[spec.kind];
  let inner: THREE.Object3D;

  if (spec.kind === 'imported-glb') {
    const cached = spec.importedAssetId ? importedModels.get(spec.importedAssetId) : undefined;
    inner = cached ? createImportedInstance(cached) : new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
  } else if (spec.kind === 'custom-asset') {
    const asset = spec.customAssetId ? customAssets?.get(spec.customAssetId) : undefined;
    inner = createCustomAssetAssembly(asset);
  } else if (CHARACTER_WORLD_BLUEPRINTS[spec.kind]) {
    const bp = CHARACTER_WORLD_BLUEPRINTS[spec.kind];
    inner = createCustomAssetAssembly({ id: spec.kind, ...bp, createdBy: 'studio', updatedAt: '' });
  } else if (assemblyBuilder) {
    inner = assemblyBuilder(material);
  } else if (spec.kind === 'sphere') inner = new THREE.Mesh(new THREE.SphereGeometry(0.55, 36, 28), material);
  else if (spec.kind === 'cylinder') inner = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.1, 32), material);
  else if (spec.kind === 'cone') inner = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.15, 32), material);
  else if (spec.kind === 'torus') inner = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.18, 22, 48), material);
  else if (spec.kind === 'plane') inner = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 2.4), material);
  else inner = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);

  const animRoot = inner instanceof THREE.Group ? inner : new THREE.Group().add(inner);
  animRoot.name = 'animRoot';
  if (inner instanceof THREE.Mesh) inner.userData.tintTarget = true;

  const wrapper = new THREE.Group();
  wrapper.name = spec.id;
  wrapper.userData.objectId = spec.id;
  wrapper.visible = spec.visible;
  wrapper.position.set(...spec.position);
  wrapper.rotation.set(...spec.rotation);
  wrapper.scale.set(...spec.scale);
  wrapper.add(animRoot);

  wrapper.traverse((child) => {
    child.userData.objectId = spec.id;
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return wrapper;
}

export function applyMaterialToObject(obj: THREE.Object3D, spec: MaterialSpec): void {
  obj.traverse((child) => {
    if (
      child instanceof THREE.Mesh &&
      child.userData.tintTarget &&
      child.material instanceof THREE.MeshPhysicalMaterial
    ) {
      child.material.color.set(spec.color);
      child.material.roughness = spec.roughness;
      child.material.metalness = spec.metalness;
      child.material.opacity = spec.opacity;
      child.material.transparent = spec.opacity < 0.99;
      child.material.depthWrite = spec.opacity >= 0.99;
      child.material.clearcoat = spec.preset === 'cobalt-enamel' ? 0.65 : 0.12;
      child.material.needsUpdate = true;
    }
  });
}

export function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else if (child.material) child.material.dispose();
    }
  });
}
