import { z } from 'zod';
import { AnimationKeyframe, ObjectAnimationSpec, Vector3Tuple } from '../shared-contracts/scene-types';

export const vec3Schema = z.tuple([z.number(), z.number(), z.number()]);

export const positiveScaleSchema = z.tuple([
  z.number().min(0.02).max(40),
  z.number().min(0.02).max(40),
  z.number().min(0.02).max(40),
]);

export const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const blueprintPartSchema = z.object({
  name: z.string().min(1).max(40).optional(),
  parent: z.string().min(1).max(40).optional().describe('Optional parent part name e.g. head, torso, canopy'),
  pivot: vec3Schema.optional().describe('Optional [x, y, z] joint pivot center for natural rotation'),
  shape: z.enum(['box', 'sphere', 'cylinder', 'cone', 'torus', 'octahedron', 'dodecahedron', 'capsule']),
  position: vec3Schema.default([0, 0.5, 0]),
  rotation: vec3Schema.default([0, 0, 0]),
  scale: positiveScaleSchema.default([1, 1, 1]),
  taper: z.number().min(0.05).max(2).optional().describe('Top radius ratio for cylinder (e.g. 0.5 tapers upward)'),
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
