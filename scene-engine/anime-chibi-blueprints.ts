import {
  AssetBlueprintPart,
  BlueprintPartShape,
  CustomAssetCategory,
  Vector3Tuple,
} from '../shared-contracts/scene-types';
import { LILY_PARTS } from './lily-blueprint';

type PartOpts = Partial<Omit<AssetBlueprintPart, 'name' | 'shape' | 'position' | 'scale' | 'color'>>;

function p(
  name: string,
  shape: BlueprintPartShape,
  position: Vector3Tuple,
  scale: Vector3Tuple,
  color: string,
  opts: PartOpts = {}
): AssetBlueprintPart {
  return {
    name,
    shape,
    position,
    rotation: opts.rotation ?? [0, 0, 0],
    scale,
    color,
    roughness: opts.roughness ?? 0.65,
    metalness: opts.metalness ?? 0.04,
    ...opts,
  };
}

export const ANIME_HERO_PARTS: AssetBlueprintPart[] = [
  p('legL', 'cylinder', [-0.11, 0.34, 0], [0.14, 0.68, 0.14], '#1e293b', { pivot: [-0.11, 0.68, 0], roughness: 0.78 }),
  p('legR', 'cylinder', [0.11, 0.34, 0], [0.14, 0.68, 0.14], '#1e293b', { pivot: [0.11, 0.68, 0], roughness: 0.78 }),
  p('bootL', 'box', [-0.11, 0.07, 0.04], [0.16, 0.14, 0.25], '#0f172a', { parent: 'legL', roughness: 0.5 }),
  p('bootR', 'box', [0.11, 0.07, 0.04], [0.16, 0.14, 0.25], '#0f172a', { parent: 'legR', roughness: 0.5 }),
  p('torso', 'cylinder', [0, 0.94, 0], [0.34, 0.54, 0.24], '#f8fafc', { pivot: [0, 0.7, 0], taper: 1.15 }),
  p('clothes', 'cylinder', [0, 0.92, 0], [0.4, 0.56, 0.28], '#3b82f6', { taper: 1.08, tintable: true, parent: 'torso' }),
  p('collar', 'torus', [0, 1.21, 0], [0.22, 0.22, 0.14], '#f59e0b', { rotation: [1.57, 0, 0], parent: 'torso', metalness: 0.25 }),
  p('armL', 'capsule', [-0.27, 0.96, 0], [0.12, 0.48, 0.12], '#3b82f6', { pivot: [-0.2, 1.14, 0], rotation: [0, 0, 0.16], tintable: true }),
  p('armR', 'capsule', [0.27, 0.96, 0], [0.12, 0.48, 0.12], '#3b82f6', { pivot: [0.2, 1.14, 0], rotation: [0, 0, -0.16], tintable: true }),
  p('head', 'sphere', [0, 1.48, 0], [0.44, 0.44, 0.42], '#fde2c8', { pivot: [0, 1.22, 0], roughness: 0.62 }),
  p('earL', 'sphere', [-0.21, 1.46, 0], [0.06, 0.1, 0.07], '#f7cfa9', { parent: 'head' }),
  p('earR', 'sphere', [0.21, 1.46, 0], [0.06, 0.1, 0.07], '#f7cfa9', { parent: 'head' }),
  p('eyeL', 'sphere', [-0.09, 1.47, 0.18], [0.085, 0.11, 0.05], '#1e40af', { parent: 'head', roughness: 0.18, emissive: '#1d4ed8', emissiveIntensity: 0.2 }),
  p('eyeR', 'sphere', [0.09, 1.47, 0.18], [0.085, 0.11, 0.05], '#1e40af', { parent: 'head', roughness: 0.18, emissive: '#1d4ed8', emissiveIntensity: 0.2 }),
  p('hairTop', 'sphere', [0, 1.56, -0.02], [0.49, 0.42, 0.47], '#1e293b', { parent: 'head', roughness: 0.48 }),
  p('hairBangs', 'cone', [0, 1.62, 0.16], [0.34, 0.22, 0.16], '#1e293b', { parent: 'head', rotation: [2.6, 0, 0], roughness: 0.48 }),
  p('hairBack', 'box', [0, 1.38, -0.17], [0.38, 0.42, 0.16], '#1e293b', { parent: 'head', roughness: 0.48 }),
];

