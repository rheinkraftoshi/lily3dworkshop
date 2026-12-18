import { Express, Request, Response } from 'express';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { McpTokenGuard } from '../server-core/mcp-auth';
import { ServerSceneStore } from '../server-core/scene-store';
import { registerAnimationTools } from './mcp-animation-tools';
import { registerAssetTools } from './mcp-asset-tools';
import { registerImportTools } from './mcp-import-tools';
import { registerLandscapeTools } from './mcp-landscape-tools';
import { registerObjectTools } from './mcp-object-tools';
import { registerPartTools } from './mcp-part-tools';
import { registerProjectTools } from './mcp-project-tools';

function buildBaseUrl(req: Request): string {
  const proto = req.headers['x-forwarded-proto']?.toString().split(',')[0] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host']?.toString().split(',')[0] || req.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}

export function mountMcpEndpoint(
  app: Express,
  store: ServerSceneStore,
  auth: McpTokenGuard
): void {
  app.all('/mcp', async (req: Request, res: Response) => {
    const check = auth.verifyAuthorizationHeader(req.headers.authorization);
    if (!check.authorized) {
      if (check.reason === 'unconfigured') {
        res.status(503).json({
          jsonrpc: '2.0',
          error: {
            code: -32001,
            message: 'MCP_AUTH_TOKEN is not configured yet. Claim an initial token in the Tool API panel or set MCP_AUTH_TOKEN.',
          },
          id: null,
        });
        return;
      }
      res.setHeader('WWW-Authenticate', 'Bearer realm="Lily3DWorkshop"');
      res.status(401).json({
        jsonrpc: '2.0',
        error: { code: -32001, message: 'Unauthorized: valid Bearer token required.' },
        id: null,
      });
      return;
    }

    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    const mcpServer = new McpServer({
      name: 'lily-3d-workshop',
      version: '1.0.0',
    });

    const baseUrl = buildBaseUrl(req);
    registerProjectTools(mcpServer, store, baseUrl);
    registerObjectTools(mcpServer, store);
    registerPartTools(mcpServer, store);
    registerAssetTools(mcpServer, store);
    registerImportTools(mcpServer, store);
    registerAnimationTools(mcpServer, store);
    registerLandscapeTools(mcpServer, store);

    res.on('close', () => {
      void mcpServer.close();
    });

    try {
      await mcpServer.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      console.error('MCP request error:', error);
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: '2.0',
          error: { code: -32603, message: 'Internal MCP server error' },
          id: null,
        });
      }
    }
  });
}
