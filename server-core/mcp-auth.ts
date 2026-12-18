import crypto from 'node:crypto';
import { McpAuthStatus } from '../shared-contracts/scene-types';

interface ClaimedHash {
  salt: string;
  hash: Buffer;
}

export class McpTokenGuard {
  private claimed: ClaimedHash | null = null;

  getStatus(): McpAuthStatus {
    const envToken = process.env.MCP_AUTH_TOKEN?.trim();
    if (envToken) {
      return { mode: 'env', endpointPath: '/mcp' };
    }
    if (this.claimed) {
      return { mode: 'claimed', endpointPath: '/mcp' };
    }
    return { mode: 'unconfigured', endpointPath: '/mcp' };
  }

  claimInitialToken(token: string): { ok: boolean; error?: string } {
    if (process.env.MCP_AUTH_TOKEN?.trim()) {
      return { ok: false, error: 'MCP_AUTH_TOKEN is already configured via environment secrets.' };
    }
    if (this.claimed) {
      return { ok: false, error: 'Initial MCP token has already been claimed.' };
    }
    const trimmed = token.trim();
    if (trimmed.length < 16) {
      return { ok: false, error: 'Token must be at least 16 characters long.' };
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(trimmed, salt, 64);
    this.claimed = { salt, hash };
    return { ok: true };
  }

  verifyAuthorizationHeader(authHeader: string | undefined): {
    authorized: boolean;
    reason?: 'unconfigured' | 'missing' | 'invalid';
  } {
    const status = this.getStatus();
    if (status.mode === 'unconfigured') {
      return { authorized: false, reason: 'unconfigured' };
    }
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return { authorized: false, reason: 'missing' };
    }
    const presented = authHeader.slice('Bearer '.length).trim();
    if (!presented) {
      return { authorized: false, reason: 'missing' };
    }

    const envToken = process.env.MCP_AUTH_TOKEN?.trim();
    if (envToken) {
      const a = crypto.createHash('sha256').update(presented).digest();
      const b = crypto.createHash('sha256').update(envToken).digest();
      return crypto.timingSafeEqual(a, b)
        ? { authorized: true }
        : { authorized: false, reason: 'invalid' };
    }

    if (this.claimed) {
      const candidate = crypto.scryptSync(presented, this.claimed.salt, 64);
      return crypto.timingSafeEqual(candidate, this.claimed.hash)
        ? { authorized: true }
        : { authorized: false, reason: 'invalid' };
    }

    return { authorized: false, reason: 'unconfigured' };
  }
}