export const ANIME_CHIBI_PARTS: AssetBlueprintPart[] = [
  p('legL', 'capsule', [-0.09, 0.16, 0], [0.13, 0.28, 0.13], '#334155', { pivot: [-0.09, 0.3, 0] }),
  p('legR', 'capsule', [0.09, 0.16, 0], [0.13, 0.28, 0.13], '#334155', { pivot: [0.09, 0.3, 0] }),
  p('torso', 'cylinder', [0, 0.44, 0], [0.28, 0.34, 0.24], '#fdf2f8', { pivot: [0, 0.3, 0] }),
  p('clothes', 'cylinder', [0, 0.38, 0], [0.28, 0.28, 0.28], '#ec4899', { taper: 0.65, tintable: true, parent: 'torso' }),
  p('armL', 'capsule', [-0.22, 0.47, 0], [0.11, 0.26, 0.11], '#fde2c8', { pivot: [-0.14, 0.56, 0], rotation: [0, 0, 0.36] }),
  p('armR', 'capsule', [0.22, 0.47, 0], [0.11, 0.26, 0.11], '#fde2c8', { pivot: [0.14, 0.56, 0], rotation: [0, 0, -0.36] }),
  p('tail', 'capsule', [0, 0.34, -0.22], [0.08, 0.36, 0.08], '#1f2937', { pivot: [0, 0.34, -0.12], rotation: [-0.9, 0, 0] }),
  p('head', 'sphere', [0, 0.9, 0], [0.58, 0.54, 0.54], '#fde2c8', { pivot: [0, 0.62, 0], roughness: 0.6 }),
  p('eyeL', 'sphere', [-0.12, 0.87, 0.23], [0.11, 0.14, 0.06], '#7c3aed', { parent: 'head', roughness: 0.15, emissive: '#a855f7', emissiveIntensity: 0.25 }),
  p('eyeR', 'sphere', [0.12, 0.87, 0.23], [0.11, 0.14, 0.06], '#7c3aed', { parent: 'head', roughness: 0.15, emissive: '#a855f7', emissiveIntensity: 0.25 }),
  p('blushL', 'sphere', [-0.19, 0.8, 0.2], [0.08, 0.04, 0.04], '#fb7185', { parent: 'head' }),
  p('blushR', 'sphere', [0.19, 0.8, 0.2], [0.08, 0.04, 0.04], '#fb7185', { parent: 'head' }),
  p('mouth', 'sphere', [0, 0.76, 0.25], [0.05, 0.03, 0.03], '#f43f5e', { parent: 'head' }),
  p('hairTop', 'sphere', [0, 0.98, -0.02], [0.62, 0.5, 0.58], '#1f2937', { parent: 'head', roughness: 0.48 }),
  p('hairTwinL', 'capsule', [-0.31, 0.82, -0.04], [0.14, 0.42, 0.14], '#1f2937', { pivot: [-0.26, 1.0, -0.02], parent: 'head', rotation: [0, 0, -0.22] }),
  p('hairTwinR', 'capsule', [0.31, 0.82, -0.04], [0.14, 0.42, 0.14], '#1f2937', { pivot: [0.26, 1.0, -0.02], parent: 'head', rotation: [0, 0, 0.22] }),
  p('earL', 'cone', [-0.17, 1.24, 0.04], [0.15, 0.22, 0.12], '#1f2937', { parent: 'head', rotation: [0.1, 0, 0.28] }),
  p('earR', 'cone', [0.17, 1.24, 0.04], [0.15, 0.22, 0.12], '#1f2937', { parent: 'head', rotation: [0.1, 0, -0.28] }),
];

