import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { ImportedModelBundle } from './animation-presets';

function isInScene(obj: THREE.Object3D): boolean {
  let node: THREE.Object3D = obj;
  while (node.parent) node = node.parent;
  return (node as THREE.Scene).isScene === true;
}

/**
 * Builds the object shown in the viewport for an imported model.
 *
 * A VRM is used in place (not copied) while it is not already on screen, so the spring bones and
 * expressions that VRM.update() drives are the ones you actually see. A second object that uses the
 * same VRM, and every plain GLB, gets a skeleton-aware copy: Object3D.clone() would leave a copied
 * skinned mesh bound to the original's bones.
 */
export function createImportedInstance(bundle: ImportedModelBundle): THREE.Object3D {
  if (bundle.vrm && !isInScene(bundle.group)) return bundle.group;
  return cloneSkinned(bundle.group);
}
