import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { GltfValidationError, inspectGltfBytes } from '../asset-io/glb-inspect';
import { createObjectSpec } from '../project-store/default-studio-scene';
import { MAX_IMPORT_BYTES, fetchRemoteAsset } from '../server-core/asset-fetch';
import { ServerSceneStore } from '../server-core/scene-store';
import { ImportedAssetRecord, ObjectAnimationSpec, Vector3Tuple } from '../shared-contracts/scene-types';
import { mcpJsonResult, positiveScaleSchema, vec3Schema } from './mcp-schemas';

// The MCP endpoint parses JSON bodies up to 2 MB, which bounds how much base64 can be sent inline.
const MAX_BASE64_CHARS = 1_800_000;

function makeImportedAssetId(): string {
  return `asset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function cleanName(raw: string): string {
  // eslint-disable-next-line no-control-regex
  return raw.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

function nameFromUrl(url: string): string {
  try {
    const last = new URL(url).pathname.split('/').filter(Boolean).pop() ?? '';
    return decodeURIComponent(last).replace(/\.(glb|gltf|vrm)$/i, '');
  } catch {
    return '';
  }
}

function decodeBase64(input: string): Uint8Array {
  const stripped = input.replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(stripped)) {
    throw new GltfValidationError('base64 data is not valid.');
  }
  const buffer = Buffer.from(stripped, 'base64');
  return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : 'Import failed.';
}

export function registerImportTools(server: McpServer, store: ServerSceneStore): void {
  server.registerTool(
    'import_asset',
    {
      description:
        'Import a real 3D model (.glb, .vrm, or a self-contained .gltf) from an https URL or inline base64 into the shared library, and optionally place it in the active scene. ' +
        'Use this for detailed or organic assets that cannot be built from parts. Draco/meshopt/KTX2-compressed files and files that reference external buffers or textures are rejected. ' +
        'The model is normalized to about 2 units tall and sits on the ground when the studio loads it.',
      inputSchema: {
        url: z.string().url().max(2000).optional().describe('https URL of a .glb, .vrm or self-contained .gltf (max 35 MB)'),
        base64: z.string().min(1).max(MAX_BASE64_CHARS).optional().describe('Inline base64 file contents (small files only, about 1.3 MB decoded)'),
        name: z.string().min(1).max(80).optional().describe('Display name; defaults to the file name from the URL'),
        spawnInScene: z.boolean().default(true).describe('Also place an instance into the active scene'),
        position: vec3Schema.optional(),
        rotation: vec3Schema.optional(),
        scale: positiveScaleSchema.optional(),
      },
    },
    async ({ url, base64, name, spawnInScene, position, rotation, scale }) => {
      const fail = (error: string) => {
        store.recordToolEvent('import_asset', false, error);
        return mcpJsonResult({ ok: false, error });
      };

      if ((url ? 1 : 0) + (base64 ? 1 : 0) !== 1) {
        return fail('Provide exactly one of url or base64.');
      }

      try {
        let bytes: Uint8Array;
        if (url) {
          bytes = (await fetchRemoteAsset(url)).bytes;
        } else {
          bytes = decodeBase64(base64 as string);
          if (bytes.byteLength > MAX_IMPORT_BYTES) {
            return fail(`Asset exceeds the ${Math.round(MAX_IMPORT_BYTES / 1024 / 1024)} MB import limit.`);
          }
        }

        const inspection = inspectGltfBytes(bytes);
        const capacityProblem = store.importedBlobs.checkCapacity(bytes.byteLength);
        if (capacityProblem) return fail(capacityProblem);

        const displayName = cleanName(name ?? (url ? nameFromUrl(url) : '')) || 'Imported Model';
        const record: ImportedAssetRecord = {
          id: makeImportedAssetId(),
          name: displayName,
          byteLength: bytes.byteLength,
          format: inspection.format,
          addedAt: new Date().toISOString(),
          clipNames: inspection.clipNames,
        };
        store.registerImportedAsset(
          record,
          bytes,
          inspection.format === 'glb' ? 'model/gltf-binary' : 'model/gltf+json',
          'mcp'
        );

        let spawnedObject = null;
        if (spawnInScene) {
          const scene = store.getActiveScene();
          const animation: ObjectAnimationSpec | undefined = inspection.clipNames.length > 0
            ? {
              enabled: true,
              preset: 'embedded',
              clipName: inspection.clipNames[0],
              duration: inspection.clipDurations[0] || 2,
              loop: 'repeat',
              speed: 1,
              keyframes: [],
            }
            : undefined;
          const obj = createObjectSpec('imported-glb', scene.objects.length + 1, {
            name: record.name,
            importedAssetId: record.id,
            position: (position as Vector3Tuple | undefined) ?? [0, 0, 0],
            rotation: rotation as Vector3Tuple | undefined,
            scale: scale as Vector3Tuple | undefined,
            animation,
          });
          store.mutateActiveScene((s) => ({ ...s, objects: [...s.objects, obj] }), 'mcp');
          spawnedObject = obj;
        }

        const megabytes = (bytes.byteLength / 1024 / 1024).toFixed(1);
        store.recordToolEvent('import_asset', true, `Imported "${record.name}" (${megabytes} MB, ${inspection.clipNames.length} clips)`);
        return mcpJsonResult({
          ok: true,
          asset: record,
          spawnedObject,
          summary: { meshes: inspection.meshCount, nodes: inspection.nodeCount, clips: inspection.clipNames, isVrm: inspection.isVrm },
          note: 'The model is parsed by the browser studio; open the studio to see it. It is held in server memory and is lost on server restart.',
        });
      } catch (error) {
        return fail(describeError(error));
      }
    }
  );

  server.registerTool(
    'list_imported_assets',
    {
      description: 'List the 3D models imported on the server with import_asset.',
      inputSchema: {},
    },
    async () => {
      const assets = store.getImportedAssets();
      store.recordToolEvent('list_imported_assets', true, `Listed ${assets.length} imported assets`);
      return mcpJsonResult({
        assets: assets.map((a) => ({
          id: a.id,
          name: a.name,
          format: a.format,
          byteLength: a.byteLength,
          clipNames: a.clipNames ?? [],
          addedAt: a.addedAt,
        })),
      });
    }
  );
}
