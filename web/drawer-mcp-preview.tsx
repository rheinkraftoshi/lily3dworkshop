import { useState } from 'react';
import { Check, Copy, KeyRound, ShieldCheck } from 'lucide-react';
import { McpAuthStatus, McpToolLogEntry } from '../shared-contracts/scene-types';
import { McpToolReference } from './mcp-tool-reference';

interface DrawerMcpProps {
  syncConnected: boolean;
  authStatus: McpAuthStatus;
  toolLog: McpToolLogEntry[];
  onRefreshAuthStatus: () => Promise<void>;
}

export function DrawerMcp({
  syncConnected,
  authStatus,
  toolLog,
  onRefreshAuthStatus,
}: DrawerMcpProps) {
  const [tokenInput, setTokenInput] = useState('');
  const [memoryToken, setMemoryToken] = useState('');
  const [setupError, setSetupError] = useState<string | null>(null);
  const [copiedConfig, setCopiedConfig] = useState(false);

  const mcpUrl = `${window.location.origin}${authStatus.endpointPath}`;
  const clientConfig = JSON.stringify(
    {
      mcpServers: {
        'lily-3d-workshop': {
          url: mcpUrl,
          headers: {
            Authorization: `Bearer ${memoryToken || '<YOUR_MCP_AUTH_TOKEN>'}`,
          },
        },
      },
    },
    null,
    2
  );

  const handleGenerateToken = () => {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const generated = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    setTokenInput(generated);
  };

  const handleClaimToken = async () => {
    setSetupError(null);
    const res = await fetch('/api/mcp/setup-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: tokenInput }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setSetupError(data.error ?? 'Failed to configure MCP token.');
      return;
    }
    setMemoryToken(tokenInput);
    setTokenInput('');
    await onRefreshAuthStatus();
  };

  const handleCopyConfig = async () => {
    await navigator.clipboard.writeText(clientConfig);
    setCopiedConfig(true);
    window.setTimeout(() => setCopiedConfig(false), 1800);
  };

  return (
    <div className="space-y-4">
      <section className="p-3 bg-[#0e1219] border border-[#283040] rounded-lg space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Viewport Sync</span>
          <span className={syncConnected ? 'text-emerald-400 font-medium' : 'text-amber-400'}>
            {syncConnected ? 'Live Connected' : 'Reconnecting'}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Bearer Auth</span>
          <span className="text-slate-200 font-medium">
            {authStatus.mode === 'env'
              ? 'Env Secret Active'
              : authStatus.mode === 'claimed'
                ? 'Token Claimed'
                : 'Setup Required'}
          </span>
        </div>
        <div className="pt-1 text-[11px] text-slate-300 font-mono-tabular break-all">
          {mcpUrl}
        </div>
      </section>

      {authStatus.mode === 'unconfigured' && (
        <section className="p-3 bg-[#11151d] border border-amber-500/40 rounded-lg space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Claim Initial MCP Bearer Token</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Set a Bearer token for external AI agents now, or set <code className="font-mono-tabular">MCP_AUTH_TOKEN</code> in Render secrets.
          </p>
          <input
            type="password"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Minimum 16 characters"
            className="w-full px-2.5 py-1.5 text-xs bg-[#0e1219] border border-[#283040] rounded text-slate-100 font-mono-tabular"
          />
          {setupError && <p className="text-xs text-rose-400">{setupError}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleGenerateToken}
              className="px-2.5 py-1.5 text-xs font-medium bg-[#1c2230] hover:bg-[#252d3e] border border-[#2c3547] text-slate-200 rounded-lg"
            >
              Generate
            </button>
            <button
              type="button"
              onClick={() => void handleClaimToken()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 rounded-lg"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Activate Endpoint</span>
            </button>
          </div>
        </section>
      )}

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-400">External AI Client Config</h3>
          <button
            type="button"
            onClick={() => void handleCopyConfig()}
            className="inline-flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300"
          >
            {copiedConfig ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            <span>{copiedConfig ? 'Copied' : 'Copy JSON'}</span>
          </button>
        </div>
        <pre className="p-2.5 text-[11px] bg-[#0b0e14] border border-[#232a38] rounded-lg text-slate-300 font-mono-tabular overflow-x-auto">
          {clientConfig}
        </pre>
      </section>

      <section className="space-y-2 pt-2 border-t border-[#232a38]">
        <h3 className="text-xs font-semibold text-slate-400">Recent AI Tool Calls</h3>
        {toolLog.length === 0 ? (
          <p className="text-xs text-slate-400">
            Waiting for external AI requests to <code className="font-mono-tabular">/mcp</code>.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-44 overflow-y-auto">
            {toolLog.map((entry) => (
              <div
                key={entry.id}
                className="px-2.5 py-1.5 bg-[#0e1219] border border-[#232a38] rounded text-xs"
              >
                <div className="flex justify-between font-mono-tabular">
                  <span className={entry.ok ? 'text-emerald-400' : 'text-rose-400'}>
                    {entry.tool}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div className="text-slate-300 truncate">{entry.summary}</div>
              </div>
            ))}
          </div>
        )}
      </section>
      <McpToolReference />
    </div>
  );
}
