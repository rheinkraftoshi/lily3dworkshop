export type PrimitiveKind =
  | 'box' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'plane'
  | 'studio-lamp' | 'gyro-sculpture'
  | 'oak-tree' | 'pine-tree' | 'sakura-tree' | 'grass-patch' | 'shrub-bush'
  | 'boulder' | 'rock-cluster' | 'stone-arch' | 'timber-bench' | 'lantern-post' | 'wooden-crate'
  | 'explorer-figure' | 'villager-figure' | 'anime-hero' | 'anime-chibi' | 'lily'
  | 'woodland-deer' | 'red-fox' | 'house-cat' | 'songbird'
  | 'grassy-hill' | 'brook-pond' | 'campfire-hearth' | 'wooden-fence'
  | 'custom-asset' | 'imported-glb';

export type PresetCategory = 'people' | 'animals' | 'nature' | 'landscape' | 'scene-setting' | 'primitives';

export type CustomAssetCategory = 'people' | 'animals' | 'nature' | 'landscape' | 'scene-setting' | 'custom';

export type BlueprintPartShape =
  | 'box' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'octahedron' | 'dodecahedron' | 'capsule'
  | 'lathe' | 'extrude' | 'tube' | 'mesh';

/** Optional vertex deformation applied after a part's geometry is built. */
export interface PartDeform {
  /** Total twist around Y in radians across the part height. */
  twist?: number;
  /** Total bend in radians across the part height (curves toward +x when positive). */
  bend?: number;
  /** Surface roughness as a fraction of part size (0 to 0.5). */
  noise?: number;
  /** Seed for the noise pattern. */
  seed?: number;
}

/** Raw triangle mesh for shape 'mesh'. Omit indices to treat positions as a triangle soup. */
export interface PartMeshData {
  positions: number[];
  indices?: number[];
}

export interface AssetBlueprintPart {
  name?: string;
  parent?: string;
  pivot?: Vector3Tuple;
  shape: BlueprintPartShape;
  position: Vector3Tuple;
  rotation: Vector3Tuple;
  scale: Vector3Tuple;
  /** Cylinder: top radius ratio. Tube: end radius ratio relative to the start. */
  taper?: number;
  /** lathe: [radius, y] points listed bottom to top, revolved around the Y axis. */
  profile?: Array<[number, number]>;
  /** extrude: closed 2D polygon of [x, y] points. */
  outline?: Array<[number, number]>;
  /** extrude: thickness along Z. */
  depth?: number;
  /** extrude: bevel size. */
  bevel?: number;
  /** tube: spline control points, relative to the part position. */
  path?: Vector3Tuple[];
  /** tube: radius at the start of the path. */
  radius?: number;
  /** mesh: raw vertex and index data. */
  mesh?: PartMeshData;
  /** Optional twist, bend and noise applied to any shape. */
  deform?: PartDeform;
  color: string;
  roughness: number;
  metalness: number;
  opacity?: number;
  emissive?: string;
  emissiveIntensity?: number;
  tintable?: boolean;
}

export type AnimationPreset =
  | 'none' | 'idle-bob' | 'spin' | 'sway' | 'walk-cycle' | 'bounce'
  | 'anime-idle' | 'chibi-hop' | 'wave-hi' | 'blink-talk' | 'tail-wag'
  | 'walk-run' | 'combat-strike' | 'dance-step' | 'acrobat-flip' | 'cinematic-pose'
  | 'custom' | 'embedded';
export type AnimationLoopMode = 'repeat' | 'once' | 'pingpong';
export type AnimationInterpolation = 'linear' | 'smooth' | 'step';
export type AnimationTargetProperty = 'position' | 'rotation' | 'scale';

export interface AnimationKeyframe {
  id: string;
  time: number;
  targetPart?: string;
  property: AnimationTargetProperty;
  value: Vector3Tuple;
  interpolation?: AnimationInterpolation;
}

export interface ObjectAnimationSpec {
  enabled: boolean;
  preset: AnimationPreset;
  clipName?: string;
  duration: number;
  loop: AnimationLoopMode;
  speed: number;
  keyframes: AnimationKeyframe[];
}

