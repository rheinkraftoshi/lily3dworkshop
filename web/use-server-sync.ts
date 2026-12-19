import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CustomAssetDefinition,
  ImportedAssetRecord,
  McpAuthStatus,
  McpToolLogEntry,
  ProjectSpec,
} from '../shared-contracts/scene-types';

interface WorkspaceSnapshot {
  projects: ProjectSpec[];
  activeProjectId: string;
  customAssets?: CustomAssetDefinition[];
  importedAssets?: ImportedAssetRecord[];
  version: number;
  toolLog: McpToolLogEntry[];
}

interface UseServerSyncOptions {
  projects: ProjectSpec[];
  activeProjectId: string;
  customAssets: CustomAssetDefinition[];
  readOnlyMode: boolean;
  onApplyRemoteWorkspace: (
    projects: ProjectSpec[],
    activeProjectId: string,
    customAssets: CustomAssetDefinition[]
  ) => void;
  /** Called with the server-imported models that scenes in the snapshot actually use. */
  onApplyRemoteImportedAssets: (records: ImportedAssetRecord[]) => void;
  onRemoteNotice: (message: string) => void;
}

function referencedImportedAssets(snapshot: WorkspaceSnapshot): ImportedAssetRecord[] {
  const records = snapshot.importedAssets ?? [];
  if (records.length === 0) return records;
  const used = new Set<string>();
  for (const project of snapshot.projects) {
    for (const scene of project.scenes) {
      for (const obj of scene.objects) {
        if (obj.importedAssetId) used.add(obj.importedAssetId);
      }
    }
  }
  return records.filter((record) => used.has(record.id));
}

export function useServerSync({
  projects,
  activeProjectId,
  customAssets,
  readOnlyMode,
  onApplyRemoteWorkspace,
  onApplyRemoteImportedAssets,
  onRemoteNotice,
}: UseServerSyncOptions) {
  const [syncConnected, setSyncConnected] = useState(false);
  const [toolLog, setToolLog] = useState<McpToolLogEntry[]>([]);
  const [authStatus, setAuthStatus] = useState<McpAuthStatus>({
    mode: 'unconfigured',
    endpointPath: '/mcp',
  });

  const wsRef = useRef<WebSocket | null>(null);
  const serverVersionRef = useRef<number>(0);
  const applyingRemoteRef = useRef(false);
  const latestStateRef = useRef({ projects, activeProjectId, customAssets, readOnlyMode });
  latestStateRef.current = { projects, activeProjectId, customAssets, readOnlyMode };

  const refreshAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/mcp/status');
      if (res.ok) setAuthStatus((await res.json()) as McpAuthStatus);
    } catch {
      // Ignore offline status checks
    }
  }, []);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  useEffect(() => {
    let closed = false;
    let reconnectTimer = 0;

    const connect = () => {
      if (closed) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${proto}//${window.location.host}/ws/sync`);
      wsRef.current = socket;

      socket.onopen = () => {
        setSyncConnected(true);
        const current = latestStateRef.current;
        if (!current.readOnlyMode) {
          socket.send(
            JSON.stringify({
              type: 'client:hydrate',
              projects: current.projects,
              activeProjectId: current.activeProjectId,
              customAssets: current.customAssets,
            })
          );
        }
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            type?: string;
            source?: 'mcp' | 'client';
            snapshot?: WorkspaceSnapshot;
          };
          if (!msg.snapshot) return;
          setToolLog(msg.snapshot.toolLog ?? []);
          if (msg.snapshot.version <= serverVersionRef.current) return;
          serverVersionRef.current = msg.snapshot.version;

          if (!latestStateRef.current.readOnlyMode) {
            applyingRemoteRef.current = true;
            onApplyRemoteWorkspace(
              msg.snapshot.projects,
              msg.snapshot.activeProjectId,
              msg.snapshot.customAssets ?? []
            );
            onApplyRemoteImportedAssets(referencedImportedAssets(msg.snapshot));
            window.setTimeout(() => {
              applyingRemoteRef.current = false;
            }, 0);
            if (msg.type === 'state:update' && msg.source === 'mcp') {
              const latest = msg.snapshot.toolLog?.[0];
              if (latest) onRemoteNotice(`MCP: ${latest.summary}`);
            }
          }
        } catch {
          // Ignore malformed WS packets
        }
      };

      socket.onclose = () => {
        setSyncConnected(false);
        wsRef.current = null;
        if (!closed) reconnectTimer = window.setTimeout(connect, 2000);
      };
    };

    connect();
    return () => {
      closed = true;
      window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [onApplyRemoteWorkspace, onApplyRemoteImportedAssets, onRemoteNotice]);

  useEffect(() => {
    if (readOnlyMode || applyingRemoteRef.current) return;
    const socket = wsRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: 'client:sync', projects, activeProjectId, customAssets }));
  }, [projects, activeProjectId, customAssets, readOnlyMode]);

  return { syncConnected, toolLog, authStatus, refreshAuthStatus };
}
