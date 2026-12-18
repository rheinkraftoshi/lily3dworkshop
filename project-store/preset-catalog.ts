import {
  MaterialPreset,
  ObjectPresetDefinition,
  PresetCategory,
  StarterTemplateId,
} from '../shared-contracts/scene-types';

type Kind = ObjectPresetDefinition['kind'];

function preset(
  kind: Kind,
  label: string,
  category: PresetCategory,
  description: string,
  color: string,
  roughness: number,
  metalness: number,
  defaultY = 0,
  dynamic = false,
  mass = 6,
  matPreset: MaterialPreset = 'custom',
  opacity = 1
): ObjectPresetDefinition {
  return {
    kind,
    label,
    category,
    description,
    defaultY,
    defaultScale: [1, 1, 1],
    defaultMaterial: { color, roughness, metalness, opacity, preset: matPreset },
    defaultPhysics: { enabled: dynamic, bodyType: dynamic ? 'dynamic' : 'static', mass, restitution: dynamic ? 0.42 : 0.15 },
  };
}

export const OBJECT_PRESET_CATALOG: ObjectPresetDefinition[] = [
  preset('lily', 'Lily', 'people', 'LilyAI 150cm mascot with pink twin-tails, ahoge, lily hair flower, bow dress, and platform boots.', '#f472b6', 0.58, 0.05, 0, false, 42),
  preset('anime-hero', 'Anime Hero', 'people', 'Stylized anime character with expressive eyes, sculpted hair, ears, and outfit.', '#3b82f6', 0.65, 0.05, 0, false, 60),
  preset('anime-chibi', 'Anime Chibi', 'people', 'Chibi 2-head figure with oversized eyes, blush, cat ears, and flared outfit.', '#ec4899', 0.62, 0.04, 0, false, 35),
  preset('explorer-figure', 'Explorer', 'people', 'Stylized backpacker figure with boots, jacket, and cap.', '#2d6a6d', 0.72, 0.04, 0, false, 70),
  preset('villager-figure', 'Villager', 'people', 'Stylized standing villager with tunic, satchel, and brimmed hat.', '#7c4d3a', 0.78, 0.04, 0, false, 65),
  preset('house-cat', 'House Cat', 'animals', 'Stylized cat with pointed ears, bright eyes, collar bell, paws, and tail.', '#f59e0b', 0.72, 0.03, 0, false, 6),
  preset('woodland-deer', 'Woodland Deer', 'animals', 'Antlered stag with slender legs, neck, and pale tail tuft.', '#9c6b45', 0.78, 0.02, 0, false, 85),
  preset('red-fox', 'Red Fox', 'animals', 'Standing red fox with dark paws, cream ruff, and bushy tail.', '#c45b28', 0.75, 0.02, 0, false, 14),
  preset('songbird', 'Songbird', 'animals', 'Perched songbird with swept wings, fan tail, and golden beak.', '#3b82b6', 0.68, 0.05, 0, false, 1.5),
  preset('sakura-tree', 'Sakura Tree', 'nature', 'Blossoming cherry tree with sculpted trunk and layered pink canopies.', '#f472b6', 0.78, 0.02, 0, false, 14),
  preset('oak-tree', 'Oak Tree', 'nature', 'Broad-canopy oak tree with flared roots and layered foliage.', '#3b7a47', 0.82, 0.02, 0, false, 12),
  preset('pine-tree', 'Pine Tree', 'nature', 'Tiered evergreen conifer with tapered timber trunk.', '#275c43', 0.85, 0.02, 0, false, 10),
  preset('grass-patch', 'Grass Patch', 'nature', 'Clustered nine-blade grass tuft on a mossy mound.', '#589c48', 0.78, 0.02, 0, false, 0.5),
  preset('shrub-bush', 'Flowering Bush', 'nature', 'Layered garden shrub with woody stems and blossoms.', '#46894c', 0.8, 0.02, 0, false, 2),
  preset('grassy-hill', 'Grassy Hill', 'landscape', 'Sculpted terraced meadow knoll with soil base and stones.', '#4e8a45', 0.85, 0.02, 0, false, 50),
  preset('brook-pond', 'Brook Pond', 'landscape', 'Stone-rimmed reflective water basin with lily pad.', '#3898b8', 0.16, 0.08, 0, false, 40, 'custom', 0.82),
  preset('boulder', 'Mossy Boulder', 'landscape', 'Faceted granite boulder with ground slab and moss cap.', '#6b7280', 0.9, 0.05, 0, false, 18),
  preset('rock-cluster', 'Rock Cluster', 'landscape', 'Five interlocking weathered stones forming a natural outcrop.', '#78716c', 0.92, 0.04, 0, false, 14),
  preset('campfire-hearth', 'Campfire', 'scene-setting', 'Cobble ring hearth with crossed firewood logs and glowing flame.', '#f97316', 0.45, 0.02, 0, false, 8),
  preset('wooden-fence', 'Timber Fence', 'scene-setting', 'Two-post horizontal rail fence span with diagonal brace.', '#8b5e3c', 0.78, 0.04, 0, false, 9),
  preset('stone-arch', 'Stone Arch', 'scene-setting', 'Classical masonry archway with stepped plinths and keystone.', '#9ca3af', 0.86, 0.05, 0, false, 35),
  preset('timber-bench', 'Timber Bench', 'scene-setting', 'Park bench with cast-iron frame and slatted hardwood seat.', '#9a6338', 0.72, 0.05, 0, false, 8),
  preset('lantern-post', 'Lantern Post', 'scene-setting', 'Cast-iron street lantern with cantilevered arm and warm core.', '#272f3d', 0.4, 0.8, 0, false, 9, 'anodized-slate'),
  preset('wooden-crate', 'Wooden Crate', 'scene-setting', 'Framed timber storage crate with corner posts and bracing.', '#a87444', 0.76, 0.04, 0.5, true, 2.5),
  preset('gyro-sculpture', 'Kinetic Gyro', 'scene-setting', 'Multi-ring brushed metal desk sculpture on dark slate plinth.', '#d4a656', 0.2, 0.92, 0, false, 3, 'brushed-gold'),
  preset('studio-lamp', 'Studio Lamp', 'scene-setting', 'Articulated brass-jointed studio desk lamp with warm bulb.', '#334155', 0.35, 0.78, 0, false, 2.5, 'anodized-slate'),
  preset('box', 'Cube', 'primitives', 'Standard unit cube primitive.', '#334155', 0.35, 0.78, 0.5, true, 1.5, 'anodized-slate'),
  preset('sphere', 'Sphere', 'primitives', 'Smooth subdivided sphere primitive.', '#e2e8f0', 0.85, 0.04, 0.65, true, 1.2, 'matte-ceramic'),
  preset('cylinder', 'Cylinder', 'primitives', 'Vertical cylinder column primitive.', '#334155', 0.35, 0.78, 0.6, true, 1.5, 'anodized-slate'),
  preset('cone', 'Cone', 'primitives', 'Tapered cone primitive.', '#2563eb', 0.22, 0.4, 0.6, true, 1.2, 'cobalt-enamel'),
  preset('torus', 'Torus', 'primitives', 'Precision ring torus primitive.', '#d4a656', 0.2, 0.92, 0.75, true, 1.4, 'brushed-gold'),
  preset('plane', 'Plinth', 'primitives', 'Wide low display plinth slab.', '#334155', 0.6, 0.25, 0.06, false, 10),
];

export const STARTER_SCENE_TEMPLATES: Array<{ id: StarterTemplateId; label: string; description: string }> = [
  { id: 'wildlife-meadow', label: 'Wildlife Meadow', description: 'Explorer, deer, fox, brook pond, campfire, and trees' },
  { id: 'outdoor-grove', label: 'Outdoor Grove', description: 'Trees, grass, boulders, arch, bench, and lantern' },
  { id: 'studio-showcase', label: 'Studio Showcase', description: 'Kinetic sculpture, lamp, and test solids' },
  { id: 'blank-ground', label: 'Blank Ground', description: 'Clean studio grid ready for custom builds' },
];

export function getPresetDefinition(kind: string): ObjectPresetDefinition | undefined {
  return OBJECT_PRESET_CATALOG.find((item) => item.kind === kind);
}
