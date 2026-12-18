import { AssetBlueprintPart, CustomAssetDefinition } from '../shared-contracts/scene-types';

function createCactusParts(): AssetBlueprintPart[] {
  return [
    { name: 'stem', shape: 'cylinder', position: [0, 0.9, 0], rotation: [0, 0, 0], scale: [0.35, 1.8, 0.35], color: '#2d6a4f', roughness: 0.85, metalness: 0.05 },
    { name: 'armL_horiz', shape: 'cylinder', position: [-0.35, 0.85, 0], rotation: [0, 0, 1.57], scale: [0.22, 0.45, 0.22], color: '#2d6a4f', roughness: 0.85, metalness: 0.05 },
    { name: 'armL_vert', shape: 'cylinder', position: [-0.55, 1.15, 0], rotation: [0, 0, 0], scale: [0.22, 0.65, 0.22], color: '#2d6a4f', roughness: 0.85, metalness: 0.05 },
    { name: 'armR_horiz', shape: 'cylinder', position: [0.32, 0.65, 0], rotation: [0, 0, 1.57], scale: [0.2, 0.4, 0.2], color: '#2d6a4f', roughness: 0.85, metalness: 0.05 },
    { name: 'armR_vert', shape: 'cylinder', position: [0.5, 0.92, 0], rotation: [0, 0, 0], scale: [0.2, 0.6, 0.2], color: '#2d6a4f', roughness: 0.85, metalness: 0.05 },
    { name: 'blossom', shape: 'octahedron', position: [0, 1.82, 0], rotation: [0, 0, 0], scale: [0.18, 0.18, 0.18], color: '#ff4d6d', roughness: 0.4, metalness: 0.1, emissive: '#ff4d6d', emissiveIntensity: 0.3 },
  ];
}

function createPalmParts(): AssetBlueprintPart[] {
  return [
    { name: 'trunk_base', shape: 'cylinder', position: [0, 0.6, 0], rotation: [0.08, 0, 0], scale: [0.35, 1.2, 0.35], color: '#7f4f24', roughness: 0.9, metalness: 0.02 },
    { name: 'trunk_top', shape: 'cylinder', position: [0, 1.6, 0.1], rotation: [0.15, 0, 0], scale: [0.28, 1.1, 0.28], color: '#936639', roughness: 0.9, metalness: 0.02 },
    { name: 'coconuts', shape: 'sphere', position: [0, 2.15, 0.2], rotation: [0, 0, 0], scale: [0.32, 0.28, 0.32], color: '#582f0e', roughness: 0.8, metalness: 0.05 },
    { name: 'frond1', shape: 'cone', position: [0, 2.35, 0.75], rotation: [1.1, 0, 0], scale: [0.65, 1.6, 0.12], color: '#386641', roughness: 0.7, metalness: 0.02 },
    { name: 'frond2', shape: 'cone', position: [0.65, 2.35, 0], rotation: [0, 0, -1.1], scale: [0.65, 1.6, 0.12], color: '#386641', roughness: 0.7, metalness: 0.02 },
    { name: 'frond3', shape: 'cone', position: [0, 2.35, -0.65], rotation: [-1.1, 0, 0], scale: [0.65, 1.6, 0.12], color: '#386641', roughness: 0.7, metalness: 0.02 },
    { name: 'frond4', shape: 'cone', position: [-0.65, 2.35, 0], rotation: [0, 0, 1.1], scale: [0.65, 1.6, 0.12], color: '#386641', roughness: 0.7, metalness: 0.02 },
  ];
}

function createAutumnBirchParts(): AssetBlueprintPart[] {
  return [
    { name: 'trunk', shape: 'cylinder', position: [0, 0.9, 0], rotation: [0, 0, 0], scale: [0.28, 1.8, 0.28], color: '#f1f5f9', roughness: 0.8, metalness: 0.05 },
    { name: 'foliage_main', shape: 'dodecahedron', position: [0, 2.1, 0], rotation: [0.2, 0.4, 0], scale: [1.3, 1.2, 1.3], color: '#ea580c', roughness: 0.85, metalness: 0.02 },
    { name: 'foliage_top', shape: 'octahedron', position: [0, 2.8, 0], rotation: [0, 0.5, 0.2], scale: [0.95, 0.95, 0.95], color: '#f59e0b', roughness: 0.85, metalness: 0.02 },
    { name: 'foliage_side', shape: 'sphere', position: [0.35, 1.8, -0.2], rotation: [0, 0, 0], scale: [0.75, 0.7, 0.75], color: '#b45309', roughness: 0.85, metalness: 0.02 },
  ];
}

