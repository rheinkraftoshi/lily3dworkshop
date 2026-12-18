import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { ServerSceneStore } from '../server-core/scene-store';
import { generateLandscapeScene } from '../scene-engine/landscape-scatterer';
import { mcpJsonResult } from './mcp-schemas';

export function registerLandscapeTools(server: McpServer, store: ServerSceneStore): void {
  server.registerTool(
    'generate_landscape',
    {
      description: 'Procedurally generate an AI 3D landscape environment (Forest, Desert, Water bodies, or Seasonal) with terrain ground, lighting, and automatic synthesis of missing vegetation/props.',
      inputSchema: {
        biome: z.enum(['forest', 'desert', 'water', 'seasonal']).default('forest').describe('Target biome type'),
        season: z.enum(['spring', 'summer', 'autumn', 'winter']).optional().describe('Season variant (spring sakura, summer lush, autumn amber, winter snow)'),
        density: z.enum(['sparse', 'medium', 'dense']).default('medium').describe('Density of environment foliage and rock props'),
        hasWater: z.boolean().optional().describe('Force include water features like lakes, ponds, or desert oasis'),
        clearExisting: z.boolean().default(false).describe('True to wipe existing props before generating, false to add/blend'),
        radius: z.number().min(3).max(25).default(8).describe('Scattering radius in meters around the scene center'),
      },
    },
    async ({ biome, season, density, hasWater, clearExisting, radius }) => {
      const activeScene = store.getActiveScene();
      const customAssets = store.getCustomAssets();

      const result = generateLandscapeScene(activeScene.objects, customAssets, {
        biome,
        season,
        density,
        hasWater,
        clearExisting,
        radius,
      });

      // Save any newly synthesized missing assets into the store
      for (const asset of result.synthesizedAssets) {
        store.upsertCustomAsset(asset, 'mcp');
      }

      // Update scene with generated objects, lighting preset, and background
      store.mutateActiveScene((s) => ({
        ...s,
        objects: result.objects,
        background: result.backgroundColor,
        lighting: {
          ...s.lighting,
          preset: result.lightingPreset,
        },
      }), 'mcp');

      store.recordToolEvent(
        'generate_landscape',
        true,
        `Generated ${biome} landscape (${result.objects.length} props, ${result.synthesizedAssets.length} synthesized assets)`
      );

      return mcpJsonResult({
        ok: true,
        biome,
        season: season ?? 'default',
        objectCount: result.objects.length,
        synthesizedAssetsCount: result.synthesizedAssets.length,
        lightingPreset: result.lightingPreset,
        backgroundColor: result.backgroundColor,
        summary: result.summary,
      });
    }
  );

  server.registerTool(
    'scatter_environment_objects',
    {
      description: 'Scatter random nature and landscape props across the active scene within a specified radius.',
      inputSchema: {
        biome: z.enum(['forest', 'desert', 'water', 'seasonal']).default('forest'),
        density: z.enum(['sparse', 'medium', 'dense']).default('medium'),
        radius: z.number().min(2).max(20).default(7),
      },
    },
    async ({ biome, density, radius }) => {
      const activeScene = store.getActiveScene();
      const customAssets = store.getCustomAssets();

      const result = generateLandscapeScene(activeScene.objects, customAssets, {
        biome,
        density,
        clearExisting: false,
        radius,
      });

      for (const asset of result.synthesizedAssets) {
        store.upsertCustomAsset(asset, 'mcp');
      }

      store.mutateActiveScene((s) => ({
        ...s,
        objects: result.objects,
      }), 'mcp');

      store.recordToolEvent('scatter_environment_objects', true, `Scattered props in ${biome} biome`);

      return mcpJsonResult({
        ok: true,
        biome,
        totalObjectCount: result.objects.length,
        synthesizedAssetsCount: result.synthesizedAssets.length,
      });
    }
  );
}