export const HOUSE_CAT_PARTS: AssetBlueprintPart[] = [
  p('legFL', 'cylinder', [-0.1, 0.16, 0.18], [0.09, 0.32, 0.09], '#f59e0b', { pivot: [-0.1, 0.3, 0.18], tintable: true }),
  p('legFR', 'cylinder', [0.1, 0.16, 0.18], [0.09, 0.32, 0.09], '#f59e0b', { pivot: [0.1, 0.3, 0.18], tintable: true }),
  p('legBL', 'cylinder', [-0.11, 0.16, -0.18], [0.1, 0.32, 0.1], '#f59e0b', { pivot: [-0.11, 0.3, -0.18], tintable: true }),
  p('legBR', 'cylinder', [0.11, 0.16, -0.18], [0.1, 0.32, 0.1], '#f59e0b', { pivot: [0.11, 0.3, -0.18], tintable: true }),
  p('torso', 'capsule', [0, 0.36, 0], [0.28, 0.56, 0.28], '#f59e0b', { rotation: [1.57, 0, 0], tintable: true }),
  p('chest', 'sphere', [0, 0.34, 0.2], [0.23, 0.22, 0.18], '#fef3c7', { parent: 'torso' }),
  p('collar', 'torus', [0, 0.45, 0.24], [0.22, 0.22, 0.12], '#ef4444', { rotation: [1.1, 0, 0], parent: 'torso' }),
  p('bell', 'sphere', [0, 0.38, 0.34], [0.07, 0.07, 0.07], '#facc15', { metalness: 0.85, roughness: 0.2, parent: 'torso' }),
  p('head', 'sphere', [0, 0.58, 0.3], [0.3, 0.28, 0.28], '#f59e0b', { pivot: [0, 0.46, 0.24], tintable: true }),
  p('earL', 'cone', [-0.1, 0.76, 0.28], [0.1, 0.16, 0.09], '#f59e0b', { rotation: [0.1, 0, 0.26], tintable: true, parent: 'head' }),
  p('earR', 'cone', [0.1, 0.76, 0.28], [0.1, 0.16, 0.09], '#f59e0b', { rotation: [0.1, 0, -0.26], tintable: true, parent: 'head' }),
  p('eyeL', 'sphere', [-0.07, 0.6, 0.41], [0.055, 0.07, 0.04], '#10b981', { roughness: 0.15, emissive: '#34d399', emissiveIntensity: 0.2, parent: 'head' }),
  p('eyeR', 'sphere', [0.07, 0.6, 0.41], [0.055, 0.07, 0.04], '#10b981', { roughness: 0.15, emissive: '#34d399', emissiveIntensity: 0.2, parent: 'head' }),
  p('nose', 'sphere', [0, 0.55, 0.44], [0.04, 0.03, 0.03], '#fb7185', { parent: 'head' }),
  p('tail', 'capsule', [0, 0.54, -0.34], [0.07, 0.48, 0.07], '#f59e0b', { pivot: [0, 0.38, -0.24], rotation: [-0.55, 0, 0], tintable: true }),
];

export const SAKURA_TREE_PARTS: AssetBlueprintPart[] = [
  p('roots', 'cylinder', [0, 0.12, 0], [0.58, 0.24, 0.58], '#4a352d', { taper: 0.5, roughness: 0.9 }),
  p('trunk', 'cylinder', [0, 0.85, 0], [0.3, 1.5, 0.3], '#523a32', { taper: 0.68, roughness: 0.88 }),
  p('branchL', 'cylinder', [-0.36, 1.48, 0.08], [0.14, 0.85, 0.14], '#523a32', { rotation: [0.1, 0, 0.68], taper: 0.6 }),
  p('branchR', 'cylinder', [0.38, 1.56, -0.06], [0.13, 0.8, 0.13], '#523a32', { rotation: [-0.1, 0, -0.65], taper: 0.6 }),
  p('canopy', 'dodecahedron', [0, 2.2, 0], [1.45, 0.95, 1.4], '#f472b6', { tintable: true, roughness: 0.78 }),
  p('canopyL', 'dodecahedron', [-0.72, 1.88, 0.18], [0.95, 0.72, 0.92], '#f9a8d4', { parent: 'canopy', tintable: true, roughness: 0.78 }),
  p('canopyR', 'dodecahedron', [0.74, 1.94, -0.14], [0.92, 0.68, 0.9], '#f472b6', { parent: 'canopy', tintable: true, roughness: 0.78 }),
  p('canopyTop', 'dodecahedron', [0.04, 2.58, -0.05], [0.92, 0.64, 0.88], '#fbcfe8', { parent: 'canopy', roughness: 0.75 }),
];

export const CHARACTER_WORLD_BLUEPRINTS: Record<
  string,
  { name: string; category: CustomAssetCategory; description: string; defaultY: number; parts: AssetBlueprintPart[] }
> = {
  lily: {
    name: 'Lily',
    category: 'people',
    description: 'LilyAI chibi mascot (150cm) with pink twin-tails, ahoge, lily hair flower, bow dress, and platform shoes.',
    defaultY: 0,
    parts: LILY_PARTS,
  },
  'anime-hero': {
    name: 'Anime Hero',
    category: 'people',
    description: 'Stylized anime figure with editable eyes, hair, ears, and outfit.',
    defaultY: 0,
    parts: ANIME_HERO_PARTS,
  },
  'anime-chibi': {
    name: 'Anime Chibi',
    category: 'people',
    description: '2-head-tall chibi character with sparkling eyes, blush, cat ears, and skirt.',
    defaultY: 0,
    parts: ANIME_CHIBI_PARTS,
  },
  'house-cat': {
    name: 'House Cat',
    category: 'animals',
    description: 'Stylized cat with editable ears, eyes, collar, paws, and tail.',
    defaultY: 0,
    parts: HOUSE_CAT_PARTS,
  },
  'sakura-tree': {
    name: 'Sakura Tree',
    category: 'nature',
    description: 'Cherry blossom tree with trunk, branches, and layered pink canopy.',
    defaultY: 0,
    parts: SAKURA_TREE_PARTS,
  },
};
