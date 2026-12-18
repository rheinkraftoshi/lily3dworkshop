import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { mountMcpEndpoint } from './mcp-server/create-mcp-server';
import { McpTokenGuard } from './server-core/mcp-auth';
import { ServerSceneStore } from './server-core/scene-store';
import { attachWebSocketSync, createApiRouter } from './server-core/sync-hub';

async function startServer(): Promise<void> {
  const app = express();
  const httpServer = http.createServer(app);
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  const store = new ServerSceneStore();
  const auth = new McpTokenGuard();

  app.use('/api', createApiRouter(store, auth));
  mountMcpEndpoint(app, store, auth);
  attachWebSocketSync(httpServer, store);

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.get('/{*splat}', async (req, res, next) => {
      try {
        const htmlPath = path.resolve(process.cwd(), 'index.html');
        const template = await fs.readFile(htmlPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Lily 3D Workshop listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
