import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import {
  CustomAssetDefinition,
  SceneObjectSpec,
  SceneSpec,
  TransformMode,
} from '../shared-contracts/scene-types';
import { ImportedModelBundle } from './animation-presets';
import {
  applyMaterialToObject,
  buildSceneObjectMesh,
  disposeObject3D,
} from './procedural-models';

function materialChanged(a: SceneObjectSpec['material'], b: SceneObjectSpec['material']): boolean {
  return (
    a.color !== b.color ||
    a.roughness !== b.roughness ||
    a.metalness !== b.metalness ||
    a.opacity !== b.opacity ||
    a.preset !== b.preset
  );
}

export function reconcileSceneObjects(
  sceneSpec: SceneSpec,
  objectsGroup: THREE.Group,
  meshMap: Map<string, THREE.Object3D>,
  specMap: Map<string, SceneObjectSpec>,
  importedModels: Map<string, ImportedModelBundle>,
  customAssets: Map<string, CustomAssetDefinition>,
  assetRevMap: Map<string, string>,
  transformControls: TransformControls,
  selectedId: string | null,
  transformMode: TransformMode,
  readOnly: boolean
): void {
  const activeIds = new Set(sceneSpec.objects.map((o) => o.id));

  for (const [id, mesh] of meshMap.entries()) {
    if (!activeIds.has(id)) {
      if (transformControls.object === mesh) transformControls.detach();
      objectsGroup.remove(mesh);
      disposeObject3D(mesh);
      meshMap.delete(id);
      specMap.delete(id);
      assetRevMap.delete(id);
    }
  }

  for (const spec of sceneSpec.objects) {
    let mesh = meshMap.get(spec.id);
    const prev = specMap.get(spec.id);
    // A revision string per object: changes when its backing asset changes, which forces a rebuild.
    // Imported models can arrive after their object (the server hands over the file later), so
    // the object is rebuilt once when its model goes from pending to loaded.
    let assetRev = '';
    if (spec.kind === 'custom-asset' && spec.customAssetId) {
      assetRev = `${spec.customAssetId}:${customAssets.get(spec.customAssetId)?.updatedAt ?? 'missing'}`;
    } else if (spec.kind === 'imported-glb' && spec.importedAssetId) {
      assetRev = `${spec.importedAssetId}:${importedModels.has(spec.importedAssetId) ? 'loaded' : 'pending'}`;
    }
    const prevRev = assetRevMap.get(spec.id) ?? '';
    const needsRebuild = !mesh || (prev && prev.kind !== spec.kind) || assetRev !== prevRev;

    if (needsRebuild) {
      if (mesh) {
        objectsGroup.remove(mesh);
        disposeObject3D(mesh);
      }
      mesh = buildSceneObjectMesh(spec, importedModels, customAssets);
      objectsGroup.add(mesh);
      meshMap.set(spec.id, mesh);
      assetRevMap.set(spec.id, assetRev);
    } else if (mesh) {
      mesh.visible = spec.visible;
      mesh.position.set(...spec.position);
      mesh.rotation.set(...spec.rotation);
      mesh.scale.set(...spec.scale);
      if (prev && materialChanged(prev.material, spec.material)) {
        applyMaterialToObject(mesh, spec.material);
      }
    }
    specMap.set(spec.id, spec);
  }

  transformControls.setMode(transformMode);
  const selectedMesh = selectedId ? meshMap.get(selectedId) : undefined;
  if (!readOnly && selectedMesh && selectedMesh.visible) {
    transformControls.attach(selectedMesh);
    transformControls.getHelper().visible = true;
  } else {
    transformControls.detach();
    transformControls.getHelper().visible = false;
  }
}
