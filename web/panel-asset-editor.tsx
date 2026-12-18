import { useEffect, useState } from 'react';
import { Save, Sparkles, Wrench } from 'lucide-react';
import {
  AssetBlueprintPart,
  CustomAssetCategory,
  CustomAssetDefinition,
  SceneObjectSpec,
} from '../shared-contracts/scene-types';
import { estimateCustomAssetMinY } from '../scene-engine/custom-asset-builder';
import {
  ASSET_EDITOR_CATEGORIES,
  AssetEditorPartsBar,
  createBlankCustomAsset,
  createQuickPartTemplate,
  QuickPartTemplateId,
} from './asset-editor-parts-bar';
import { AssetPartFields } from './asset-part-fields';

interface PanelAssetEditorProps {
  customAssets: CustomAssetDefinition[];
  editingAssetId: string | null;
  selectedObject: SceneObjectSpec | null;
  onSelectEditingAssetId: (id: string | null) => void;
  onCustomizeSelectedObject: (object: SceneObjectSpec) => void;
  onSaveAsset: (asset: CustomAssetDefinition, spawnAfterSave: boolean) => void;
}

export function PanelAssetEditor({
  customAssets,
  editingAssetId,
  selectedObject,
  onSelectEditingAssetId,
  onCustomizeSelectedObject,
  onSaveAsset,
}: PanelAssetEditorProps) {
  const [draft, setDraft] = useState<CustomAssetDefinition>(() => {
    const existing = editingAssetId ? customAssets.find((a) => a.id === editingAssetId) : undefined;
    return existing ? structuredClone(existing) : createBlankCustomAsset();
  });
  const [partIdx, setPartIdx] = useState(0);

  useEffect(() => {
    if (!editingAssetId) return;
    const match = customAssets.find((a) => a.id === editingAssetId);
    if (match) {
      setDraft(structuredClone(match));
      setPartIdx((i) => Math.min(i, Math.max(0, match.parts.length - 1)));
    }
  }, [editingAssetId, customAssets]);

  const activePart = draft.parts[partIdx] ?? draft.parts[0];
  const jointNames = draft.parts.map((p, i) => p.name?.trim() || `${p.shape}_${i + 1}`);
  const canConvertSelected =
    selectedObject &&
    selectedObject.kind !== 'imported-glb' &&
    selectedObject.customAssetId !== editingAssetId;

  const handleAddPart = (tpl: QuickPartTemplateId) => {
    if (draft.parts.length >= 48) return;
    const nextPart = createQuickPartTemplate(tpl, draft.parts.length + 1);
    setDraft((prev) => ({ ...prev, parts: [...prev.parts, nextPart] }));
    setPartIdx(draft.parts.length);
  };

  const handleDuplicatePart = () => {
    if (!activePart || draft.parts.length >= 48) return;
    const copy: AssetBlueprintPart = {
      ...structuredClone(activePart),
      name: `${activePart.name || activePart.shape}_copy`,
      position: [activePart.position[0] + 0.25, activePart.position[1], activePart.position[2]],
    };
    setDraft((prev) => ({ ...prev, parts: [...prev.parts, copy] }));
    setPartIdx(draft.parts.length);
  };

  const handleRemovePart = () => {
    if (draft.parts.length <= 1) return;
    setDraft((prev) => ({ ...prev, parts: prev.parts.filter((_, i) => i !== partIdx) }));
    setPartIdx((i) => Math.max(0, i - 1));
  };

  const commitSave = (spawnAfterSave: boolean) => {
    const nextAsset: CustomAssetDefinition = {
      ...draft,
      name: draft.name.trim() || 'Untitled Asset',
      defaultY: estimateCustomAssetMinY(draft.parts),
      updatedAt: new Date().toISOString(),
    };
    onSelectEditingAssetId(nextAsset.id);
    onSaveAsset(nextAsset, spawnAfterSave);
  };

  return (
    <div className="space-y-4">
      {canConvertSelected && (
        <button
          type="button"
          onClick={() => onCustomizeSelectedObject(selectedObject)}
          className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-amber-300 bg-[#11151d] hover:bg-[#1e2534] border border-amber-500/40 rounded-lg"
        >
          <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="truncate">Customize Parts of {selectedObject.name}</span>
        </button>
      )}

      <div className="flex items-center gap-2">
        <select
          value={editingAssetId ?? ''}
          onChange={(e) => {
            const id = e.target.value || null;
            onSelectEditingAssetId(id);
            if (!id) { setDraft(createBlankCustomAsset()); setPartIdx(0); }
          }}
          aria-label="Choose custom asset to edit"
          className="flex-1 min-w-0 min-h-[40px] px-2.5 py-1.5 text-xs bg-[#0e1219] border border-[#283040] rounded-lg text-slate-100"
        >
          <option value="">New Blueprint Draft</option>
          {customAssets.map((a) => (
            <option key={a.id} value={a.id}>{a.name} ({a.parts.length} parts)</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => { onSelectEditingAssetId(null); setDraft(createBlankCustomAsset()); setPartIdx(0); }}
          className="min-h-[40px] px-2.5 py-1.5 text-xs font-medium text-amber-300 bg-[#11151d] hover:bg-[#1e2534] border border-[#283040] rounded-lg whitespace-nowrap shrink-0"
        >
          + New
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] text-slate-400">Asset Name</span>
          <input
            type="text" value={draft.name}
            onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
            className="w-full px-2.5 py-1.5 text-xs bg-[#0e1219] border border-[#283040] rounded-lg text-slate-100"
          />
        </label>
        <label className="space-y-1">
          <span className="text-[11px] text-slate-400">Category</span>
          <select
            value={draft.category}
            onChange={(e) => setDraft((p) => ({ ...p, category: e.target.value as CustomAssetCategory }))}
            className="w-full px-2 py-1.5 text-xs bg-[#0e1219] border border-[#283040] rounded-lg text-slate-100"
          >
            {ASSET_EDITOR_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
      </div>

      <AssetEditorPartsBar
        parts={draft.parts} partIdx={partIdx} onSelectPart={setPartIdx}
        onAddPart={handleAddPart} onDuplicatePart={handleDuplicatePart} onRemovePart={handleRemovePart}
      />

      {activePart && (
        <AssetPartFields
          part={activePart}
          jointNames={jointNames}
          onChange={(updated) =>
            setDraft((prev) => ({ ...prev, parts: prev.parts.map((item, i) => (i === partIdx ? updated : item)) }))
          }
        />
      )}

      <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#232a38]">
        <button
          type="button" onClick={() => commitSave(false)}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-100 bg-[#1e2534] hover:bg-[#273145] border border-[#283040] rounded-lg"
        >
          <Save className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          <span>Save Library</span>
        </button>
        <button
          type="button" onClick={() => commitSave(true)}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Save & Spawn</span>
        </button>
      </div>
    </div>
  );
}
