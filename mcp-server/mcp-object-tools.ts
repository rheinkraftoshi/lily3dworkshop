import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { MATERIAL_PRESETS, createObjectSpec } from '../project-store/default-studio-scene';
import { ServerSceneStore } from '../server-core/scene-store';
import { MaterialPreset, PrimitiveKind, Vector3Tuple } from '../shared-contracts/scene-types';

const vec3Schema = z.tuple([z.number(), z.number(), z.number()]);

const primitiveEnum = z.enum([
  'box', 'sphere', 'cylinder', 'cone', 'torus', 'plane', 'studio-lamp', 'gyro-sculpture',
  'oak-tree', 'pine-tree', 'sakura-tree', 'grass-patch', 'shrub-bush', 'boulder', 'rock-cluster',
  'stone-arch', 'timber-bench', 'lantern-post', 'wooden-crate',
  'anime-hero', 'anime-chibi', 'lily', 'explorer-figure', 'villager-figure',
  'house-cat', 'woodland-deer', 'red-fox', 'songbird',
  'grassy-hill', 'brook-pond', 'campfire-hearth', 'wooden-fence',
]);
const presetEnum = z.enum(['custom', 'brushed-gold', 'anodized-slate', 'matte-ceramic', 'frosted-glass', 'cobalt-enamel']);

function jsonResult(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}

