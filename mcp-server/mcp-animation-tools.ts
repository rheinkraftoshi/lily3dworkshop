import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { bakeObjectPresetKeyframes } from '../scene-engine/animation-presets';
import { buildSceneObjectMesh, disposeObject3D } from '../scene-engine/procedural-models';
import { ServerSceneStore } from '../server-core/scene-store';
import { AnimationPreset, CustomAssetDefinition, ObjectAnimationSpec } from '../shared-contracts/scene-types';
import { animationKeyframeSchema, mcpJsonResult, normalizeAnimationInput } from './mcp-schemas';

const PRESET_VALUES = [
  'none', 'idle-bob', 'spin', 'sway', 'walk-cycle', 'bounce',
  'anime-idle', 'chibi-hop', 'wave-hi', 'blink-talk', 'tail-wag',
  'walk-run', 'combat-strike', 'dance-step', 'acrobat-flip', 'cinematic-pose',
  'custom', 'embedded',
] as const;

export function registerAnimationTools(server: McpServer, store: ServerSceneStore): void {
  server.registerTool(
    'set_object_animation',
    {
      description: 'Attach or update an anime/chibi/general motion preset, embedded GLB clip, or keyframe timeline animation on any scene object.',
      inputSchema: {
        objectId: z.string().min(1),
        enabled: z.boolean().default(true),
        preset: z.enum(PRESET_VALUES).default('anime-idle'),
        clipName: z.string().min(1).max(80).optional().describe('Embedded clip name when preset is "embedded"'),
        duration: z.number().min(0.2).max(120).default(2.4),
        loop: z.enum(['repeat', 'once', 'pingpong']).default('repeat'),
        speed: z.number().min(0.1).max(5).default(1),
        keyframes: z.array(animationKeyframeSchema).max(64).default([]),
      },
    },
    async ({ objectId, enabled, preset, clipName, duration, loop, speed, keyframes }) => {
      const animation: ObjectAnimationSpec = normalizeAnimationInput({
        enabled, preset, clipName, duration, loop, speed, keyframes,
      });

      let updatedName = '';
      store.mutateActiveScene((s) => ({
        ...s,
        objects: s.objects.map((o) => {
          if (o.id !== objectId) return o;
          updatedName = o.name;
          return { ...o, animation };
        }),
      }), 'mcp');

      if (!updatedName) {
        store.recordToolEvent('set_object_animation', false, `Object ${objectId} not found`);
        return mcpJsonResult({ ok: false, error: 'Object not found in active scene' });
      }
      store.recordToolEvent('set_object_animation', true, `${animation.enabled ? 'Animated' : 'Cleared animation on'} "${updatedName}" (${animation.preset})`);
      return mcpJsonResult({ ok: true, objectId, name: updatedName, animation });
    }
  );

  server.registerTool(
    'bake_preset_to_keyframes',
    {
      description: 'Bake an object motion preset (such as anime-idle, chibi-hop, wave-hi, blink-talk, tail-wag, walk-cycle) into editable per-joint keyframes.',
      inputSchema: {
        objectId: z.string().min(1),
        preset: z.enum(['idle-bob', 'spin', 'sway', 'walk-cycle', 'bounce', 'anime-idle', 'chibi-hop', 'wave-hi', 'blink-talk', 'tail-wag']).optional(),
        duration: z.number().min(0.2).max(20).optional(),
      },
    },
    async ({ objectId, preset, duration }) => {
      const obj = store.getActiveScene().objects.find((o) => o.id === objectId);
      if (!obj) {
        store.recordToolEvent('bake_preset_to_keyframes', false, `Object ${objectId} not found`);
        return mcpJsonResult({ ok: false, error: 'Object not found' });
      }
      const sourceAnim: ObjectAnimationSpec = {
        enabled: true,
        preset: (preset ?? obj.animation?.preset ?? 'anime-idle') as AnimationPreset,
        duration: duration ?? obj.animation?.duration ?? 2.4,
        loop: obj.animation?.loop ?? 'repeat',
        speed: obj.animation?.speed ?? 1,
        keyframes: [],
      };
      const assetMap = new Map<string, CustomAssetDefinition>(store.getCustomAssets().map((a) => [a.id, a]));
      const wrapper = buildSceneObjectMesh({ ...obj, animation: sourceAnim }, new Map(), assetMap);
      const baked = bakeObjectPresetKeyframes({ ...obj, animation: sourceAnim }, wrapper);
      disposeObject3D(wrapper);

      if (baked.length === 0) {
        store.recordToolEvent('bake_preset_to_keyframes', false, `No bakeable preset tracks on "${obj.name}"`);
        return mcpJsonResult({ ok: false, error: 'No motion preset tracks produced for this object.' });
      }
      const nextAnim: ObjectAnimationSpec = { ...sourceAnim, preset: 'custom', enabled: true, keyframes: baked };
      store.mutateActiveScene((s) => ({
        ...s,
        objects: s.objects.map((o) => (o.id === objectId ? { ...o, animation: nextAnim } : o)),
      }), 'mcp');
      store.recordToolEvent('bake_preset_to_keyframes', true, `Baked ${baked.length} keyframes on "${obj.name}"`);
      return mcpJsonResult({ ok: true, objectId, keyframeCount: baked.length, animation: nextAnim });
    }
  );

  server.registerTool(
    'play_scene_animation',
    {
      description: 'Play, pause, seek, or reset animation timeline playback across the live 3D studio scene.',
      inputSchema: {
        playing: z.boolean().optional().describe('True to play animations continuously, false to pause'),
        time: z.number().min(0).max(120).optional().describe('Seek playback cursor to timestamp in seconds'),
        reset: z.boolean().optional().describe('Pause and rewind timeline cursor back to 0.00s'),
      },
    },
    async ({ playing, time, reset }) => {
      const next = store.mutateActiveScene((s) => {
        if (reset) return { ...s, animationPlaying: false, animationTime: 0 };
        return { ...s, animationPlaying: playing ?? s.animationPlaying ?? false, animationTime: time ?? s.animationTime ?? 0 };
      }, 'mcp');
      const stateLabel = next.animationPlaying ? 'Playing' : 'Paused';
      store.recordToolEvent('play_scene_animation', true, `${stateLabel} animations @ ${(next.animationTime ?? 0).toFixed(2)}s`);
      return mcpJsonResult({ ok: true, animationPlaying: Boolean(next.animationPlaying), animationTime: next.animationTime ?? 0 });
    }
  );

  server.registerTool(
    'create_joint_keyframe_animation',
    {
      description: 'Programmatically create custom joint manipulation keyframes (position, rotation, scale) for any avatar part or joint (e.g. head, armL, armR, legL, legR, torso, hairTwinL) to build custom motions.',
      inputSchema: {
        objectId: z.string().min(1),
        duration: z.number().min(0.2).max(60).default(2.4),
        keyframes: z.array(z.object({
          time: z.number().min(0),
          targetPart: z.string().min(1),
          property: z.enum(['position', 'rotation', 'scale']),
          value: z.tuple([z.number(), z.number(), z.number()]),
          interpolation: z.enum(['linear', 'smooth', 'step']).default('linear'),
        })).min(1).max(32),
      },
    },
    async ({ objectId, duration, keyframes }) => {
      const obj = store.getActiveScene().objects.find((o) => o.id === objectId);
      if (!obj) {
        store.recordToolEvent('create_joint_keyframe_animation', false, `Object ${objectId} not found`);
        return mcpJsonResult({ ok: false, error: 'Object not found' });
      }
      const formattedKeyframes = keyframes.map((kf, idx) => ({
        id: `mcp_joint_${idx}_${Date.now().toString(36)}`,
        time: kf.time,
        targetPart: kf.targetPart,
        property: kf.property,
        value: kf.value,
        interpolation: kf.interpolation,
      }));
      const animation: ObjectAnimationSpec = {
        enabled: true,
        preset: 'custom',
        duration,
        loop: 'repeat',
        speed: 1,
        keyframes: formattedKeyframes,
      };
      store.mutateActiveScene((s) => ({
        ...s,
        objects: s.objects.map((o) => (o.id === objectId ? { ...o, animation } : o)),
      }), 'mcp');
      store.recordToolEvent('create_joint_keyframe_animation', true, `Created ${formattedKeyframes.length} joint keyframes on "${obj.name}"`);
      return mcpJsonResult({ ok: true, objectId, keyframeCount: formattedKeyframes.length, animation });
    }
  );
}
