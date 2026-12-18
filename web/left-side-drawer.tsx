import { useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  CustomAssetDefinition,
  ImportedAssetRecord,
  PrimitiveKind,
  ProjectSpec,
  SceneSpec,
  StarterTemplateId,
} from '../shared-contracts/scene-types';
import { CatalogBrowser } from './catalog-browser';
import { DrawerHierarchy } from './drawer-hierarchy';
import { DrawerProjects } from './drawer-projects';
import { PanelLandscapeGenerator } from './panel-landscape-generator';
import { LandscapeGenerationResult } from '../scene-engine/landscape-scatterer';

export type LeftDrawerTab = 'catalog' | 'landscape' | 'objects' | 'projects';

interface LeftSideDrawerProps {
  open: boolean;
  activeTab: LeftDrawerTab;
  projects: ProjectSpec[];
  activeProject: ProjectSpec;
  activeScene: SceneSpec;
  customAssets: CustomAssetDefinition[];
  selectedObjectId: string | null;
  importedAssets: ImportedAssetRecord[];
  onToggleOpen: () => void;
  onSetOpen: (open: boolean) => void;
  onSelectTab: (tab: LeftDrawerTab) => void;
  onSelectProject: (id: string) => void;
  onCreateProject: (name: string) => void;
  onDeleteProject: (id: string) => void;
  onSelectScene: (sceneId: string) => void;
  onCreateScene: (name: string, template: StarterTemplateId) => void;
  onToggleGrid: () => void;
  onTriggerImport: () => void;
  onExportGltf: (binary: boolean) => void;
  onExportJson: () => void;
  onCapturePng: () => void;
  onSelectObject: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onDuplicateObject: (id: string) => void;
  onDeleteObject: (id: string) => void;
  onAddPrimitive: (kind: PrimitiveKind) => void;
  onAddCustomAsset: (asset: CustomAssetDefinition) => void;
  onEditCustomAsset: (assetId: string | null) => void;
  onDeleteCustomAsset: (assetId: string) => void;
  onApplyLandscape?: (result: LandscapeGenerationResult) => void;
  onNotice?: (msg: string) => void;
}

const LEFT_TABS: Array<{ id: LeftDrawerTab; label: string }> = [
  { id: 'catalog', label: 'Catalog' },
  { id: 'landscape', label: 'Landscape' },
  { id: 'objects', label: 'Objects' },
  { id: 'projects', label: 'Projects' },
];

export function LeftSideDrawer(props: LeftSideDrawerProps) {
  const touchStartX = useRef<number | null>(null);

  const handleTouchStart = (x: number) => {
    touchStartX.current = x;
  };
  const handleTouchEnd = (x: number) => {
    if (touchStartX.current === null) return;
    const dx = x - touchStartX.current;
    touchStartX.current = null;
    if (props.open && dx < -45) props.onSetOpen(false);
    else if (!props.open && dx > 35) props.onSetOpen(true);
  };

  return (
    <aside
      aria-label="Asset library and project menu"
      onTouchStart={(e) => handleTouchStart(e.touches[0].clientX)}
      onTouchEnd={(e) => handleTouchEnd(e.changedTouches[0].clientX)}
      className={`fixed top-14 bottom-0 left-0 z-20 w-[min(320px,84vw)] bg-[#151a24] border-r border-[#283040] shadow-2xl flex flex-col transition-transform duration-200 ease-out ${
        props.open ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <button
        type="button"
        onClick={props.onToggleOpen}
        aria-label={props.open ? 'Collapse left menu' : 'Open assets and projects menu'}
        className="absolute left-full top-1/2 -translate-y-1/2 w-9 min-h-[72px] bg-[#151a24] hover:bg-[#1d2433] border border-l-0 border-[#283040] rounded-r-xl shadow-lg flex flex-col items-center justify-center gap-1 text-slate-200"
      >
        {props.open ? <ChevronLeft className="w-4 h-4 text-amber-400" /> : <ChevronRight className="w-4 h-4 text-amber-400" />}
        <span className="text-[10px] font-medium tracking-tight [writing-mode:vertical-rl] rotate-180">Assets</span>
      </button>

      <div className="px-3 py-2 border-b border-[#232a38] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-[#0e1219] p-1 rounded-lg border border-[#232a38]">
          {LEFT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => props.onSelectTab(tab.id)}
              className={`min-h-[36px] px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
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
          aria-label="Close left menu"
          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-slate-400 hover:text-white rounded-lg"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {props.activeTab === 'catalog' && (
          <CatalogBrowser
            customAssets={props.customAssets}
            onAddPrimitive={props.onAddPrimitive}
            onAddCustomAsset={props.onAddCustomAsset}
            onEditCustomAsset={props.onEditCustomAsset}
            onDeleteCustomAsset={props.onDeleteCustomAsset}
          />
        )}
        {props.activeTab === 'landscape' && (
          <PanelLandscapeGenerator
            activeScene={props.activeScene}
            customAssets={props.customAssets}
            onApplyLandscape={props.onApplyLandscape ?? (() => {})}
            onNotice={props.onNotice ?? (() => {})}
          />
        )}
        {props.activeTab === 'objects' && (
          <DrawerHierarchy
            objects={props.activeScene.objects}
            selectedId={props.selectedObjectId}
            onSelect={props.onSelectObject}
            onToggleVisible={props.onToggleVisible}
            onDuplicate={props.onDuplicateObject}
            onDelete={props.onDeleteObject}
          />
        )}
        {props.activeTab === 'projects' && (
          <DrawerProjects
            projects={props.projects}
            activeProject={props.activeProject}
            activeScene={props.activeScene}
            importedAssets={props.importedAssets}
            onSelectProject={props.onSelectProject}
            onCreateProject={props.onCreateProject}
            onDeleteProject={props.onDeleteProject}
            onSelectScene={props.onSelectScene}
            onCreateScene={props.onCreateScene}
            onToggleGrid={props.onToggleGrid}
            onTriggerImport={props.onTriggerImport}
            onExportGltf={props.onExportGltf}
            onExportJson={props.onExportJson}
            onCapturePng={props.onCapturePng}
          />
        )}
      </div>
    </aside>
  );
}
