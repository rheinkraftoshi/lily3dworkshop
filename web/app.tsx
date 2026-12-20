import { useEffect, useRef, useState } from 'react';
import { CameraPreset, LightingPreset, SceneObjectSpec, StarterTemplateId } from '../shared-contracts/scene-types';
import { createStarterScene } from '../project-store/default-studio-scene';
import { buildPreviewSession, createNewProject } from '../project-store/project-storage';
import { ViewportController } from '../scene-engine/viewport-controller';
import { exportSceneJson } from '../asset-io/gltf-exchange';
import { useStudioExports } from './use-studio-exports';
import { LeftSideDrawer } from './left-side-drawer';
import { RightSideDrawer } from './right-side-drawer';
import { StudioTopBar } from './studio-top-bar';
import { useStudioState } from './use-studio-state';
import { PRESET_BACKGROUNDS } from '../scene-engine/studio-lighting';

export function App() {
  const studio = useStudioState();
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const viewportRef = useRef<ViewportController | null>(null);
  const [selectedPartNames, setSelectedPartNames] = useState<string[]>([]);

  const selectedObject = studio.activeScene.objects.find((o) => o.id === studio.selectedObjectId) ?? null;
  const selectedImportedAsset = selectedObject?.importedAssetId
    ? studio.importedAssets.find((a) => a.id === selectedObject.importedAssetId)
    : undefined;
  const embeddedClipNames = selectedImportedAsset?.clipNames ?? [];
  const vrmMaterials = selectedImportedAsset?.vrmMaterials ?? [];

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    const controller = new ViewportController(mount, studio.importedModelsRef.current, {
      onSelectObject: studio.setSelectedObjectId,
      onTransformObject: (id, position, rotation, scale) => {
        studio.updateActiveScene((s) => ({
          ...s,
          objects: s.objects.map((o) => (o.id === id ? { ...o, position, rotation, scale } : o)),
        }));
      },
      onContextLost: () => studio.showNotice('WebGL context paused; restoring renderer.'),
      onContextRestored: () => studio.showNotice('WebGL context restored.'),
    });
    viewportRef.current = controller;
    return () => { controller.dispose(); viewportRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    viewportRef.current?.syncScene(
      studio.activeScene, studio.selectedObjectId, studio.transformMode, studio.readOnlyMode, studio.customAssets
    );
    const nextParts = viewportRef.current?.getAnimatableParts(studio.selectedObjectId) ?? [];
    setSelectedPartNames((prev) => (prev.join(',') === nextParts.join(',') ? prev : nextParts));
  }, [studio.activeScene, studio.selectedObjectId, studio.transformMode, studio.readOnlyMode, studio.customAssets, studio.importedRevision]);

  const { handleExportGltf, handleExportVrm } = useStudioExports({
    viewportRef,
    sceneName: studio.activeScene.name,
    selectedObject,
    importedModelsRef: studio.importedModelsRef,
    importedSourcesRef: studio.importedSourcesRef,
    showNotice: studio.showNotice,
  });

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0e1116]">
      <div ref={canvasMountRef} className="w-full h-full" />
      <input
        ref={fileInputRef} type="file" accept=".glb,.gltf,.vrm" className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void studio.handleImportFile(file);
          e.target.value = '';
        }}
      />
      <StudioTopBar
        readOnlyMode={studio.readOnlyMode}
        onExportGlb={() => void handleExportGltf(true)}
        onExportVrm={() => void handleExportVrm()}
        onImportVrm={() => fileInputRef.current?.click()}
        onExitPreview={() => { studio.setPreviewOverride(null); window.history.replaceState(null, '', window.location.pathname); }}
        onCollapseMenus={() => { studio.setLeftDrawerOpen(false); studio.setRightDrawerOpen(false); }}
      />
      {studio.notice && (
        <div role="status" className="fixed top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 text-xs font-medium bg-[#181e29] border border-[#2d3648] text-slate-100 rounded-lg shadow-lg max-w-[90vw] truncate">
          {studio.notice}
        </div>
      )}
      {!studio.readOnlyMode && (
        <LeftSideDrawer
          open={studio.leftDrawerOpen} activeTab={studio.leftTab} projects={studio.projects}
          activeProject={studio.activeProject} activeScene={studio.activeScene}
          customAssets={studio.customAssets} selectedObjectId={studio.selectedObjectId}
          importedAssets={studio.importedAssets}
          onToggleOpen={() => studio.setLeftDrawerOpen((o) => !o)}
          onSetOpen={studio.setLeftDrawerOpen} onSelectTab={studio.setLeftTab}
          onSelectProject={(id) => { studio.setActiveProjectId(id); studio.setSelectedObjectId(null); }}
          onCreateProject={(name) => {
            const c = createNewProject(name);
            studio.setProjects((p) => [c, ...p]); studio.setActiveProjectId(c.id); studio.setSelectedObjectId(null);
          }}
          onDeleteProject={(id) => {
            const n = studio.projects.filter((p) => p.id !== id);
            studio.setProjects(n); if (studio.activeProjectId === id && n[0]) studio.setActiveProjectId(n[0].id);
          }}
          onSelectScene={(sceneId) => {
            studio.setProjects((p) => p.map((pr) => (pr.id === studio.activeProject.id ? { ...pr, activeSceneId: sceneId } : pr)));
            studio.setSelectedObjectId(null);
          }}
          onCreateScene={(name, template: StarterTemplateId) => {
            const c = createStarterScene(template, `scene_${Date.now().toString(36)}`, name || undefined);
            studio.setProjects((p) => p.map((pr) => (pr.id === studio.activeProject.id ? { ...pr, scenes: [...pr.scenes, c], activeSceneId: c.id } : pr)));
            studio.setSelectedObjectId(null);
          }}
          onToggleGrid={() => studio.updateActiveScene((s) => ({ ...s, showGrid: !s.showGrid }))}
          onTriggerImport={() => fileInputRef.current?.click()}
          onExportGltf={(b) => void handleExportGltf(b)}
          onExportJson={() => exportSceneJson(studio.activeScene)}
          onCapturePng={() => {
            const url = viewportRef.current?.captureScreenshotDataUrl();
            if (!url) return;
            const a = document.createElement('a');
            a.href = url;
            a.download = `${studio.activeScene.name.toLowerCase().replace(/\s+/g, '-')}.png`;
            a.click();
          }}
          onSelectObject={studio.setSelectedObjectId}
          onToggleVisible={(id) => studio.updateActiveScene((s) => ({ ...s, objects: s.objects.map((o) => (o.id === id ? { ...o, visible: !o.visible } : o)) }))}
          onDuplicateObject={(id) => {
            const orig = studio.activeScene.objects.find((o) => o.id === id);
            if (!orig) return;
            const copy: SceneObjectSpec = { ...orig, id: `obj_${Date.now().toString(36)}`, name: `${orig.name} Copy`, position: [orig.position[0] + 0.8, orig.position[1], orig.position[2]] };
            studio.updateActiveScene((s) => ({ ...s, objects: [...s.objects, copy] }));
            studio.setSelectedObjectId(copy.id);
          }}
          onDeleteObject={(id) => {
            studio.updateActiveScene((s) => ({ ...s, objects: s.objects.filter((o) => o.id !== id) }));
            if (studio.selectedObjectId === id) studio.setSelectedObjectId(null);
          }}
          onAddPrimitive={studio.handleAddPrimitive} onAddCustomAsset={studio.handleAddCustomAsset}
          onEditCustomAsset={studio.handleEditCustomAsset} onDeleteCustomAsset={studio.handleDeleteCustomAsset}
          onApplyLandscape={(result) => {
            if (result.synthesizedAssets.length > 0) {
              studio.setCustomAssets((prev) => [...result.synthesizedAssets, ...prev]);
            }
            studio.updateActiveScene((s) => ({
              ...s,
              objects: result.objects,
              background: result.backgroundColor,
              lighting: { ...s.lighting, preset: result.lightingPreset },
            }));
          }}
          onNotice={studio.showNotice}
        />
      )}
      <RightSideDrawer
        open={studio.rightDrawerOpen} activeTab={studio.rightTab} readOnlyMode={studio.readOnlyMode}
        activeScene={studio.activeScene} selectedObject={selectedObject}
        selectedPartNames={selectedPartNames} embeddedClipNames={embeddedClipNames}
        vrmMaterials={vrmMaterials}
        customAssets={studio.customAssets} editingAssetId={studio.editingAssetId}
        transformMode={studio.transformMode} physicsRunning={studio.physicsRunning}
        animationPlaying={Boolean(studio.activeScene.animationPlaying)}
        animationTime={studio.activeScene.animationTime ?? 0}
        previewSession={studio.previewSession} syncConnected={studio.serverSync.syncConnected}
        authStatus={studio.serverSync.authStatus} toolLog={studio.serverSync.toolLog}
        onToggleOpen={() => studio.setRightDrawerOpen((o) => !o)}
        onSetOpen={studio.setRightDrawerOpen} onSelectTab={studio.setRightTab}
        onSelectEditingAssetId={studio.setEditingAssetId}
        onSaveCustomAsset={studio.handleSaveCustomAsset}
        onCustomizeObject={studio.handleCustomizeObject}
        onToggleAnimation={() => studio.updateActiveScene((s) => ({ ...s, animationPlaying: !s.animationPlaying }))}
        onSeekAnimationTime={(t) => { viewportRef.current?.seekAnimationTime(t); studio.updateActiveScene((s) => ({ ...s, animationPlaying: false, animationTime: t })); }}
        onUpdateAnimation={(objectId, animation) => studio.updateActiveScene((s) => ({ ...s, objects: s.objects.map((o) => (o.id === objectId ? { ...o, animation } : o)) }))}
        onBakePreset={(obj) => {
          const kfs = viewportRef.current?.bakeObjectPreset(obj) ?? [];
          if (!kfs.length || !obj.animation) return studio.showNotice('No preset tracks to bake.');
          const next = { ...obj.animation, preset: 'custom' as const, enabled: true, keyframes: kfs };
          studio.updateActiveScene((s) => ({ ...s, objects: s.objects.map((o) => (o.id === obj.id ? { ...o, animation: next } : o)) }));
          studio.showNotice(`Baked ${kfs.length} editable keyframes from ${obj.animation.preset}`);
        }}
        onSaveDefaultAnimation={studio.handleSaveDefaultAnimation} onRefreshAuthStatus={studio.serverSync.refreshAuthStatus}
        onChangeTransformMode={studio.setTransformMode}
        onSelectCameraPreset={(preset: CameraPreset) => viewportRef.current?.animateCameraPreset(preset)}
        onTogglePhysics={() => {
          if (!studio.physicsRunning) { studio.physicsRef.current.captureSnapshot(studio.activeScene.objects); studio.setPhysicsRunning(true); } else studio.setPhysicsRunning(false);
        }}
        onResetPhysics={() => { studio.setPhysicsRunning(false); studio.updateActiveScene((s) => ({ ...s, objects: studio.physicsRef.current.restoreSnapshot(s.objects) })); }}
        onChangeLighting={(preset: LightingPreset) => studio.updateActiveScene((s) => ({ ...s, background: PRESET_BACKGROUNDS[preset], lighting: { ...s.lighting, preset } }))}
        onToggleGrid={() => studio.updateActiveScene((s) => ({ ...s, showGrid: !s.showGrid }))}
        onChangeBackground={(background) => studio.updateActiveScene((s) => ({ ...s, background }))}
        onTriggerImport={() => fileInputRef.current?.click()}
        onUpdateObject={(updated) => studio.updateActiveScene((s) => ({ ...s, objects: s.objects.map((o) => (o.id === updated.id ? updated : o)) }))}
        onGenerateSession={(mode) => studio.setPreviewSession(buildPreviewSession(studio.activeProject.id, studio.activeScene, mode))}
        onOpenPreviewUrl={(url) => {
          const parsed = new URL(url);
          window.history.replaceState(null, '', parsed.search + parsed.hash);
          studio.setPreviewOverride({ mode: parsed.searchParams.get('preview') as 'interactive' | 'readonly', scene: studio.activeScene });
          studio.setLeftDrawerOpen(false);
          studio.setRightDrawerOpen(false);
        }}
      />
    </div>
  );
}
