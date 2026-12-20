import { useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  CameraPreset, CustomAssetDefinition, LightingPreset, McpAuthStatus, McpToolLogEntry,
  ObjectAnimationSpec, PreviewSession, SceneObjectSpec, SceneSpec, TransformMode, VrmMaterialSlot,
} from '../shared-contracts/scene-types';
import { DrawerInspector } from './drawer-inspector';
import { DrawerMcp } from './drawer-mcp-preview';
import { DrawerPreview } from './drawer-preview';
import { PanelAnimateEditor } from './panel-animate-editor';
import { PanelAssetEditor } from './panel-asset-editor';
import { PanelStudioControls } from './panel-studio-controls';

export type RightDrawerTab = 'controls' | 'asset' | 'animate' | 'inspector' | 'mcp' | 'preview';

interface RightSideDrawerProps {
  open: boolean;
  activeTab: RightDrawerTab;
  readOnlyMode: boolean;
  activeScene: SceneSpec;
  selectedObject: SceneObjectSpec | null;
  selectedPartNames: string[];
  embeddedClipNames: string[];
  vrmMaterials: VrmMaterialSlot[];
  customAssets: CustomAssetDefinition[];
  editingAssetId: string | null;
  transformMode: TransformMode;
  physicsRunning: boolean;
  animationPlaying: boolean;
  animationTime: number;
  previewSession: PreviewSession | null;
  syncConnected: boolean;
  authStatus: McpAuthStatus;
  toolLog: McpToolLogEntry[];
  onToggleOpen: () => void;
  onSetOpen: (open: boolean) => void;
  onSelectTab: (tab: RightDrawerTab) => void;
  onSelectEditingAssetId: (id: string | null) => void;
  onSaveCustomAsset: (asset: CustomAssetDefinition, spawnAfterSave: boolean) => void;
  onCustomizeObject: (object: SceneObjectSpec) => void;
  onToggleAnimation: () => void;
  onSeekAnimationTime: (seconds: number) => void;
  onUpdateAnimation: (objectId: string, animation: ObjectAnimationSpec) => void;
  onBakePreset: (object: SceneObjectSpec) => void;
  onSaveDefaultAnimation: (assetId: string, animation: ObjectAnimationSpec) => void;
  onRefreshAuthStatus: () => Promise<void>;
  onChangeTransformMode: (mode: TransformMode) => void;
  onSelectCameraPreset: (preset: CameraPreset) => void;
  onTogglePhysics: () => void;
  onResetPhysics: () => void;
  onChangeLighting: (preset: LightingPreset) => void;
  onToggleGrid: () => void;
  onChangeBackground: (hex: string) => void;
  onTriggerImport: () => void;
  onUpdateObject: (updated: SceneObjectSpec) => void;
  onGenerateSession: (mode: 'interactive' | 'readonly') => void;
  onOpenPreviewUrl: (url: string) => void;
}

const RIGHT_TABS: Array<{ id: RightDrawerTab; label: string }> = [
  { id: 'controls', label: 'Tools' },
  { id: 'asset', label: 'Asset' },
  { id: 'animate', label: 'Animate' },
  { id: 'inspector', label: 'Inspect' },
  { id: 'mcp', label: 'MCP' },
  { id: 'preview', label: 'Share' },
];

