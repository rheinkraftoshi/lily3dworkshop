import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { createStarterScene } from '../project-store/default-studio-scene';
import { OBJECT_PRESET_CATALOG, STARTER_SCENE_TEMPLATES } from '../project-store/preset-catalog';
import { createNewProject } from '../project-store/project-storage';
import { getCameraPresetCoordinates } from '../scene-engine/camera-presets';
import { ServerSceneStore } from '../server-core/scene-store';
import { CameraPreset, StarterTemplateId } from '../shared-contracts/scene-types';

function jsonResult(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}

export function registerProjectTools(server: McpServer, store: ServerSceneStore, baseUrl: string): void {
  server.registerTool(
    'list_presets',
    {
      description: 'List categorized pre-made 3D assets (people, animals, nature, landscape, scene-setting, primitives) and starter templates.',
      inputSchema: {
        category: z.enum(['all', 'people', 'animals', 'nature', 'landscape', 'scene-setting', 'primitives']).optional().default('all'),
      },
    },
    async ({ category }) => {
      const items = category === 'all' ? OBJECT_PRESET_CATALOG : OBJECT_PRESET_CATALOG.filter((p) => p.category === category);
      store.recordToolEvent('list_presets', true, `Listed ${items.length} presets (${category})`);
      return jsonResult({
        category,
        presets: items.map((p) => ({
          kind: p.kind, label: p.label, category: p.category,
          description: p.description, defaultY: p.defaultY, defaultColor: p.defaultMaterial.color,
        })),
        starterTemplates: STARTER_SCENE_TEMPLATES,
      });
    }
  );

  server.registerTool(
    'load_starter_scene',
    {
      description: 'Create and activate a pre-composed starter scene (wildlife-meadow, outdoor-grove, studio-showcase, blank-ground).',
      inputSchema: {
        template: z.enum(['wildlife-meadow', 'outdoor-grove', 'studio-showcase', 'blank-ground']).default('wildlife-meadow'),
        name: z.string().min(1).max(80).optional(),
      },
    },
    async ({ template, name }) => {
      const snap = store.getSnapshot();
      const proj = store.getActiveProject();
      const nextScene = createStarterScene(template as StarterTemplateId, undefined, name);
      const updatedProjects = snap.projects.map((p) =>
        p.id === proj.id ? { ...p, scenes: [...p.scenes, nextScene], activeSceneId: nextScene.id } : p
      );
      store.setWorkspace(updatedProjects, proj.id, 'mcp');
      store.recordToolEvent('load_starter_scene', true, `Loaded ${nextScene.name}`);
      return jsonResult({ id: nextScene.id, name: nextScene.name, objectCount: nextScene.objects.length });
    }
  );

  server.registerTool(
    'configure_scene_setting',
    {
      description: 'Configure scene-wide environment settings: lighting mood, studio grid, background color, and camera preset.',
      inputSchema: {
        lightingPreset: z.enum(['studio-neutral', 'warm-daylight', 'night-rim']).optional(),
        showGrid: z.boolean().optional(),
        background: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
        cameraPreset: z.enum(['isometric', 'front', 'top', 'side']).optional(),
      },
    },
    async ({ lightingPreset, showGrid, background, cameraPreset }) => {
      const next = store.mutateActiveScene((s) => {
        const camCoords = cameraPreset ? getCameraPresetCoordinates(cameraPreset as CameraPreset) : null;
        return {
          ...s,
          showGrid: showGrid ?? s.showGrid,
          background: background ?? s.background,
          lighting: { ...s.lighting, preset: lightingPreset ?? s.lighting.preset },
          camera: camCoords ? { ...s.camera, ...camCoords } : s.camera,
        };
      }, 'mcp');
      store.recordToolEvent('configure_scene_setting', true, `Updated scene setting (${next.lighting.preset})`);
      return jsonResult({ lighting: next.lighting, showGrid: next.showGrid, background: next.background, camera: next.camera });
    }
  );

  server.registerTool(
    'list_projects',
    { description: 'List all 3D workshop projects and their scenes.' },
    async () => {
      const snap = store.getSnapshot();
      const summary = snap.projects.map((p) => ({
        id: p.id,
        name: p.name,
        owner: p.owner,
        activeSceneId: p.activeSceneId,
        scenes: p.scenes.map((s) => ({ id: s.id, name: s.name, objectCount: s.objects.length })),
      }));
      store.recordToolEvent('list_projects', true, `Listed ${summary.length} projects`);
      return jsonResult({ activeProjectId: snap.activeProjectId, projects: summary });
    }
  );

  server.registerTool(
    'create_project',
    {
      description: 'Create a new 3D workshop project and make it active.',
      inputSchema: {
        name: z.string().min(1).max(80).describe('Project display name'),
        owner: z.string().min(1).max(60).optional().describe('Owner label'),
      },
    },
    async ({ name, owner }) => {
      const created = createNewProject(name, owner ?? 'AI Agent');
      const snap = store.getSnapshot();
      store.setWorkspace([created, ...snap.projects], created.id, 'mcp');
      store.recordToolEvent('create_project', true, `Created project "${created.name}"`);
      return jsonResult({ id: created.id, name: created.name, activeSceneId: created.activeSceneId });
    }
  );

  server.registerTool(
    'create_scene',
    {
      description: 'Create a new 3D scene in the active project and switch to it.',
      inputSchema: { name: z.string().min(1).max(80).describe('Scene name') },
    },
    async ({ name }) => {
      const snap = store.getSnapshot();
      const proj = store.getActiveProject();
      const nextScene = createStarterScene('studio-showcase', undefined, name);
      const updatedProjects = snap.projects.map((p) =>
        p.id === proj.id ? { ...p, scenes: [...p.scenes, nextScene], activeSceneId: nextScene.id } : p
      );
      store.setWorkspace(updatedProjects, proj.id, 'mcp');
      store.recordToolEvent('create_scene', true, `Created scene "${nextScene.name}"`);
      return jsonResult({ id: nextScene.id, name: nextScene.name });
    }
  );

  server.registerTool(
    'get_scene',
    { description: 'Retrieve the full active 3D scene hierarchy, lighting, camera, and objects.' },
    async () => {
      const scene = store.getActiveScene();
      store.recordToolEvent('get_scene', true, `Read scene "${scene.name}"`);
      return jsonResult(scene);
    }
  );

  server.registerTool(
    'export_scene',
    {
      description: 'Export the active scene specification as structured JSON.',
      inputSchema: { format: z.enum(['json', 'glb', 'gltf']).optional().default('json') },
    },
    async ({ format }) => {
      const scene = store.getActiveScene();
      store.recordToolEvent('export_scene', true, `Exported "${scene.name}" (${format})`);
      return jsonResult({ format, scene });
    }
  );

  const buildPreview = (mode: 'interactive' | 'readonly') => {
    const project = store.getActiveProject();
    const scene = store.getActiveScene();
    const id = `prev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const payload = Buffer.from(JSON.stringify(scene), 'utf-8').toString('base64');
    const url = `${baseUrl}/?preview=${mode}&session=${id}#scene=${encodeURIComponent(payload)}`;
    return { id, projectId: project.id, sceneId: scene.id, mode, expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(), url };
  };

  server.registerTool(
    'start_preview',
    {
      description: 'Generate a shareable preview session URL for the active 3D scene.',
      inputSchema: { mode: z.enum(['readonly', 'interactive']).optional().default('readonly') },
    },
    async ({ mode }) => {
      const session = buildPreview(mode);
      store.recordToolEvent('start_preview', true, `Started ${mode} preview`);
      return jsonResult(session);
    }
  );

  server.registerTool(
    'get_preview_url',
    {
      description: 'Return a preview URL for viewing the active 3D scene in a browser.',
      inputSchema: { mode: z.enum(['readonly', 'interactive']).optional().default('readonly') },
    },
    async ({ mode }) => {
      const session = buildPreview(mode);
      store.recordToolEvent('get_preview_url', true, `Generated ${mode} preview URL`);
      return jsonResult({ url: session.url, mode: session.mode, expiresAt: session.expiresAt });
    }
  );
}
