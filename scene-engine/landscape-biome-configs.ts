import { LightingPreset, PrimitiveKind } from '../shared-contracts/scene-types';

export type BiomeType = 'forest' | 'desert' | 'water' | 'seasonal';
export type BiomeSeason = 'spring' | 'summer' | 'autumn' | 'winter';

export interface BiomeConfig {
  id: BiomeType;
  label: string;
  lightingPreset: LightingPreset;
  groundColor: string;
  backgroundColor: string;
  recommendedProps: Array<{
    kind: PrimitiveKind;
    weight: number;
    scaleRange: [number, number];
  }>;
  synthesizedAssetKeys: string[];
}

export const BIOME_CONFIGS: Record<BiomeType, BiomeConfig> = {
  forest: {
    id: 'forest',
    label: 'Temperate Forest',
    lightingPreset: 'studio-neutral',
    groundColor: '#2d4a22',
    backgroundColor: '#111b15',
    recommendedProps: [
      { kind: 'oak-tree', weight: 4, scaleRange: [0.8, 1.4] },
      { kind: 'pine-tree', weight: 3, scaleRange: [0.7, 1.3] },
      { kind: 'shrub-bush', weight: 4, scaleRange: [0.6, 1.2] },
      { kind: 'grass-patch', weight: 5, scaleRange: [0.7, 1.3] },
      { kind: 'boulder', weight: 2, scaleRange: [0.7, 1.3] },
      { kind: 'brook-pond', weight: 1, scaleRange: [1.0, 1.5] },
    ],
    synthesizedAssetKeys: ['forest_flower_patch'],
  },
  desert: {
    id: 'desert',
    label: 'Arid Desert Oasis',
    lightingPreset: 'warm-daylight',
    groundColor: '#c28544',
    backgroundColor: '#261b14',
    recommendedProps: [
      { kind: 'rock-cluster', weight: 4, scaleRange: [0.8, 1.6] },
      { kind: 'boulder', weight: 4, scaleRange: [0.8, 1.8] },
      { kind: 'grassy-hill', weight: 2, scaleRange: [1.2, 2.0] },
      { kind: 'brook-pond', weight: 1, scaleRange: [1.1, 1.6] },
    ],
    synthesizedAssetKeys: ['desert_saguaro_cactus', 'desert_oasis_palm'],
  },
  water: {
    id: 'water',
    label: 'Lakeside Basin',
    lightingPreset: 'studio-neutral',
    groundColor: '#1e3a47',
    backgroundColor: '#0c1a24',
    recommendedProps: [
      { kind: 'brook-pond', weight: 4, scaleRange: [1.4, 2.2] },
      { kind: 'rock-cluster', weight: 4, scaleRange: [0.7, 1.3] },
      { kind: 'shrub-bush', weight: 3, scaleRange: [0.6, 1.0] },
      { kind: 'timber-bench', weight: 1, scaleRange: [0.9, 1.1] },
      { kind: 'stone-arch', weight: 1, scaleRange: [1.0, 1.4] },
    ],
    synthesizedAssetKeys: ['water_reed_cluster'],
  },
  seasonal: {
    id: 'seasonal',
    label: 'Seasonal Landscape',
    lightingPreset: 'studio-neutral',
    groundColor: '#3d5236',
    backgroundColor: '#171e1d',
    recommendedProps: [
      { kind: 'sakura-tree', weight: 4, scaleRange: [0.8, 1.4] },
      { kind: 'pine-tree', weight: 3, scaleRange: [0.7, 1.3] },
      { kind: 'shrub-bush', weight: 3, scaleRange: [0.6, 1.1] },
      { kind: 'boulder', weight: 2, scaleRange: [0.8, 1.4] },
      { kind: 'timber-bench', weight: 1, scaleRange: [0.9, 1.1] },
    ],
    synthesizedAssetKeys: ['seasonal_autumn_birch', 'seasonal_winter_pine'],
  },
};

export const SEASONAL_VARIANTS: Record<BiomeSeason, { groundColor: string; lighting: LightingPreset }> = {
  spring: { groundColor: '#4d693d', lighting: 'warm-daylight' },
  summer: { groundColor: '#2b5329', lighting: 'warm-daylight' },
  autumn: { groundColor: '#6e4726', lighting: 'warm-daylight' },
  winter: { groundColor: '#cbd5e1', lighting: 'night-rim' },
};