export function RightSideDrawer(props: RightSideDrawerProps) {
  const touchStartX = useRef<number | null>(null);
  const handleTouchStart = (x: number) => { touchStartX.current = x; };
  const handleTouchEnd = (x: number) => {
    if (touchStartX.current === null) return;
    const dx = x - touchStartX.current;
    touchStartX.current = null;
    if (props.open && dx > 45) props.onSetOpen(false);
    else if (!props.open && dx < -35) props.onSetOpen(true);
  };

  if (props.readOnlyMode) return null;

  return (
    <aside
      aria-label="Studio tools, asset editor, animation, and MCP menu"
      onTouchStart={(e) => handleTouchStart(e.touches[0].clientX)}
      onTouchEnd={(e) => handleTouchEnd(e.changedTouches[0].clientX)}
      className={`fixed top-14 bottom-0 right-0 z-20 w-[min(320px,84vw)] bg-[#151a24] border-l border-[#283040] shadow-2xl flex flex-col transition-transform duration-200 ease-out ${
        props.open ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      <button
        type="button"
        onClick={props.onToggleOpen}
        aria-label={props.open ? 'Collapse right menu' : 'Open studio tools and asset editor'}
        className="absolute right-full top-1/2 -translate-y-1/2 w-9 min-h-[72px] bg-[#151a24] hover:bg-[#1d2433] border border-r-0 border-[#283040] rounded-l-xl shadow-lg flex flex-col items-center justify-center gap-1 text-slate-200"
      >
        {props.open ? <ChevronRight className="w-4 h-4 text-amber-400" /> : <ChevronLeft className="w-4 h-4 text-amber-400" />}
        <span className="text-[10px] font-medium tracking-tight [writing-mode:vertical-rl]">Tools</span>
      </button>

      <div className="px-2.5 py-2 border-b border-[#232a38] flex items-center justify-between gap-1.5">
        <div className="flex-1 min-w-0 overflow-x-auto flex items-center gap-1 bg-[#0e1219] p-1 rounded-lg border border-[#232a38]">
          {RIGHT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => props.onSelectTab(tab.id)}
              className={`min-h-[36px] px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                props.activeTab === tab.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => props.onSetOpen(false)}
          aria-label="Close right menu"
          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-slate-400 hover:text-white rounded-lg shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {props.activeTab === 'controls' && (
          <PanelStudioControls
            transformMode={props.transformMode} physicsRunning={props.physicsRunning}
            animationPlaying={props.animationPlaying} lightingPreset={props.activeScene.lighting.preset}
            showGrid={props.activeScene.showGrid} background={props.activeScene.background}
            onChangeTransformMode={props.onChangeTransformMode}
            onSelectCameraPreset={props.onSelectCameraPreset}
            onTogglePhysics={props.onTogglePhysics} onResetPhysics={props.onResetPhysics}
            onToggleAnimation={props.onToggleAnimation}
            onChangeLighting={props.onChangeLighting} onToggleGrid={props.onToggleGrid}
            onChangeBackground={props.onChangeBackground} onTriggerImport={props.onTriggerImport}
          />
        )}
        {props.activeTab === 'asset' && (
          <PanelAssetEditor
            customAssets={props.customAssets}
            editingAssetId={props.editingAssetId}
            selectedObject={props.selectedObject}
            onSelectEditingAssetId={props.onSelectEditingAssetId}
            onCustomizeSelectedObject={props.onCustomizeObject}
            onSaveAsset={props.onSaveCustomAsset}
          />
        )}
        {props.activeTab === 'animate' && (
          <PanelAnimateEditor
            object={props.selectedObject}
            partNames={props.selectedPartNames}
            embeddedClipNames={props.embeddedClipNames}
            playing={props.animationPlaying}
            currentTime={props.animationTime}
            onTogglePlaying={props.onToggleAnimation}
            onSeekTime={props.onSeekAnimationTime}
            onUpdateAnimation={props.onUpdateAnimation}
            onBakePreset={props.onBakePreset}
            onSaveDefaultToCustomAsset={props.onSaveDefaultAnimation}
          />
        )}
        {props.activeTab === 'inspector' && (
          <DrawerInspector
            object={props.selectedObject}
            vrmMaterials={props.vrmMaterials}
            onUpdateObject={props.onUpdateObject}
            onOpenAnimate={() => props.onSelectTab('animate')}
            onCustomizeObject={props.onCustomizeObject}
          />
        )}
        {props.activeTab === 'mcp' && (
          <DrawerMcp syncConnected={props.syncConnected} authStatus={props.authStatus} toolLog={props.toolLog} onRefreshAuthStatus={props.onRefreshAuthStatus} />
        )}
        {props.activeTab === 'preview' && (
          <DrawerPreview session={props.previewSession} onGenerateSession={props.onGenerateSession} onOpenPreviewUrl={props.onOpenPreviewUrl} />
        )}
      </div>
    </aside>
  );
}