export interface CustomAssetDefinition {
  id: string;
  name: string;
  category: CustomAssetCategory;
  description: string;
  defaultY: number;
  parts: AssetBlueprintPart[];
  defaultAnimation?: ObjectAnimationSpec;
  createdBy: 'mcp' | 'studio';
  updatedAt: string;
}

export type StarterTemplateId =
  | 'studio-showcase'
  | 'outdoor-grove'
  | 'wildlife-meadow'
  | 'blank-ground';

export interface ObjectPresetDefinition {
  kind: Exclude<PrimitiveKind, 'imported-glb' | 'custom-asset'>;
  label: string;
  category: PresetCategory;
  description: string;
  defaultY: number;
  defaultScale: Vector3Tuple;
  defaultMaterial: MaterialSpec;
  defaultPhysics: PhysicsBodySpec;
}

export type MaterialPreset =
  | 'custom' | 'brushed-gold' | 'anodized-slate' | 'matte-ceramic' | 'frosted-glass' | 'cobalt-enamel';

export type Vector3Tuple = [number, number, number];

export interface MaterialSpec {
  color: string;
  roughness: number;
  metalness: number;
  opacity: number;
  preset: MaterialPreset;
}

export interface PhysicsBodySpec {
  enabled: boolean;
  bodyType: 'dynamic' | 'static';
  mass: number;
  restitution: number;
}

export interface SceneObjectSpec {
  id: string;
  name: string;
  kind: PrimitiveKind;
  visible: boolean;
  position: Vector3Tuple;
  rotation: Vector3Tuple;
  scale: Vector3Tuple;
  material: MaterialSpec;
  physics: PhysicsBodySpec;
  importedAssetId?: string;
  customAssetId?: string;
  animation?: ObjectAnimationSpec;
  /** Imported VRM only: expression weights (0 to 1) by VRM expression name, e.g. happy, blink, aa. */
  vrmExpressions?: Record<string, number>;
  /** Imported VRM only: tint (#rrggbb) by material name. Materials without an entry keep the file's colors. */
  vrmMaterialColors?: Record<string, string>;
}

export type LightingPreset = 'studio-neutral' | 'warm-daylight' | 'night-rim';

export interface LightingConfig {
  preset: LightingPreset;
  keyIntensity: number;
  fillIntensity: number;
  exposure: number;
}

export type CameraPreset = 'isometric' | 'front' | 'top' | 'side';

export interface CameraConfig {
  position: Vector3Tuple;
  target: Vector3Tuple;
  fov: number;
}

export interface SceneSpec {
  id: string;
  name: string;
  background: string;
  showGrid: boolean;
  objects: SceneObjectSpec[];
  lighting: LightingConfig;
  camera: CameraConfig;
  gravity: number;
  animationPlaying?: boolean;
  animationTime?: number;
}

export interface ProjectSpec {
  id: string;
  name: string;
  owner: string;
  updatedAt: string;
  scenes: SceneSpec[];
  activeSceneId: string;
}

export interface PreviewSession {
  id: string;
  projectId: string;
  sceneId: string;
  mode: 'interactive' | 'readonly';
  expiresAt: string;
  url: string;
}

export type TransformMode = 'translate' | 'rotate' | 'scale';

/** A named VRM material that can be tinted, with its original base color as sRGB hex. */
export interface VrmMaterialSlot {
  name: string;
  color: string;
}

export interface ImportedAssetRecord {
  id: string;
  name: string;
  byteLength: number;
  format: 'glb' | 'gltf';
  addedAt: string;
  clipNames?: string[];
  /** VRM models only; filled in by the browser after parsing. */
  vrmMaterials?: VrmMaterialSlot[];
}

export interface McpToolLogEntry {
  id: string;
  tool: string;
  ok: boolean;
  summary: string;
  timestamp: string;
}

export interface McpAuthStatus {
  mode: 'env' | 'claimed' | 'unconfigured';
  endpointPath: string;
}
