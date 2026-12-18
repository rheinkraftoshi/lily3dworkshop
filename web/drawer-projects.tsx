import { useState } from 'react';
import { Camera, Download, FileJson, FolderPlus, Plus, Trash2, Upload } from 'lucide-react';
import { STARTER_SCENE_TEMPLATES } from '../project-store/preset-catalog';
import {
  ImportedAssetRecord,
  ProjectSpec,
  SceneSpec,
  StarterTemplateId,
} from '../shared-contracts/scene-types';

interface DrawerProjectsProps {
  projects: ProjectSpec[];
  activeProject: ProjectSpec;
  activeScene: SceneSpec;
  importedAssets: ImportedAssetRecord[];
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
}

export function DrawerProjects(props: DrawerProjectsProps) {
  const { projects, activeProject, activeScene, importedAssets } = props;
  const [newProjectName, setNewProjectName] = useState('');
  const [newSceneName, setNewSceneName] = useState('');
  const [starterTemplate, setStarterTemplate] = useState<StarterTemplateId>('outdoor-grove');

  return (
    <div className="space-y-5">
      <section className="space-y-2.5">
        <h3 className="text-xs font-semibold text-slate-400">Projects</h3>
        <div className="flex gap-2">
          <input
            type="text"
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
            placeholder="New project name"
            className="flex-1 min-w-0 px-3 py-1.5 text-sm bg-[#0e1219] border border-[#283040] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
          <button
            type="button"
            onClick={() => {
              if (!newProjectName.trim()) return;
              props.onCreateProject(newProjectName);
              setNewProjectName('');
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 shrink-0"
          >
            <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Create</span>
          </button>
        </div>
        <div className="space-y-1.5">
          {projects.map((p) => (
            <div
              key={p.id}
              className={`flex items-center justify-between px-3 py-2 rounded-lg border ${
                p.id === activeProject.id
                  ? 'bg-[#1d2433] border-amber-500/60'
                  : 'bg-[#11151d] border-[#232a38] hover:border-[#333d52]'
              }`}
            >
              <button type="button" onClick={() => props.onSelectProject(p.id)} className="flex-1 text-left min-w-0">
                <div className="text-sm font-medium text-slate-100 truncate">{p.name}</div>
                <div className="text-xs text-slate-400">
                  {p.scenes.length} {p.scenes.length === 1 ? 'scene' : 'scenes'} · {p.owner}
                </div>
              </button>
              {projects.length > 1 && (
                <button
                  type="button"
                  onClick={() => props.onDeleteProject(p.id)}
                  aria-label={`Delete ${p.name}`}
                  className="p-1.5 text-slate-400 hover:text-rose-400 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2.5 pt-4 border-t border-[#232a38]">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-400">Starter & Project Scenes</h3>
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input type="checkbox" checked={activeScene.showGrid} onChange={props.onToggleGrid} className="accent-amber-500" />
            <span>Studio Grid</span>
          </label>
        </div>
        <select
          value={starterTemplate}
          onChange={(e) => setStarterTemplate(e.target.value as StarterTemplateId)}
          aria-label="Starter scene template"
          className="w-full px-3 py-1.5 text-xs bg-[#0e1219] border border-[#283040] rounded-lg text-slate-200 focus:outline-none focus:border-amber-400"
        >
          {STARTER_SCENE_TEMPLATES.map((tpl) => (
            <option key={tpl.id} value={tpl.id}>
              {tpl.label} — {tpl.description}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <input
            type="text"
            value={newSceneName}
            onChange={(e) => setNewSceneName(e.target.value)}
            placeholder="Scene name (optional)"
            className="flex-1 min-w-0 px-3 py-1.5 text-sm bg-[#0e1219] border border-[#283040] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
          <button
            type="button"
            onClick={() => {
              props.onCreateScene(newSceneName.trim(), starterTemplate);
              setNewSceneName('');
            }}
            aria-label="Create scene from template"
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#1c2230] hover:bg-[#252d3e] border border-[#2c3547] text-slate-200 rounded-lg shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
        <div className="space-y-1">
          {activeProject.scenes.map((scene) => (
            <button
              key={scene.id}
              type="button"
              onClick={() => props.onSelectScene(scene.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                scene.id === activeScene.id ? 'bg-[#1d2433] text-amber-400 font-medium' : 'text-slate-300 hover:bg-[#1a202c]'
              }`}
            >
              {scene.name} · {scene.objects.length} objects
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2.5 pt-4 border-t border-[#232a38]">
        <h3 className="text-xs font-semibold text-slate-400">Import & Export</h3>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={props.onTriggerImport} className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#1c2230] hover:bg-[#252d3e] border border-[#2c3547] rounded-lg text-slate-200">
            <Upload className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" /><span>Import GLB</span>
          </button>
          <button type="button" onClick={() => props.onExportGltf(true)} className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#1c2230] hover:bg-[#252d3e] border border-[#2c3547] rounded-lg text-slate-200">
            <Download className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" /><span>Export GLB</span>
          </button>
          <button type="button" onClick={() => props.onExportGltf(false)} className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#1c2230] hover:bg-[#252d3e] border border-[#2c3547] rounded-lg text-slate-200">
            <Download className="w-3.5 h-3.5" aria-hidden="true" /><span>Export glTF</span>
          </button>
          <button type="button" onClick={props.onExportJson} className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#1c2230] hover:bg-[#252d3e] border border-[#2c3547] rounded-lg text-slate-200">
            <FileJson className="w-3.5 h-3.5" aria-hidden="true" /><span>Scene JSON</span>
          </button>
        </div>
        <button type="button" onClick={props.onCapturePng} className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium bg-[#1c2230] hover:bg-[#252d3e] border border-[#2c3547] rounded-lg text-slate-200">
          <Camera className="w-3.5 h-3.5" aria-hidden="true" /><span>Save PNG Snapshot</span>
        </button>
        {importedAssets.length > 0 && (
          <div className="pt-1 space-y-1">
            {importedAssets.map((a) => (
              <div key={a.id} className="text-xs text-slate-300 truncate">{a.name}.{a.format} · {(a.byteLength / 1024).toFixed(1)} KB</div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
