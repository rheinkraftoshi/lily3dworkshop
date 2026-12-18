import { createDefaultProjects } from '../project-store/default-studio-scene';
import {
  CustomAssetDefinition,
  ImportedAssetRecord,
  McpToolLogEntry,
  ProjectSpec,
  SceneSpec,
} from '../shared-contracts/scene-types';
import { ImportedAssetBlobStore } from './imported-asset-store';

export interface WorkspaceSnapshot {
  projects: ProjectSpec[];
  activeProjectId: string;
  customAssets: CustomAssetDefinition[];
  importedAssets: ImportedAssetRecord[];
  version: number;
  toolLog: McpToolLogEntry[];
}

type StoreListener = (snapshot: WorkspaceSnapshot, source: 'mcp' | 'client') => void;

export class ServerSceneStore {
  private projects: ProjectSpec[];
  private activeProjectId: string;
  private customAssets: CustomAssetDefinition[] = [];
  private importedAssets: ImportedAssetRecord[] = [];
  private version = 1;
  private hasMutated = false;
  private toolLog: McpToolLogEntry[] = [];
  private listeners = new Set<StoreListener>();

  /** Model files imported on the server; served to the browser by GET /api/assets/:id. */
  readonly importedBlobs = new ImportedAssetBlobStore();

  constructor() {
    const defaults = createDefaultProjects();
    this.projects = defaults;
    this.activeProjectId = defaults[0].id;
  }

  getSnapshot(): WorkspaceSnapshot {
    return {
      projects: this.projects,
      activeProjectId: this.activeProjectId,
      customAssets: this.customAssets,
      importedAssets: this.importedAssets,
      version: this.version,
      toolLog: this.toolLog,
    };
  }

  getCustomAssets(): CustomAssetDefinition[] {
    return this.customAssets;
  }

  getImportedAssets(): ImportedAssetRecord[] {
    return this.importedAssets;
  }

  getActiveProject(): ProjectSpec {
    return this.projects.find((p) => p.id === this.activeProjectId) ?? this.projects[0];
  }

  getActiveScene(): SceneSpec {
    const proj = this.getActiveProject();
    return proj.scenes.find((s) => s.id === proj.activeSceneId) ?? proj.scenes[0];
  }

  subscribe(listener: StoreListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(source: 'mcp' | 'client'): void {
    const snap = this.getSnapshot();
    for (const fn of this.listeners) fn(snap, source);
  }

  setWorkspace(
    projects: ProjectSpec[],
    activeProjectId: string,
    source: 'mcp' | 'client',
    customAssets?: CustomAssetDefinition[]
  ): WorkspaceSnapshot {
    if (projects.length === 0) return this.getSnapshot();
    this.projects = projects;
    this.activeProjectId = projects.some((p) => p.id === activeProjectId) ? activeProjectId : projects[0].id;
    if (Array.isArray(customAssets)) this.customAssets = customAssets;
    this.version += 1;
    this.hasMutated = true;
    this.emit(source);
    return this.getSnapshot();
  }

  hydrateFromClientIfPristine(
    projects: ProjectSpec[],
    activeProjectId: string,
    customAssets?: CustomAssetDefinition[]
  ): boolean {
    if (this.hasMutated || projects.length === 0) return false;
    this.setWorkspace(projects, activeProjectId, 'client', customAssets ?? []);
    return true;
  }

  upsertCustomAsset(asset: CustomAssetDefinition, source: 'mcp' | 'client'): CustomAssetDefinition {
    const exists = this.customAssets.some((item) => item.id === asset.id);
    this.customAssets = exists
      ? this.customAssets.map((item) => (item.id === asset.id ? asset : item))
      : [asset, ...this.customAssets];
    this.version += 1;
    this.hasMutated = true;
    this.emit(source);
    return asset;
  }

  removeCustomAsset(assetId: string, source: 'mcp' | 'client'): boolean {
    const exists = this.customAssets.some((item) => item.id === assetId);
    if (!exists) return false;
    this.customAssets = this.customAssets.filter((item) => item.id !== assetId);
    this.version += 1;
    this.hasMutated = true;
    this.emit(source);
    return true;
  }

  /**
   * Stores an imported model file and announces its record. The bytes are saved before the
   * update is broadcast, so a client that reacts to the snapshot can already download them.
   */
  registerImportedAsset(
    record: ImportedAssetRecord,
    bytes: Uint8Array,
    contentType: string,
    source: 'mcp' | 'client'
  ): ImportedAssetRecord {
    this.importedBlobs.set(record.id, bytes, contentType);
    this.importedAssets = [record, ...this.importedAssets.filter((item) => item.id !== record.id)];
    this.version += 1;
    this.hasMutated = true;
    this.emit(source);
    return record;
  }

  mutateActiveScene(
    updater: (scene: SceneSpec, project: ProjectSpec) => SceneSpec,
    source: 'mcp' | 'client'
  ): SceneSpec {
    const proj = this.getActiveProject();
    const scene = this.getActiveScene();
    const nextScene = updater(scene, proj);
    this.projects = this.projects.map((p) =>
      p.id === proj.id
        ? { ...p, updatedAt: new Date().toISOString(), scenes: p.scenes.map((s) => (s.id === scene.id ? nextScene : s)) }
        : p
    );
    this.version += 1;
    this.hasMutated = true;
    this.emit(source);
    return nextScene;
  }

  recordToolEvent(tool: string, ok: boolean, summary: string): void {
    const entry: McpToolLogEntry = {
      id: `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      tool,
      ok,
      summary,
      timestamp: new Date().toISOString(),
    };
    this.toolLog = [entry, ...this.toolLog].slice(0, 25);
    this.emit('mcp');
  }
}
