import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { convertSceneObjectToBlueprint } from '../scene-engine/preset-blueprint-converter';
import { ServerSceneStore } from '../server-core/scene-store';
import { AssetBlueprintPart, CustomAssetDefinition, SceneObjectSpec, Vector3Tuple } from '../shared-contracts/scene-types';
import {
  PART_SHAPES, blueprintPartSchema, hexColorSchema, mcpJsonResult, partGeometryFields, positiveScaleSchema, vec3Schema,
} from './mcp-schemas';

const partPatchSchema = z.object({
  name: z.string().min(1).max(40).describe('Target part name e.g. eyeL, earL, hairTop, clothes, trunk, canopy, tail'),
  newName: z.string().min(1).max(40).optional(),
  parent: z.string().min(1).max(40).nullable().optional().describe('Parent joint name or null to detach to root'),
  shape: z.enum(PART_SHAPES).optional(),
  position: vec3Schema.optional(),
  rotation: vec3Schema.optional(),
  scale: positiveScaleSchema.optional(),
  taper: z.number().min(0.05).max(2).optional(),
  ...partGeometryFields,
  color: hexColorSchema.optional(),
  roughness: z.number().min(0.05).max(1).optional(),
  metalness: z.number().min(0).max(1).optional(),
  opacity: z.number().min(0.1).max(1).optional(),
  emissive: hexColorSchema.optional(),
  emissiveIntensity: z.number().min(0).max(5).optional(),
});

function resolveObjectBlueprint(obj: SceneObjectSpec, store: ServerSceneStore): CustomAssetDefinition {
  if (obj.kind === 'custom-asset' && obj.customAssetId) {
    const existing = store.getCustomAssets().find((a) => a.id === obj.customAssetId);
    if (existing) return structuredClone(existing);
  }
  return convertSceneObjectToBlueprint(obj);
}

