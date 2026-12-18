import { PrimitiveKind, SceneObjectSpec, SceneSpec } from '../shared-contracts/scene-types';
import { createObjectSpec } from './default-studio-scene';

function makeStarterObject(
  sceneId: string,
  kind: PrimitiveKind,
  idx: number,
  overrides: Partial<SceneObjectSpec>
): SceneObjectSpec {
  return createObjectSpec(kind, idx, { id: `${sceneId}_${kind}_${idx}`, ...overrides });
}

export function createOutdoorGroveScene(id: string, name: string): SceneSpec {
  return {
    id,
    name,
    background: '#191c22',
    showGrid: true,
    gravity: -9.81,
    lighting: { preset: 'warm-daylight', keyIntensity: 2.3, fillIntensity: 1.05, exposure: 1.1 },
    camera: { position: [8.4, 5.2, 9.6], target: [0, 1.3, 0], fov: 45 },
    objects: [
      makeStarterObject(id, 'stone-arch', 1, { name: 'Courtyard Arch', position: [0, 0, -2.6] }),
      makeStarterObject(id, 'oak-tree', 1, { name: 'Courtyard Oak', position: [-3.4, 0, -1.6], scale: [1.1, 1.15, 1.1] }),
      makeStarterObject(id, 'pine-tree', 1, { name: 'Tall Pine', position: [3.6, 0, -2.2], rotation: [0, 0.7, 0] }),
      makeStarterObject(id, 'pine-tree', 2, { name: 'Edge Pine', position: [-4.4, 0, 2.1], scale: [0.85, 0.9, 0.85] }),
      makeStarterObject(id, 'timber-bench', 1, { name: 'Garden Bench', position: [1.6, 0, 1.1], rotation: [0, -0.5, 0] }),
      makeStarterObject(id, 'lantern-post', 1, { name: 'Pathway Lantern', position: [-1.8, 0, 1.4], rotation: [0, 0.4, 0] }),
      makeStarterObject(id, 'boulder', 1, { name: 'Mossy Boulder', position: [3.1, 0, 1.8], rotation: [0, 1.1, 0] }),
      makeStarterObject(id, 'rock-cluster', 1, { name: 'Stone Outcrop', position: [-2.8, 0, 2.8], rotation: [0, -0.4, 0] }),
      makeStarterObject(id, 'shrub-bush', 1, { name: 'Garden Shrub', position: [2.3, 0, -1.4] }),
      makeStarterObject(id, 'grass-patch', 1, { name: 'Grass Tuft North', position: [-0.9, 0, 0.8] }),
      makeStarterObject(id, 'grass-patch', 2, { name: 'Grass Tuft East', position: [2.1, 0, 2.4], rotation: [0, 1.4, 0] }),
      makeStarterObject(id, 'wooden-crate', 1, { name: 'Supply Crate', position: [-1.3, 0.45, -1.3], scale: [0.9, 0.9, 0.9] }),
    ],
  };
}

export function createWildlifeMeadowScene(id: string, name: string): SceneSpec {
  return {
    id,
    name,
    background: '#191c22',
    showGrid: true,
    gravity: -9.81,
    lighting: { preset: 'warm-daylight', keyIntensity: 2.35, fillIntensity: 1.05, exposure: 1.1 },
    camera: { position: [9.2, 5.4, 10.4], target: [0, 1.0, 0], fov: 45 },
    objects: [
      makeStarterObject(id, 'grassy-hill', 1, { name: 'Meadow Knoll', position: [-3.2, 0, -2.6] }),
      makeStarterObject(id, 'brook-pond', 1, { name: 'Brook Pond', position: [2.6, 0, 1.6] }),
      makeStarterObject(id, 'oak-tree', 1, { name: 'Meadow Oak', position: [-3.4, 0, -2.2], scale: [1.05, 1.1, 1.05] }),
      makeStarterObject(id, 'pine-tree', 1, { name: 'Ridge Pine', position: [3.8, 0, -2.6] }),
      makeStarterObject(id, 'explorer-figure', 1, { name: 'Trail Explorer', position: [-0.8, 0, 1.4], rotation: [0, 0.5, 0] }),
      makeStarterObject(id, 'woodland-deer', 1, { name: 'Meadow Stag', position: [1.5, 0, -1.6], rotation: [0, -0.8, 0] }),
      makeStarterObject(id, 'red-fox', 1, { name: 'Curious Fox', position: [-2.1, 0, 2.2], rotation: [0, 0.9, 0] }),
      makeStarterObject(id, 'songbird', 1, { name: 'Blue Songbird', position: [1.1, 0.16, 1.5], rotation: [0, -0.5, 0] }),
      makeStarterObject(id, 'campfire-hearth', 1, { name: 'Campfire Hearth', position: [0.3, 0, 0.2] }),
      makeStarterObject(id, 'wooden-fence', 1, { name: 'Trail Fence', position: [-2.8, 0, 3.6], rotation: [0, 0.25, 0] }),
      makeStarterObject(id, 'grass-patch', 1, { name: 'Meadow Grass', position: [0.8, 0, 2.4] }),
    ],
  };
}
