import {
  CustomAssetDefinition,
  LightingPreset,
  SceneObjectSpec,
} from '../shared-contracts/scene-types';
import { createCustomAssetObjectSpec, createObjectSpec } from '../project-store/default-studio-scene';
import { BIOME_CONFIGS, BiomeSeason, BiomeType, SEASONAL_VARIANTS } from './landscape-biome-configs';
import { synthesizeMissingLandscapeAsset } from './landscape-asset-synthesizer';

export interface GenerateLandscapeOptions {
  biome: BiomeType;
  season?: BiomeSeason;
  density?: 'sparse' | 'medium' | 'dense';
  hasWater?: boolean;
  clearExisting?: boolean;
  radius?: number;
}

export interface LandscapeGenerationResult {
  objects: SceneObjectSpec[];
  synthesizedAssets: CustomAssetDefinition[];
  lightingPreset: LightingPreset;
  backgroundColor: string;
  summary: string;
}

const DENSITY_COUNTS: Record<string, number> = {
  sparse: 10,
  medium: 18,
  dense: 28,
};

export function generateLandscapeScene(
  currentObjects: SceneObjectSpec[],
  currentCustomAssets: CustomAssetDefinition[],
  options: GenerateLandscapeOptions
): LandscapeGenerationResult {
  const biome = BIOME_CONFIGS[options.biome] ?? BIOME_CONFIGS.forest;
  const targetCount = DENSITY_COUNTS[options.density ?? 'medium'] ?? 18;
  const radius = options.radius ?? 7.5;
  const baseObjects = options.clearExisting ? [] : [...currentObjects];
  const newObjects: SceneObjectSpec[] = [];
  const synthesizedAssets: CustomAssetDefinition[] = [];

  const existingAssetIds = new Set(currentCustomAssets.map((a) => a.id));

  // Synthesize missing assets for this biome
  for (const key of biome.synthesizedAssetKeys) {
    if (!existingAssetIds.has(key)) {
      const asset = synthesizeMissingLandscapeAsset(key);
      if (asset) {
        synthesizedAssets.push(asset);
        existingAssetIds.add(key);
      }
    }
  }

  const allCustomAssets = [...currentCustomAssets, ...synthesizedAssets];
  const customAssetMap = new Map(allCustomAssets.map((a) => [a.id, a]));

  // Place water feature if requested or if biome is water
  if (options.hasWater ?? (options.biome === 'water' || options.biome === 'desert')) {
    const waterObj = createObjectSpec('brook-pond', baseObjects.length + newObjects.length + 1, {
      position: [0.5, 0, 0.5],
      scale: options.biome === 'water' ? [2.4, 1.2, 2.4] : [1.4, 1, 1.4],
      rotation: [0, Math.random() * Math.PI, 0],
    });
    newObjects.push(waterObj);
  }

  // Scatter props
  const propPool = [...biome.recommendedProps];
  const synthesizedKeys = biome.synthesizedAssetKeys;

  for (let i = 0; i < targetCount; i++) {
    // Generate jittered polar coordinates leaving center clear (min radius 1.8m)
    const angle = (i / targetCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
    const dist = 1.8 + Math.random() * (radius - 1.8);
    const x = Number((Math.cos(angle) * dist).toFixed(2));
    const z = Number((Math.sin(angle) * dist).toFixed(2));
    const rotY = Number((Math.random() * Math.PI * 2).toFixed(2));

    // Choose whether to spawn a synthesized custom asset or a preset prop
    const useSynthesized = synthesizedKeys.length > 0 && Math.random() > 0.45;
    if (useSynthesized) {
      const synKey = synthesizedKeys[Math.floor(Math.random() * synthesizedKeys.length)];
      const assetDef = customAssetMap.get(synKey);
      if (assetDef) {
        const scaleVal = Number((0.85 + Math.random() * 0.45).toFixed(2));
        const customObj = createCustomAssetObjectSpec(assetDef, baseObjects.length + newObjects.length + 1, {
          position: [x, 0, z],
          rotation: [0, rotY, 0],
          scale: [scaleVal, scaleVal, scaleVal],
        });
        newObjects.push(customObj);
        continue;
      }
    }

    const item = propPool[Math.floor(Math.random() * propPool.length)];
    const sMin = item.scaleRange[0];
    const sMax = item.scaleRange[1];
    const s = Number((sMin + Math.random() * (sMax - sMin)).toFixed(2));

    const obj = createObjectSpec(item.kind, baseObjects.length + newObjects.length + 1, {
      position: [x, 0, z],
      rotation: [0, rotY, 0],
      scale: [s, s, s],
    });
    newObjects.push(obj);
  }

  const seasonOverride = options.season ? SEASONAL_VARIANTS[options.season] : null;
  const lightingPreset = seasonOverride?.lighting ?? biome.lightingPreset;
  const backgroundColor = seasonOverride?.groundColor ?? biome.backgroundColor;

  return {
    objects: [...baseObjects, ...newObjects],
    synthesizedAssets,
    lightingPreset,
    backgroundColor,
    summary: `Generated ${options.biome} landscape with ${newObjects.length} objects (${synthesizedAssets.length} synthesized assets)`,
  };
}
