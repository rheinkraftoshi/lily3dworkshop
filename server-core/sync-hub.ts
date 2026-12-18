import type { Server as HttpServer } from 'node:http';
import express, { Router } from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { z } from 'zod';
import { CustomAssetDefinition, ProjectSpec } from '../shared-contracts/scene-types';
import { McpTokenGuard } from './mcp-auth';
import { ServerSceneStore } from './scene-store';

const workspaceSyncSchema = z.object({
  projects: z.array(z.unknown()).min(1).max(50),
  activeProjectId: z.string().min(1).max(120),
  customAssets: z.array(z.unknown()).max(100).optional(),
});

const claimTokenSchema = z.object({
  token: z.string().min(16).max(256),
});

const ASSET_ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;

export function attachWebSocketSync(
  httpServer: HttpServer,
  store: ServerSceneStore
): WebSocketServer {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws/sync' });

  const broadcast = (payload: unknown, except?: WebSocket) => {
    const message = JSON.stringify(payload);
    for (const client of wss.clients) {
      if (client !== except && client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    }
  };

  store.subscribe((snapshot, source) => {
    broadcast({ type: 'state:update', source, snapshot });
  });

  wss.on('connection', (socket) => {
    socket.send(JSON.stringify({ type: 'state:init', snapshot: store.getSnapshot() }));

    socket.on('message', (raw) => {
      try {
        const parsed = JSON.parse(raw.toString()) as {
          type?: string;
          projects?: unknown;
          activeProjectId?: unknown;
        };
        const check = workspaceSyncSchema.safeParse(parsed);
        if (!check.success) return;

        const projects = check.data.projects as ProjectSpec[];
        const customAssets = check.data.customAssets as CustomAssetDefinition[] | undefined;
        if (parsed.type === 'client:hydrate') {
          store.hydrateFromClientIfPristine(projects, check.data.activeProjectId, customAssets);
        } else if (parsed.type === 'client:sync') {
          store.setWorkspace(projects, check.data.activeProjectId, 'client', customAssets);
        }
      } catch {
        // Ignore malformed socket payloads
      }
    });
  });

  return wss;
}

export function createApiRouter(store: ServerSceneStore, auth: McpTokenGuard): Router {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok', version: store.getSnapshot().version });
  });

  router.get('/mcp/status', (_req, res) => {
    res.json(auth.getStatus());
  });

  router.post('/mcp/setup-token', (req, res) => {
    const parsed = claimTokenSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Token must be between 16 and 256 characters.' });
      return;
    }
    const result = auth.claimInitialToken(parsed.data.token);
    if (!result.ok) {
      res.status(409).json({ error: result.error });
      return;
    }
    res.json({ ok: true, status: auth.getStatus() });
  });

  router.get('/state', (_req, res) => {
    res.json(store.getSnapshot());
  });

  router.post('/state', (req, res) => {
    const parsed = workspaceSyncSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid workspace payload.' });
      return;
    }
    const snapshot = store.setWorkspace(
      parsed.data.projects as ProjectSpec[],
      parsed.data.activeProjectId,
      'client',
      parsed.data.customAssets as CustomAssetDefinition[] | undefined
    );
    res.json(snapshot);
  });

  // Model files imported on the server (MCP import_asset); the browser downloads them from here.
  router.get('/assets/:id', (req, res) => {
    const id = String(req.params.id ?? '');
    if (!ASSET_ID_PATTERN.test(id)) {
      res.status(400).json({ error: 'Invalid asset id.' });
      return;
    }
    const blob = store.importedBlobs.get(id);
    if (!blob) {
      res.status(404).json({ error: 'Imported asset not found.' });
      return;
    }
    res.set({
      'Content-Type': blob.contentType,
      'Content-Length': String(blob.bytes.byteLength),
      'Cache-Control': 'private, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(Buffer.from(blob.bytes.buffer, blob.bytes.byteOffset, blob.bytes.byteLength));
  });

  return router;
}