export function registerObjectTools(server: McpServer, store: ServerSceneStore): void {
  server.registerTool(
    'add_object',
    {
      description: 'Spawn a pre-made 3D asset (people, animals, nature, landscape, scene settings, or primitives) into the active scene.',
      inputSchema: {
        kind: primitiveEnum.describe('Preset kind (call list_presets to inspect people, animals, nature, landscape, scene-setting options)'),
        name: z.string().min(1).max(80).optional().describe('Optional object name'),
        position: vec3Schema.optional().describe('[x, y, z] position in meters'),
        scale: vec3Schema.optional().describe('[x, y, z] scale multipliers'),
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().describe('Hex color e.g. #38bdf8'),
      },
    },
    async ({ kind, name, position, scale, color }) => {
      const scene = store.getActiveScene();
      const obj = createObjectSpec(kind as PrimitiveKind, scene.objects.length + 1, {
        name,
        position: position as Vector3Tuple | undefined,
        scale: scale as Vector3Tuple | undefined,
      });
      if (color) {
        obj.material = { ...obj.material, preset: 'custom', color };
      }
      store.mutateActiveScene((s) => ({ ...s, objects: [...s.objects, obj] }), 'mcp');
      store.recordToolEvent('add_object', true, `Added ${obj.name} (${obj.kind})`);
      return jsonResult(obj);
    }
  );

  server.registerTool(
    'remove_object',
    {
      description: 'Remove an object from the active scene by its objectId.',
      inputSchema: { objectId: z.string().min(1) },
    },
    async ({ objectId }) => {
      const exists = store.getActiveScene().objects.some((o) => o.id === objectId);
      if (!exists) {
        store.recordToolEvent('remove_object', false, `Object ${objectId} not found`);
        return jsonResult({ removed: false, error: 'Object not found' });
      }
      store.mutateActiveScene(
        (s) => ({ ...s, objects: s.objects.filter((o) => o.id !== objectId) }),
        'mcp'
      );
      store.recordToolEvent('remove_object', true, `Removed ${objectId}`);
      return jsonResult({ removed: true, objectId });
    }
  );

  server.registerTool(
    'update_object',
    {
      description: 'Update position, rotation, scale, visibility, or name of an existing object.',
      inputSchema: {
        objectId: z.string().min(1),
        name: z.string().min(1).max(80).optional(),
        visible: z.boolean().optional(),
        position: vec3Schema.optional(),
        rotation: vec3Schema.optional(),
        scale: vec3Schema.optional(),
      },
    },
    async ({ objectId, name, visible, position, rotation, scale }) => {
      let updated: unknown = null;
      store.mutateActiveScene((s) => ({
        ...s,
        objects: s.objects.map((o) => {
          if (o.id !== objectId) return o;
          const next = {
            ...o,
            name: name ?? o.name,
            visible: visible ?? o.visible,
            position: (position as Vector3Tuple | undefined) ?? o.position,
            rotation: (rotation as Vector3Tuple | undefined) ?? o.rotation,
            scale: (scale as Vector3Tuple | undefined) ?? o.scale,
          };
          updated = next;
          return next;
        }),
      }), 'mcp');
      store.recordToolEvent('update_object', Boolean(updated), `Updated ${objectId}`);
      return jsonResult(updated ?? { error: 'Object not found' });
    }
  );

  server.registerTool(
    'update_material',
    {
      description: 'Update PBR material color, roughness, metalness, opacity, or preset on an object.',
      inputSchema: {
        objectId: z.string().min(1),
        preset: presetEnum.optional(),
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
        roughness: z.number().min(0.05).max(1).optional(),
        metalness: z.number().min(0).max(1).optional(),
        opacity: z.number().min(0.15).max(1).optional(),
      },
    },
    async ({ objectId, preset, color, roughness, metalness, opacity }) => {
      let found = false;
      store.mutateActiveScene((s) => ({
        ...s,
        objects: s.objects.map((o) => {
          if (o.id !== objectId) return o;
          found = true;
          const base = preset ? { ...MATERIAL_PRESETS[preset as MaterialPreset], preset } : o.material;
          return {
            ...o,
            material: {
              ...base,
              preset: preset ?? (color || roughness !== undefined || metalness !== undefined ? 'custom' : o.material.preset),
              color: color ?? base.color,
              roughness: roughness ?? base.roughness,
              metalness: metalness ?? base.metalness,
              opacity: opacity ?? base.opacity,
            },
          };
        }),
      }), 'mcp');
      store.recordToolEvent('update_material', found, `Updated material on ${objectId}`);
      return jsonResult({ ok: found, objectId });
    }
  );

  server.registerTool(
    'configure_lighting',
    {
      description: 'Configure scene lighting preset, key/fill light intensity, and exposure.',
      inputSchema: {
        preset: z.enum(['studio-neutral', 'warm-daylight', 'night-rim']).optional(),
        keyIntensity: z.number().min(0).max(5).optional(),
        fillIntensity: z.number().min(0).max(5).optional(),
        exposure: z.number().min(0.3).max(2.5).optional(),
      },
    },
    async ({ preset, keyIntensity, fillIntensity, exposure }) => {
      const next = store.mutateActiveScene((s) => ({
        ...s,
        lighting: {
          preset: preset ?? s.lighting.preset,
          keyIntensity: keyIntensity ?? s.lighting.keyIntensity,
          fillIntensity: fillIntensity ?? s.lighting.fillIntensity,
          exposure: exposure ?? s.lighting.exposure,
        },
      }), 'mcp');
      store.recordToolEvent('configure_lighting', true, `Set lighting ${next.lighting.preset}`);
      return jsonResult(next.lighting);
    }
  );

  server.registerTool(
    'configure_camera',
    {
      description: 'Set scene camera position, look-at target, and field of view.',
      inputSchema: {
        position: vec3Schema.optional(),
        target: vec3Schema.optional(),
        fov: z.number().min(20).max(90).optional(),
      },
    },
    async ({ position, target, fov }) => {
      const next = store.mutateActiveScene((s) => ({
        ...s,
        camera: {
          position: (position as Vector3Tuple | undefined) ?? s.camera.position,
          target: (target as Vector3Tuple | undefined) ?? s.camera.target,
          fov: fov ?? s.camera.fov,
        },
      }), 'mcp');
      store.recordToolEvent('configure_camera', true, 'Updated camera framing');
      return jsonResult(next.camera);
    }
  );
}