function createWinterPineParts(): AssetBlueprintPart[] {
  return [
    { name: 'trunk', shape: 'cylinder', position: [0, 0.5, 0], rotation: [0, 0, 0], scale: [0.25, 1.0, 0.25], color: '#451a03', roughness: 0.9, metalness: 0.05 },
    { name: 'tier1', shape: 'cone', position: [0, 1.1, 0], rotation: [0, 0, 0], scale: [1.4, 1.0, 1.4], color: '#1e3a2b', roughness: 0.8, metalness: 0.02 },
    { name: 'snow1', shape: 'cone', position: [0, 1.25, 0], rotation: [0, 0, 0], scale: [1.2, 0.4, 1.2], color: '#f8fafc', roughness: 0.6, metalness: 0.1 },
    { name: 'tier2', shape: 'cone', position: [0, 1.75, 0], rotation: [0, 0, 0], scale: [1.0, 0.9, 1.0], color: '#1e3a2b', roughness: 0.8, metalness: 0.02 },
    { name: 'snow2', shape: 'cone', position: [0, 1.9, 0], rotation: [0, 0, 0], scale: [0.85, 0.35, 0.85], color: '#f8fafc', roughness: 0.6, metalness: 0.1 },
    { name: 'snow_tip', shape: 'octahedron', position: [0, 2.3, 0], rotation: [0, 0, 0], scale: [0.25, 0.3, 0.25], color: '#ffffff', roughness: 0.4, metalness: 0.2 },
  ];
}

function createWaterReedsParts(): AssetBlueprintPart[] {
  return [
    { name: 'pebbles', shape: 'cylinder', position: [0, 0.05, 0], rotation: [0, 0, 0], scale: [0.6, 0.1, 0.6], color: '#475569', roughness: 0.85, metalness: 0.1 },
    { name: 'stalk1', shape: 'cylinder', position: [-0.15, 0.6, 0.1], rotation: [0.08, 0, 0.05], scale: [0.05, 1.2, 0.05], color: '#4d7c0f', roughness: 0.7, metalness: 0.02 },
    { name: 'head1', shape: 'cylinder', position: [-0.17, 1.25, 0.12], rotation: [0.08, 0, 0.05], scale: [0.09, 0.32, 0.09], color: '#78350f', roughness: 0.9, metalness: 0.02 },
    { name: 'stalk2', shape: 'cylinder', position: [0.12, 0.55, -0.1], rotation: [-0.06, 0, -0.07], scale: [0.05, 1.1, 0.05], color: '#4d7c0f', roughness: 0.7, metalness: 0.02 },
    { name: 'head2', shape: 'cylinder', position: [0.14, 1.15, -0.12], rotation: [-0.06, 0, -0.07], scale: [0.09, 0.3, 0.09], color: '#78350f', roughness: 0.9, metalness: 0.02 },
  ];
}

export const SYNTHESIZED_BLUEPRINTS: Record<string, { name: string; description: string; parts: AssetBlueprintPart[] }> = {
  desert_saguaro_cactus: {
    name: 'Saguaro Cactus',
    description: 'Arid desert saguaro with branching arms and vivid blossom.',
    parts: createCactusParts(),
  },
  desert_oasis_palm: {
    name: 'Oasis Palm',
    description: 'Slender curving tropical palm with wide fronds and coconuts.',
    parts: createPalmParts(),
  },
  water_reed_cluster: {
    name: 'Water Reeds',
    description: 'Aquatic riverbank reed cluster with bulrush tops and river stones.',
    parts: createWaterReedsParts(),
  },
  seasonal_autumn_birch: {
    name: 'Autumn Golden Birch',
    description: 'Vibrant autumn birch with white bark and radiant amber foliage.',
    parts: createAutumnBirchParts(),
  },
  seasonal_winter_pine: {
    name: 'Frosted Winter Pine',
    description: 'Tiered evergreen pine crowned with sculpted fresh snowdrifts.',
    parts: createWinterPineParts(),
  },
};

export function synthesizeMissingLandscapeAsset(key: string): CustomAssetDefinition | null {
  const blueprint = SYNTHESIZED_BLUEPRINTS[key];
  if (!blueprint) return null;
  return {
    id: key,
    name: blueprint.name,
    category: 'nature',
    description: blueprint.description,
    defaultY: 0,
    parts: blueprint.parts,
    createdBy: 'mcp',
    updatedAt: new Date().toISOString(),
  };
}
