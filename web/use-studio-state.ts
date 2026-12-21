import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CustomAssetDefinition, ImportedAssetRecord, ObjectAnimationSpec,
  PreviewSession, PrimitiveKind, ProjectSpec, SceneObjectSpec, SceneSpec, TransformMode,
} from '../shared-contracts/scene-types';
import { createCustomAssetObjectSpec, createObjectSpec } from '../project-store/default-studio-scene';
import {
  loadCustomAssetsFromStorage, loadProjectsFromStorage, readPreviewFromUrl,
  saveCustomAssetsToStorage, saveProjectsToStorage,
} from '../project-store/project-storage';
import { RigidBodyEngine } from '../physics-sim/rigid-body-engine';
import { ImportedModelBundle } from '../scene-engine/animation-presets';
import { convertSceneObjectToBlueprint } from '../scene-engine/preset-blueprint-converter';
import { importGltfBuffer, importGltfFile } from '../asset-io/gltf-exchange';
import { LeftDrawerTab } from './left-side-drawer';
import { RightDrawerTab } from './right-side-drawer';
import { useServerSync } from './use-server-sync';
import { useStudioShortcuts } from './use-studio-shortcuts';

export function useStudioState() {
  const initialPreview = useMemo(() => readPreviewFromUrl(), []);
  const initialStore = useMemo(() => loadProjectsFromStorage(), []);
  const initialCustomAssets = useMemo(() => loadCustomAssetsFromStorage(), []);

  const [projects, setProjects] = useState<ProjectSpec[]>(initialStore.projects);
  const [activeProjectId, setActiveProjectId] = useState<string>(initialStore.activeProjectId);
  const [customAssets, setCustomAssets] = useState<CustomAssetDefinition[]>(initialCustomAssets);
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [previewOverride, setPreviewOverride] = useState<{ mode: 'interactive' | 'readonly'; scene: SceneSpec } | null>(
    initialPreview.mode && initialPreview.scene ? { mode: initialPreview.mode, scene: initialPreview.scene } : null
  );
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [transformMode, setTransformMode] = useState<TransformMode>('translate');
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [leftTab, setLeftTab] = useState<LeftDrawerTab>('catalog');
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false);
  const [rightTab, setRightTab] = useState<RightDrawerTab>('controls');
  const [physicsRunning, setPhysicsRunning] = useState(false);
  const [importedAssets, setImportedAssets] = useState<ImportedAssetRecord[]>([]);
  // Bumped whenever a model arrives from the server so the viewport rebuilds objects waiting on it.
  const [importedRevision, setImportedRevision] = useState(0);
  const [previewSession, setPreviewSession] = useState<PreviewSession | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const importedModelsRef = useRef<Map<string, ImportedModelBundle>>(new Map());
  // Original files of imported VRM models, kept so they can be exported with their edits.
  const importedSourcesRef = useRef<Map<string, ArrayBuffer>>(new Map());
  const loadingImportsRef = useRef<Set<string>>(new Set());
  const failedImportsRef = useRef<Set<string>>(new Set());
  const physicsRef = useRef<RigidBodyEngine>(new RigidBodyEngine());
  const activeProject = projects.find((p) => p.id === activeProjectId) ?? projects[0];
  const storedScene = activeProject.scenes.find((s) => s.id === activeProject.activeSceneId) ?? activeProject.scenes[0];
  const activeScene = previewOverride ? previewOverride.scene : storedScene;
  const readOnlyMode = previewOverride?.mode === 'readonly';

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 3200);
  }, []);

  const applyRemoteWorkspace = useCallback(
    (remoteProjects: ProjectSpec[], remoteActiveId: string, remoteAssets: CustomAssetDefinition[]) => {
      setProjects(remoteProjects); setActiveProjectId(remoteActiveId); setCustomAssets(remoteAssets);
    }, []
  );

  // Downloads models that were imported on the server (MCP import_asset) and parses them locally.
  const loadServerImportedAssets = useCallback((records: ImportedAssetRecord[]) => {
    for (const record of records) {
      const id = record.id;
      if (importedModelsRef.current.has(id) || loadingImportsRef.current.has(id) || failedImportsRef.current.has(id)) continue;
      loadingImportsRef.current.add(id);
      void (async () => {
        try {
          const res = await fetch(`/api/assets/${encodeURIComponent(id)}`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const buffer = await res.arrayBuffer();
          const fileName = `${record.name}.${record.format === 'gltf' ? 'gltf' : 'glb'}`;
          const parsed = await importGltfBuffer(buffer, fileName, record.byteLength);
          importedModelsRef.current.set(id, { group: parsed.group, animations: parsed.animations, vrm: parsed.vrm });
          if (parsed.source) importedSourcesRef.current.set(id, parsed.source);
          const merged: ImportedAssetRecord = parsed.record.vrmMaterials
            ? { ...record, vrmMaterials: parsed.record.vrmMaterials }
            : record;
          setImportedAssets((prev) => (prev.some((a) => a.id === id) ? prev : [merged, ...prev]));
          setImportedRevision((n) => n + 1);
        } catch {
          failedImportsRef.current.add(id);
          showNotice(`Could not load imported asset "${record.name}".`);
        } finally {
          loadingImportsRef.current.delete(id);
        }
      })();
    }
  }, [showNotice]);

  const serverSync = useServerSync({
    projects, activeProjectId, customAssets, readOnlyMode,
    onApplyRemoteWorkspace: applyRemoteWorkspace,
    onApplyRemoteImportedAssets: loadServerImportedAssets,
    onRemoteNotice: showNotice,
  });

  useEffect(() => { saveProjectsToStorage(projects, activeProjectId); }, [projects, activeProjectId]);
  useEffect(() => { saveCustomAssetsToStorage(customAssets); }, [customAssets]);

  const updateActiveScene = useCallback((updater: (scene: SceneSpec) => SceneSpec) => {
    if (previewOverride) {
      if (previewOverride.mode === 'interactive') setPreviewOverride({ ...previewOverride, scene: updater(previewOverride.scene) });
      return;
    }
    setProjects((prev) => prev.map((p) => (
      p.id === activeProject.id ? { ...p, updatedAt: new Date().toISOString(), scenes: p.scenes.map((s) => (s.id === storedScene.id ? updater(s) : s)) } : p
    )));
  }, [activeProject.id, previewOverride, storedScene.id]);

  useEffect(() => {
    if (!physicsRunning) return;
    let rafId = 0;
    let lastTime = performance.now();
    const tick = () => {
      const now = performance.now();
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      updateActiveScene((s) => ({ ...s, objects: physicsRef.current.step(s.objects, s.gravity, dt) }));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [physicsRunning, updateActiveScene]);

  useStudioShortcuts({
    leftDrawerOpen, rightDrawerOpen, readOnlyMode, selectedObjectId,
    setTransformMode, setLeftDrawerOpen, setRightDrawerOpen, setSelectedObjectId, updateActiveScene,
  });

  const handleAddPrimitive = (kind: PrimitiveKind) => {
    const obj = createObjectSpec(kind, activeScene.objects.length + 1);
    updateActiveScene((s) => ({ ...s, objects: [...s.objects, obj] }));
    setSelectedObjectId(obj.id);
    showNotice(`Added ${obj.name}`);
  };

  const handleAddCustomAsset = (asset: CustomAssetDefinition) => {
    const obj = createCustomAssetObjectSpec(asset, activeScene.objects.length + 1);
    updateActiveScene((s) => ({ ...s, objects: [...s.objects, obj] }));
    setSelectedObjectId(obj.id);
    showNotice(`Spawned ${asset.name}`);
  };

  const handleEditCustomAsset = (assetId: string | null) => {
    setEditingAssetId(assetId);
    setRightTab('asset');
    setRightDrawerOpen(true);
  };

  const handleCustomizeObject = (object: SceneObjectSpec) => {
    if (object.kind === 'imported-glb') return;
    if (object.kind === 'custom-asset' && object.customAssetId) {
      handleEditCustomAsset(object.customAssetId);
      return;
    }
    const blueprint = convertSceneObjectToBlueprint(object);
    setCustomAssets((prev) => [blueprint, ...prev]);
    updateActiveScene((s) => ({
      ...s,
      objects: s.objects.map((o) => (o.id === object.id ? { ...o, kind: 'custom-asset', customAssetId: blueprint.id } : o)),
    }));
    setEditingAssetId(blueprint.id);
    setRightTab('asset');
    setRightDrawerOpen(true);
    showNotice(`Converted ${object.name} into editable parts`);
  };

  const handleSaveCustomAsset = (asset: CustomAssetDefinition, spawnAfterSave: boolean) => {
    setCustomAssets((prev) => {
      const exists = prev.some((a) => a.id === asset.id);
      return exists ? prev.map((a) => (a.id === asset.id ? asset : a)) : [asset, ...prev];
    });
    if (spawnAfterSave) {
      const obj = createCustomAssetObjectSpec(asset, activeScene.objects.length + 1);
      updateActiveScene((s) => ({ ...s, objects: [...s.objects, obj] }));
      setSelectedObjectId(obj.id);
    }
    showNotice(spawnAfterSave ? `Saved & spawned ${asset.name}` : `Saved ${asset.name} to library`);
  };

  const handleSaveDefaultAnimation = (assetId: string, defaultAnimation: ObjectAnimationSpec) => {
    setCustomAssets((prev) =>
      prev.map((a) => (a.id === assetId ? { ...a, defaultAnimation, updatedAt: new Date().toISOString() } : a))
    );
    showNotice('Saved motion as library asset default');
  };
  const handleDeleteCustomAsset = (assetId: string) => {
    setCustomAssets((prev) => prev.filter((a) => a.id !== assetId));
    if (editingAssetId === assetId) setEditingAssetId(null);
    showNotice('Removed custom asset from library');
  };
  const handleImportFile = async (file: File) => {
    try {
      const parsed = await importGltfFile(file);
      importedModelsRef.current.set(parsed.record.id, { group: parsed.group, animations: parsed.animations, vrm: parsed.vrm });
      if (parsed.source) importedSourcesRef.current.set(parsed.record.id, parsed.source);
      setImportedAssets((prev) => [parsed.record, ...prev]);
      const obj = createObjectSpec('imported-glb', activeScene.objects.length + 1, {
        name: parsed.record.name, importedAssetId: parsed.record.id, position: [0, 0, 0],
        animation: parsed.animations.length > 0
          ? { enabled: true, preset: 'embedded', clipName: parsed.record.clipNames?.[0], duration: parsed.animations[0].duration || 2, loop: 'repeat', speed: 1, keyframes: [] }
          : undefined,
      });
      updateActiveScene((s) => ({ ...s, objects: [...s.objects, obj] }));
      setSelectedObjectId(obj.id);
      showNotice(`Imported ${file.name}${parsed.animations.length ? ` (${parsed.animations.length} clips)` : ''}${parsed.vrm ? ' (VRM)' : ''}`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to import asset.');
    }
  };
  return {
    projects, setProjects, activeProjectId, setActiveProjectId, customAssets, setCustomAssets,
    editingAssetId, setEditingAssetId, activeProject, activeScene, readOnlyMode,
    previewOverride, setPreviewOverride, selectedObjectId, setSelectedObjectId,
    transformMode, setTransformMode, leftDrawerOpen, setLeftDrawerOpen, leftTab, setLeftTab,
    rightDrawerOpen, setRightDrawerOpen, rightTab, setRightTab, physicsRunning, setPhysicsRunning,
    importedAssets, importedRevision, previewSession, setPreviewSession, notice, showNotice, importedModelsRef,
    importedSourcesRef,
    physicsRef, updateActiveScene, handleAddPrimitive, handleAddCustomAsset, handleEditCustomAsset,
    handleCustomizeObject, handleSaveCustomAsset, handleSaveDefaultAnimation, handleDeleteCustomAsset,
    handleImportFile, serverSync,
  };
}
