import {
  CustomAssetDefinition,
  MaterialPreset,
  MaterialSpec,
  PrimitiveKind,
  ProjectSpec,
  SceneObjectSpec,
  SceneSpec,
  StarterTemplateId,
} from '../shared-contracts/scene-types';
import { getPresetDefinition } from './preset-catalog';
import { createOutdoorGroveScene, createWildlifeMeadowScene } from './starter-scenes';

export const MATERIAL_PRESETS: Record<MaterialPreset, Omit<MaterialSpec, 'preset'>> = {
  custom: { color: '#94a3b8', roughness: 0.45, metalness: 0.25, opacity: 1 },
  'brushed-gold': { color: '#d4a656', roughness: 0.2, metalness: 0.92, opacity: 1 },
  'anodized-slate': { color: '#334155', roughness: 0.35, metalness: 0.78, opacity: 1 },
  'matte-ceramic': { color: '#e2e8f0', roughness: 0.85, metalness: 0.04, opacity: 1 },
  'frosted-glass': { color: '#bae6fd', roughness: 0.14, metalness: 0.05, opacity: 0.55 },
  'cobalt-enamel': { color: '#2563eb', roughness: 0.22, metalness: 0.4, opacity: 1 },
};

export function createObjectSpec(
  kind: PrimitiveKind,
  index: number,
  overrides?: Partial<SceneObjectSpec>
): SceneObjectSpec {
  const id = `obj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const preset = getPresetDefinition(kind);
  const label = preset?.label ?? 'Imported Asset';
  const definedOverrides = overrides
    ? (Object.fromEntries(Object.entries(overrides).filter(([, v]) => v !== undefined)) as Partial<SceneObjectSpec>)
    : {};

  return {
    id,
    name: `${label} ${index}`,
    kind,
    visible: true,
    position: [0, preset?.defaultY ?? 0, 0],
    rotation: [0, 0, 0],
    scale: preset ? [...preset.defaultScale] : [1, 1, 1],
    material: preset
      ? { ...preset.defaultMaterial }
      : { ...MATERIAL_PRESETS['anodized-slate'], preset: 'anodized-slate' },
    physics: preset
      ? { ...preset.defaultPhysics }
      : { enabled: false, bodyType: 'static', mass: 1.5, restitution: 0.4 },
    ...definedOverrides,
  };
}

export function createCustomAssetObjectSpec(
  asset: CustomAssetDefinition,
  index: number,
  overrides?: Partial<SceneObjectSpec>
): SceneObjectSpec {
  const leadPart = asset.parts[0];
  return createObjectSpec('custom-asset', index, {
    name: `${asset.name} ${index}`,
    customAssetId: asset.id,
    position: [0, asset.defaultY, 0],
    scale: [1, 1, 1],
    material: {
      color: leadPart?.color ?? '#94a3b8',
      roughness: leadPart?.roughness ?? 0.55,
      metalness: leadPart?.metalness ?? 0.15,
      opacity: leadPart?.opacity ?? 1,
      preset: 'custom',
    },
    physics: { enabled: false, bodyType: 'static', mass: 4, restitution: 0.25 },
    animation: asset.defaultAnimation ? structuredClone(asset.defaultAnimation) : undefined,
    ...overrides,
  });
}


export function createStarterScene(
  templateId: StarterTemplateId,
  id = `scene_${Date.now().toString(36)}`,
  customName?: string
): SceneSpec {
  if (templateId === 'wildlife-meadow') {
    return createWildlifeMeadowScene(id, customName || 'Wildlife Meadow');
  }
  if (templateId === 'outdoor-grove') {
    return createOutdoorGroveScene(id, customName || 'Outdoor Courtyard Grove');
  }
  if (templateId === 'blank-ground') {
    return {
      id,
      name: customName || 'Blank Ground',
      background: '#11151c',
      showGrid: true,
      gravity: -9.81,
      lighting: { preset: 'studio-neutral', keyIntensity: 2.2, fillIntensity: 0.9, exposure: 1.1 },
      camera: { position: [5.4, 3.8, 6.2], target: [0, 0.9, 0], fov: 45 },
      objects: [],
    };
  }
  return createDefaultScene(id, customName || 'Main Assembly');
}

export function createDefaultScene(id = 'scene_studio_main', name = 'Main Assembly'): SceneSpec {
  return {
    id,
    name,
    background: '#11151c',
    showGrid: true,
    gravity: -9.81,
    lighting: { preset: 'studio-neutral', keyIntensity: 2.2, fillIntensity: 0.9, exposure: 1.1 },
    camera: { position: [5.4, 3.8, 6.2], target: [0, 0.9, 0], fov: 45 },
    objects: [
      {
        id: 'obj_hero_gyro',
        name: 'Kinetic Gyro Sculpture',
        kind: 'gyro-sculpture',
        visible: true,
        position: [0, 0, 0],
        rotation: [0, 0.35, 0],
        scale: [1, 1, 1],
        material: { ...MATERIAL_PRESETS['brushed-gold'], preset: 'brushed-gold' },
        physics: { enabled: false, bodyType: 'static', mass: 3, restitution: 0.3 },
      },
      {
        id: 'obj_studio_lamp',
        name: 'Articulated Studio Lamp',
        kind: 'studio-lamp',
        visible: true,
        position: [-2.4, 0, -1.2],
        rotation: [0, 0.65, 0],
        scale: [1, 1, 1],
        material: { ...MATERIAL_PRESETS['anodized-slate'], preset: 'anodized-slate' },
        physics: { enabled: false, bodyType: 'static', mass: 2.5, restitution: 0.2 },
      },
      {
        id: 'obj_orb_ceramic',
        name: 'Ceramic Test Sphere',
        kind: 'sphere',
        visible: true,
        position: [2.1, 1.8, 0.8],
        rotation: [0, 0, 0],
        scale: [0.85, 0.85, 0.85],
        material: { ...MATERIAL_PRESETS['matte-ceramic'], preset: 'matte-ceramic' },
        physics: { enabled: true, bodyType: 'dynamic', mass: 1.2, restitution: 0.65 },
      },
      {
        id: 'obj_cobalt_prism',
        name: 'Cobalt Calibration Block',
        kind: 'box',
        visible: true,
        position: [-1.8, 2.2, 1.6],
        rotation: [0.15, 0.5, 0.08],
        scale: [0.9, 0.9, 0.9],
        material: { ...MATERIAL_PRESETS['cobalt-enamel'], preset: 'cobalt-enamel' },
        physics: { enabled: true, bodyType: 'dynamic', mass: 1.8, restitution: 0.38 },
      },
    ],
  };
}

export function createDefaultProjects(): ProjectSpec[] {
  const defaultScene = createDefaultScene();
  return [
    {
      id: 'proj_lily_showcase',
      name: 'Kinetic Desk Prototype',
      owner: 'Studio Workspace',
      updatedAt: new Date().toISOString(),
      activeSceneId: defaultScene.id,
      scenes: [defaultScene],
    },
  ];
}
