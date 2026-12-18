import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { createCustomAssetObjectSpec } from '../project-store/default-studio-scene';
import { estimateCustomAssetMinY } from '../scene-engine/custom-asset-builder';
import { ServerSceneStore } from '../server-core/scene-store';
import { AssetBlueprintPart, CustomAssetCategory, CustomAssetDefinition, Vector3Tuple } from '../shared-contracts/scene-types';
import {
  blueprintPartSchema, mcpJsonResult, normalizeAnimationInput,
  objectAnimationSchema, positiveScaleSchema, vec3Schema,
} from './mcp-schemas';

function makeAssetId(name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'custom';
  return `asset_${slug}_${Date.now().toString(36).slice(-4)}`;
}

function toNormalizedParts(parts: Array<z.infer<typeof blueprintPartSchema>>): AssetBlueprintPart[] {
  return parts.map((p) => ({
    ...p, position: p.position as Vector3Tuple, rotation: p.rotation as Vector3Tuple, scale: p.scale as Vector3Tuple,
  }));
}

export function registerAssetTools(server: McpServer, store: ServerSceneStore): void {
  server.registerTool(
    'build_custom_asset',
    {
      description: 'Design and save a reusable multi-part PBR 3D asset in the shared library, and optionally spawn an instance in the active scene.',
      inputSchema: {
        assetId: z.string().min(1).max(80).optional().describe('Existing assetId to update, or omit to create a new library asset'),
        name: z.string().min(1).max(80).describe('Display name e.g. Wooden Footbridge or Campfire'),
        category: z.enum(['people', 'animals', 'nature', 'landscape', 'scene-setting', 'custom']).default('custom'),
        description: z.string().min(1).max(240).optional(),
        defaultY: z.number().min(-20).max(20).optional().describe('Vertical pivot offset when placed on ground (y=0)'),
        parts: z.array(blueprintPartSchema).min(1).max(48).describe('1 to 48 sub-mesh primitives forming the 3D asset'),
        defaultAnimation: objectAnimationSchema.optional().describe('Optional default animation preset or keyframes'),
        spawnInScene: z.boolean().default(true).describe('Also place an instance into the active scene'),
        position: vec3Schema.optional(),
        rotation: vec3Schema.optional(),
        scale: positiveScaleSchema.optional(),
      },
    },
    async ({ assetId, name, category, description, defaultY, parts, defaultAnimation, spawnInScene, position, rotation, scale }) => {
      const normalizedParts = toNormalizedParts(parts);
      const asset: CustomAssetDefinition = {
        id: assetId ?? makeAssetId(name),
        name,
        category: category as CustomAssetCategory,
        description: description ?? `AI-built ${normalizedParts.length}-part ${category} asset.`,
        defaultY: defaultY ?? estimateCustomAssetMinY(normalizedParts),
        parts: normalizedParts,
        defaultAnimation: defaultAnimation ? normalizeAnimationInput(defaultAnimation) : undefined,
        createdBy: 'mcp',
        updatedAt: new Date().toISOString(),
      };

      store.upsertCustomAsset(asset, 'mcp');
      let spawnedObject = null;
      if (spawnInScene) {
        const scene = store.getActiveScene();
        const obj = createCustomAssetObjectSpec(asset, scene.objects.length + 1, {
          position: (position as Vector3Tuple | undefined) ?? [0, asset.defaultY, 0],
          rotation: (rotation as Vector3Tuple | undefined) ?? [0, 0, 0],
          scale: (scale as Vector3Tuple | undefined) ?? [1, 1, 1],
        });
        store.mutateActiveScene((s) => ({ ...s, objects: [...s.objects, obj] }), 'mcp');
        spawnedObject = obj;
      }

      store.recordToolEvent('build_custom_asset', true, `Built library asset "${asset.name}" (${asset.parts.length} parts)`);
      return mcpJsonResult({ asset, spawnedObject });
    }
  );

  server.registerTool(
    'update_custom_asset',
    {
      description: 'Modify parts, metadata, or defaultAnimation of an existing saved custom library asset and sync live instances.',
      inputSchema: {
        assetId: z.string().min(1),
        name: z.string().min(1).max(80).optional(),
        category: z.enum(['people', 'animals', 'nature', 'landscape', 'scene-setting', 'custom']).optional(),
        description: z.string().min(1).max(240).optional(),
        defaultY: z.number().min(-20).max(20).optional(),
        parts: z.array(blueprintPartSchema).min(1).max(48).optional(),
        defaultAnimation: objectAnimationSchema.optional(),
      },
    },
    async ({ assetId, name, category, description, defaultY, parts, defaultAnimation }) => {
      const existing = store.getCustomAssets().find((a) => a.id === assetId);
      if (!existing) {
        store.recordToolEvent('update_custom_asset', false, `Custom asset ${assetId} not found`);
        return mcpJsonResult({ ok: false, error: 'Custom asset not found in library' });
      }
      const nextParts = parts ? toNormalizedParts(parts) : existing.parts;
      const updated: CustomAssetDefinition = {
        ...existing,
        name: name ?? existing.name,
        category: (category as CustomAssetCategory | undefined) ?? existing.category,
        description: description ?? existing.description,
        defaultY: defaultY ?? (parts ? estimateCustomAssetMinY(nextParts) : existing.defaultY),
        parts: nextParts,
        defaultAnimation: defaultAnimation ? normalizeAnimationInput(defaultAnimation) : existing.defaultAnimation,
        updatedAt: new Date().toISOString(),
      };
      store.upsertCustomAsset(updated, 'mcp');
      store.recordToolEvent('update_custom_asset', true, `Updated "${updated.name}" (${updated.parts.length} parts)`);
      return mcpJsonResult({ ok: true, asset: updated });
    }
  );

  server.registerTool(
    'list_custom_assets',
    {
      description: 'List all AI-built reusable 3D assets currently saved in the shared asset library.',
      inputSchema: {
        category: z.enum(['all', 'people', 'animals', 'nature', 'landscape', 'scene-setting', 'custom']).optional().default('all'),
      },
    },
    async ({ category }) => {
      const all = store.getCustomAssets();
      const filtered = category === 'all' ? all : all.filter((a) => a.category === category);
      store.recordToolEvent('list_custom_assets', true, `Listed ${filtered.length} custom assets`);
      return mcpJsonResult({
        category,
        assets: filtered.map((a) => ({
          id: a.id,
          name: a.name,
          category: a.category,
          description: a.description,
          partCount: a.parts.length,
          defaultY: a.defaultY,
          hasDefaultAnimation: Boolean(a.defaultAnimation?.enabled),
          updatedAt: a.updatedAt,
        })),
      });
    }
  );

  server.registerTool(
    'get_custom_asset',
    {
      description: 'Retrieve the full stored data blueprint JSON (all PBR parts, transforms, materials) for a custom library asset.',
      inputSchema: { assetId: z.string().min(1) },
    },
    async ({ assetId }) => {
      const asset = store.getCustomAssets().find((a) => a.id === assetId);
      store.recordToolEvent('get_custom_asset', Boolean(asset), asset ? `Read asset "${asset.name}"` : `${assetId} not found`);
      return mcpJsonResult(asset ?? { error: 'Custom asset not found in stored library' });
    }
  );

  server.registerTool(
    'spawn_custom_asset',
    {
      description: 'Place an instance of a saved custom library asset into the active 3D scene.',
      inputSchema: {
        assetId: z.string().min(1),
        name: z.string().min(1).max(80).optional(),
        position: vec3Schema.optional(),
        rotation: vec3Schema.optional(),
        scale: positiveScaleSchema.optional(),
      },
    },
    async ({ assetId, name, position, rotation, scale }) => {
      const asset = store.getCustomAssets().find((a) => a.id === assetId);
      if (!asset) {
        store.recordToolEvent('spawn_custom_asset', false, `Custom asset ${assetId} not found`);
        return mcpJsonResult({ ok: false, error: 'Custom asset not found in library' });
      }
      const scene = store.getActiveScene();
      const obj = createCustomAssetObjectSpec(asset, scene.objects.length + 1, {
        name: name ?? `${asset.name} ${scene.objects.length + 1}`,
        position: (position as Vector3Tuple | undefined) ?? [0, asset.defaultY, 0],
        rotation: (rotation as Vector3Tuple | undefined) ?? [0, 0, 0],
        scale: (scale as Vector3Tuple | undefined) ?? [1, 1, 1],
      });
      store.mutateActiveScene((s) => ({ ...s, objects: [...s.objects, obj] }), 'mcp');
      store.recordToolEvent('spawn_custom_asset', true, `Spawned "${asset.name}"`);
      return mcpJsonResult({ ok: true, object: obj });
    }
  );
  server.registerTool(
    'delete_custom_asset',
    {
      description: 'Remove a custom asset definition from the shared library by assetId.',
      inputSchema: { assetId: z.string().min(1) },
    },
    async ({ assetId }) => {
      const removed = store.removeCustomAsset(assetId, 'mcp');
      store.recordToolEvent('delete_custom_asset', removed, removed ? `Deleted ${assetId}` : `${assetId} not found`);
      return mcpJsonResult({ deleted: removed, assetId });
    }
  );
}
