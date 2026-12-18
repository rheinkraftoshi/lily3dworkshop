import { z } from 'zod';
import { AnimationKeyframe, ObjectAnimationSpec, Vector3Tuple } from '../shared-contracts/scene-types';

export const vec3Schema = z.tuple([z.number(), z.number(), z.number()]);

const vec2Schema = z.tuple([z.number().min(-20).max(20), z.number().min(-20).max(20)]);

export const positiveScaleSchema = z.tuple([
  z.number().min(0.02).max(40),
  z.number().min(0.02).max(40),
  z.number().min(0.02).max(40),
]);

export const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const PART_SHAPES = [
  'box', 'sphere', 'cylinder', 'cone', 'torus', 'octahedron', 'dodecahedron', 'capsule',
  'lathe', 'extrude', 'tube', 'mesh',
] as const;

export const partDeformSchema = z.object({
  twist: z.number().min(-6.3).max(6.3).optional().describe('Total twist around Y in radians across the part height'),
  bend: z.number().min(-3.1).max(3.1).optional().describe('Total bend in radians across the part height (curves toward +x when positive)'),
  noise: z.number().min(0).max(0.5).optional().describe('Organic surface roughness as a fraction of part size (rocks ~0.08-0.2, foliage ~0.1-0.25)'),
  seed: z.number().int().min(0).max(9999).optional().describe('Seed for the noise pattern'),
});

export const partMeshSchema = z.object({
  positions: z.array(z.number().min(-20).max(20)).min(9).max(4500).describe('Flat [x, y, z, x, y, z, ...] vertex list (max 1500 vertices)'),
  indices: z.array(z.number().int().min(0)).min(3).max(9000).optional().describe('Triangle indices, counter-clockwise seen from outside. Omit to treat positions as a triangle soup (flat shading)'),
}).superRefine((mesh, ctx) => {
  if (mesh.positions.length % 3 !== 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'positions length must be a multiple of 3', path: ['positions'] });
    return;
  }
  const vertexCount = mesh.positions.length / 3;
  if (mesh.indices) {
    if (mesh.indices.length % 3 !== 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'indices length must be a multiple of 3', path: ['indices'] });
    } else if (mesh.indices.some((i) => i >= vertexCount)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `indices must be below the vertex count (${vertexCount})`, path: ['indices'] });
    }
  } else if (vertexCount % 3 !== 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'without indices, positions must hold whole triangles (multiple of 9 numbers)', path: ['positions'] });
  }
});

/** Shape-specific geometry inputs shared by part creation and part patching. */
export const partGeometryFields = {
  profile: z.array(vec2Schema).min(2).max(40).optional().describe('lathe: [radius, y] points listed bottom to top, revolved around the Y axis (e.g. vase, bottle, column)'),
  outline: z.array(vec2Schema).min(3).max(64).optional().describe('extrude: closed 2D polygon of [x, y] points (e.g. sign, gear, furniture side)'),
  depth: z.number().min(0.01).max(10).optional().describe('extrude: thickness along Z'),
  bevel: z.number().min(0).max(1).optional().describe('extrude: bevel size for softened edges'),
  path: z.array(vec3Schema).min(2).max(32).optional().describe('tube: spline control points, relative to the part position (set position to [0,0,0] to use them as world coordinates)'),
  radius: z.number().min(0.005).max(2).optional().describe('tube: radius at the start of the path'),
  mesh: partMeshSchema.optional().describe('mesh: raw low-poly triangle data'),
  deform: partDeformSchema.optional().describe('Optional twist, bend and noise for organic shapes'),
};

export const blueprintPartSchema = z.object({
  name: z.string().min(1).max(40).optional(),
  parent: z.string().min(1).max(40).optional().describe('Optional parent part name e.g. head, torso, canopy'),
  pivot: vec3Schema.optional().describe('Optional [x, y, z] joint pivot center for natural rotation'),
  shape: z.enum(PART_SHAPES).describe('Primitive (box, sphere, cylinder, cone, torus, octahedron, dodecahedron, capsule) or parametric (lathe, extrude, tube, mesh). Parametric shapes need their matching fields; lathe/extrude are centered on their bounding box, tube/mesh keep authored coordinates'),
  position: vec3Schema.default([0, 0.5, 0]),
  rotation: vec3Schema.default([0, 0, 0]),
  scale: positiveScaleSchema.default([1, 1, 1]),
  taper: z.number().min(0.05).max(2).optional().describe('Top radius ratio for cylinder (e.g. 0.5 tapers upward); end radius ratio for tube'),
  ...partGeometryFields,
  color: hexColorSchema.default('#94a3b8'),
  roughness: z.number().min(0.05).max(1).default(0.55),
  metalness: z.number().min(0).max(1).default(0.15),
  opacity: z.number().min(0.1).max(1).optional(),
  emissive: hexColorSchema.optional(),
  emissiveIntensity: z.number().min(0).max(5).optional(),
  tintable: z.boolean().optional().default(false),
});

export const animationKeyframeSchema = z.object({
  id: z.string().min(1).max(60).optional(),
  time: z.number().min(0).max(120),
  targetPart: z.string().min(1).max(60).optional().describe('Named joint/part e.g. head, eyeL, earL, clothes, armL, tail, canopy, or omit for whole object'),
  property: z.enum(['position', 'rotation', 'scale']),
  value: vec3Schema,
  interpolation: z.enum(['linear', 'smooth', 'step']).optional().default('smooth'),
});

export const objectAnimationSchema = z.object({
  enabled: z.boolean().default(true),
  preset: z.enum([
    'none', 'idle-bob', 'spin', 'sway', 'walk-cycle', 'bounce',
    'anime-idle', 'chibi-hop', 'wave-hi', 'blink-talk', 'tail-wag',
    'walk-run', 'combat-strike', 'dance-step', 'acrobat-flip', 'cinematic-pose',
    'custom', 'embedded',
  ]).default('idle-bob'),
  clipName: z.string().min(1).max(80).optional(),
  duration: z.number().min(0.2).max(120).default(2.4),
  loop: z.enum(['repeat', 'once', 'pingpong']).default('repeat'),
  speed: z.number().min(0.1).max(5).default(1),
  keyframes: z.array(animationKeyframeSchema).max(64).default([]),
});

export type RawAnimationInput = z.infer<typeof objectAnimationSchema>;

export function normalizeAnimationInput(input: RawAnimationInput): ObjectAnimationSpec {
  const keyframes: AnimationKeyframe[] = input.keyframes.map((k, idx) => ({
    id: k.id ?? `kf_${Date.now().toString(36)}_${idx}`,
    time: Number(k.time.toFixed(3)),
    targetPart: k.targetPart?.trim() || undefined,
    property: k.property,
    value: k.value as Vector3Tuple,
    interpolation: k.interpolation ?? 'smooth',
  }));
  return {
    enabled: input.enabled && input.preset !== 'none',
    preset: input.preset,
    clipName: input.clipName,
    duration: input.duration,
    loop: input.loop,
    speed: input.speed,
    keyframes,
  };
}

export function mcpJsonResult(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}