export function registerPartTools(server: McpServer, store: ServerSceneStore): void {
  server.registerTool(
    'list_object_parts',
    {
      description: 'Inspect all customizable parts/joints (head, eyeL, eyeR, earL, earR, hairTop, clothes, tail, trunk, canopy, etc.) of any object in the scene.',
      inputSchema: { objectId: z.string().min(1) },
    },
    async ({ objectId }) => {
      const obj = store.getActiveScene().objects.find((o) => o.id === objectId);
      if (!obj) {
        store.recordToolEvent('list_object_parts', false, `Object ${objectId} not found`);
        return mcpJsonResult({ ok: false, error: 'Object not found in active scene' });
      }
      if (obj.kind === 'imported-glb') {
        store.recordToolEvent('list_object_parts', true, `Listed imported GLB ${obj.name}`);
        return mcpJsonResult({ ok: true, objectId, kind: obj.kind, note: 'External GLB mesh hierarchy lives inside browser import bundle', parts: [] });
      }
      const bp = resolveObjectBlueprint(obj, store);
      store.recordToolEvent('list_object_parts', true, `Listed ${bp.parts.length} parts on "${obj.name}"`);
      return mcpJsonResult({
        ok: true, objectId, name: obj.name, kind: obj.kind,
        customAssetId: obj.customAssetId ?? null,
        parts: bp.parts.map((p, idx) => ({ index: idx, name: p.name ?? `${p.shape}_${idx + 1}`, parent: p.parent ?? null, shape: p.shape, position: p.position, rotation: p.rotation, scale: p.scale, color: p.color, opacity: p.opacity ?? 1, emissive: p.emissive ?? null })),
      });
    }
  );

  server.registerTool(
    'customize_object_parts',
    {
      description: 'Customize individual parts (eyes, ears, hair, clothes, head, limbs, tail, cat features, tree canopy) on ANY object, auto-converting presets to editable blueprints.',
      inputSchema: {
        objectId: z.string().min(1),
        partPatches: z.array(partPatchSchema).max(48).optional().default([]),
        addParts: z.array(blueprintPartSchema).max(16).optional().default([]),
        removePartNames: z.array(z.string().min(1)).max(16).optional().default([]),
      },
    },
    async ({ objectId, partPatches, addParts, removePartNames }) => {
      const obj = store.getActiveScene().objects.find((o) => o.id === objectId);
      if (!obj || obj.kind === 'imported-glb') {
        store.recordToolEvent('customize_object_parts', false, `Cannot customize parts on ${objectId}`);
        return mcpJsonResult({ ok: false, error: 'Object not found or is an imported GLB' });
      }
      const bp = resolveObjectBlueprint(obj, store);
      const removeSet = new Set(removePartNames);
      let nextParts: AssetBlueprintPart[] = bp.parts.map((part) => {
        const patch = partPatches.find((p) => p.name === part.name);
        if (!patch) return part;
        return {
          ...part,
          name: patch.newName ?? part.name,
          parent: patch.parent === null ? undefined : (patch.parent ?? part.parent),
          shape: patch.shape ?? part.shape,
          position: (patch.position as Vector3Tuple | undefined) ?? part.position,
          rotation: (patch.rotation as Vector3Tuple | undefined) ?? part.rotation,
          scale: (patch.scale as Vector3Tuple | undefined) ?? part.scale,
          taper: patch.taper ?? part.taper,
          profile: patch.profile ?? part.profile,
          outline: patch.outline ?? part.outline,
          depth: patch.depth ?? part.depth,
          bevel: patch.bevel ?? part.bevel,
          path: (patch.path as Vector3Tuple[] | undefined) ?? part.path,
          radius: patch.radius ?? part.radius,
          mesh: patch.mesh ?? part.mesh,
          deform: patch.deform ?? part.deform,
          color: patch.color ?? part.color,
          roughness: patch.roughness ?? part.roughness,
          metalness: patch.metalness ?? part.metalness,
          opacity: patch.opacity ?? part.opacity,
          emissive: patch.emissive ?? part.emissive,
          emissiveIntensity: patch.emissiveIntensity ?? part.emissiveIntensity,
        };
      });
      if (removeSet.size > 0) {
        const filtered = nextParts.filter((p) => !p.name || !removeSet.has(p.name));
        if (filtered.length > 0) nextParts = filtered;
      }
      for (const added of addParts) {
        if (nextParts.length >= 48) break;
        nextParts.push({ ...added, position: added.position as Vector3Tuple, rotation: added.rotation as Vector3Tuple, scale: added.scale as Vector3Tuple });
      }
      const updatedAsset: CustomAssetDefinition = { ...bp, parts: nextParts, updatedAt: new Date().toISOString() };
      store.upsertCustomAsset(updatedAsset, 'mcp');
      if (obj.kind !== 'custom-asset' || obj.customAssetId !== updatedAsset.id) {
        store.mutateActiveScene((s) => ({
          ...s,
          objects: s.objects.map((o) => (o.id === objectId ? { ...o, kind: 'custom-asset', customAssetId: updatedAsset.id } : o)),
        }), 'mcp');
      }
      store.recordToolEvent('customize_object_parts', true, `Customized ${nextParts.length} parts on "${obj.name}"`);
      return mcpJsonResult({ ok: true, objectId, customAssetId: updatedAsset.id, partCount: nextParts.length, parts: nextParts });
    }
  );

  server.registerTool(
    'duplicate_object',
    {
      description: 'Duplicate any existing object in the active scene (including its materials, custom parts, and animation).',
      inputSchema: {
        objectId: z.string().min(1),
        name: z.string().min(1).max(80).optional(),
        position: vec3Schema.optional(),
      },
    },
    async ({ objectId, name, position }) => {
      const orig = store.getActiveScene().objects.find((o) => o.id === objectId);
      if (!orig) {
        store.recordToolEvent('duplicate_object', false, `Object ${objectId} not found`);
        return mcpJsonResult({ ok: false, error: 'Object not found' });
      }
      const copy: SceneObjectSpec = {
        ...structuredClone(orig),
        id: `obj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name: name ?? `${orig.name} Copy`,
        position: (position as Vector3Tuple | undefined) ?? [orig.position[0] + 1, orig.position[1], orig.position[2]],
      };
      store.mutateActiveScene((s) => ({ ...s, objects: [...s.objects, copy] }), 'mcp');
      store.recordToolEvent('duplicate_object', true, `Duplicated "${orig.name}" -> "${copy.name}"`);
      return mcpJsonResult({ ok: true, object: copy });
    }
  );

  server.registerTool(
    'clear_scene',
    {
      description: 'Remove all objects from the active 3D scene (requires confirm: true).',
      inputSchema: { confirm: z.boolean().describe('Must be true to clear all objects from the active scene') },
    },
    async ({ confirm }) => {
      if (!confirm) return mcpJsonResult({ cleared: false, error: 'Pass confirm: true to clear the active scene.' });
      const prevCount = store.getActiveScene().objects.length;
      store.mutateActiveScene((s) => ({ ...s, objects: [], animationPlaying: false, animationTime: 0 }), 'mcp');
      store.recordToolEvent('clear_scene', true, `Cleared ${prevCount} objects from scene`);
      return mcpJsonResult({ cleared: true, removedCount: prevCount });
    }
  );
}
