import { useState } from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';
import {
  AssetBlueprintPart,
  CustomAssetCategory,
  CustomAssetDefinition,
} from '../shared-contracts/scene-types';

export type PartGroupFilter = 'all' | 'face' | 'body' | 'limbs';
export type QuickPartTemplateId = 'sphere' | 'eye' | 'ear' | 'clothes' | 'tail' | 'canopy';

export const ASSET_EDITOR_CATEGORIES: Array<{ id: CustomAssetCategory; label: string }> = [
  { id: 'people', label: 'People' },
  { id: 'animals', label: 'Animals' },
  { id: 'nature', label: 'Nature' },
  { id: 'landscape', label: 'Landscape' },
  { id: 'scene-setting', label: 'Scene Setting' },
  { id: 'custom', label: 'Custom' },
];

export function createBlankCustomAsset(): CustomAssetDefinition {
  return {
    id: `asset_custom_${Date.now().toString(36)}`,
    name: 'Custom Asset',
    category: 'custom',
    description: 'Studio-built multi-part PBR asset.',
    defaultY: 0,
    createdBy: 'studio',
    updatedAt: new Date().toISOString(),
    parts: [
      {
        name: 'base',
        shape: 'box',
        position: [0, 0.5, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        color: '#64748b',
        roughness: 0.55,
        metalness: 0.15,
        tintable: true,
      },
    ],
  };
}

export function createQuickPartTemplate(kind: QuickPartTemplateId, count: number): AssetBlueprintPart {
  if (kind === 'eye') return { name: `eye_${count}`, parent: 'head', shape: 'sphere', position: [0.09, 1.45, 0.18], rotation: [0, 0, 0], scale: [0.09, 0.12, 0.05], color: '#2563eb', roughness: 0.15, metalness: 0.05, emissive: '#3b82f6', emissiveIntensity: 0.25 };
  if (kind === 'ear') return { name: `ear_${count}`, parent: 'head', shape: 'cone', position: [0.16, 1.75, 0.02], rotation: [0.1, 0, -0.25], scale: [0.14, 0.22, 0.12], color: '#1e293b', roughness: 0.65, metalness: 0.04 };
  if (kind === 'clothes') return { name: `clothes_${count}`, parent: 'torso', shape: 'cylinder', position: [0, 0.62, 0], rotation: [0, 0, 0], scale: [0.46, 0.36, 0.38], taper: 0.62, color: '#ec4899', roughness: 0.65, metalness: 0.04, tintable: true };
  if (kind === 'tail') return { name: `tail_${count}`, shape: 'capsule', position: [0, 0.45, -0.32], rotation: [-0.7, 0, 0], scale: [0.08, 0.42, 0.08], color: '#f59e0b', roughness: 0.7, metalness: 0.04 };
  if (kind === 'canopy') return { name: `canopy_${count}`, parent: 'canopy', shape: 'dodecahedron', position: [0, 2.2, 0], rotation: [0, 0, 0], scale: [1.2, 0.85, 1.2], color: '#f472b6', roughness: 0.78, metalness: 0.02, tintable: true };
  return { name: `part_${count}`, shape: 'sphere', position: [0, 1.1, 0], rotation: [0, 0, 0], scale: [0.5, 0.5, 0.5], color: '#f59e0b', roughness: 0.45, metalness: 0.15 };
}

function matchesFilter(part: AssetBlueprintPart, filter: PartGroupFilter): boolean {
  if (filter === 'all') return true;
  const n = `${part.name ?? ''} ${part.parent ?? ''}`.toLowerCase();
  if (filter === 'face') return /head|eye|ear|hair|nose|mouth|blush|beak|cap|hat|antler|ahoge|bow|lily|clip/.test(n);
  if (filter === 'body') return /torso|cloth|skirt|chest|collar|bell|pack|jacket|robe|belt|choker|ribbon|sleeve|base/.test(n);
  return !/head|eye|ear|hair|nose|mouth|blush|beak|cap|hat|antler|ahoge|bow|lily|clip|torso|cloth|skirt|chest|collar|bell|pack|jacket|robe|belt|choker|ribbon|sleeve/.test(n);
}

interface AssetEditorPartsBarProps {
  parts: AssetBlueprintPart[];
  partIdx: number;
  onSelectPart: (index: number) => void;
  onAddPart: (tpl: QuickPartTemplateId) => void;
  onDuplicatePart: () => void;
  onRemovePart: () => void;
}

export function AssetEditorPartsBar({
  parts, partIdx, onSelectPart, onAddPart, onDuplicatePart, onRemovePart,
}: AssetEditorPartsBarProps) {
  const [filter, setFilter] = useState<PartGroupFilter>('all');
  const [tpl, setTpl] = useState<QuickPartTemplateId>('sphere');

  return (
    <div className="space-y-2 pt-3 border-t border-[#232a38]">
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-xs font-semibold text-slate-300">Parts ({parts.length}/48)</span>
        <div className="flex items-center gap-1">
          <select
            value={tpl} onChange={(e) => setTpl(e.target.value as QuickPartTemplateId)}
            aria-label="Part template to add"
            className="min-h-[34px] px-1.5 text-[11px] bg-[#0e1219] border border-[#283040] rounded-md text-slate-200"
          >
            <option value="sphere">Shape</option>
            <option value="eye">Eye</option>
            <option value="ear">Ear</option>
            <option value="clothes">Clothes</option>
            <option value="tail">Tail</option>
            <option value="canopy">Canopy</option>
          </select>
          <button
            type="button" onClick={() => onAddPart(tpl)} aria-label="Add part"
            className="min-h-[34px] px-2 text-xs text-amber-300 bg-[#11151d] border border-[#283040] rounded-md inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add
          </button>
          <button
            type="button" onClick={onDuplicatePart} aria-label="Duplicate selected part"
            className="min-h-[34px] px-2 text-xs text-slate-300 bg-[#11151d] border border-[#283040] rounded-md"
          >
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button" onClick={onRemovePart} disabled={parts.length <= 1} aria-label="Delete selected part"
            className="min-h-[34px] px-2 text-xs text-slate-300 hover:text-rose-400 disabled:opacity-40 bg-[#11151d] border border-[#283040] rounded-md"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="flex items-center gap-1 bg-[#0e1219] p-1 rounded-lg border border-[#232a38]">
        {([['all', 'All'], ['face', 'Head/Face'], ['body', 'Clothes'], ['limbs', 'Limbs/Prop']] as const).map(([id, label]) => (
          <button
            key={id} type="button" onClick={() => setFilter(id)}
            className={`flex-1 py-1 text-[11px] rounded font-medium whitespace-nowrap ${
              filter === id ? 'bg-[#1e2636] text-amber-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
        {parts.map((part, idx) =>
          matchesFilter(part, filter) ? (
            <button
              key={idx} type="button" onClick={() => onSelectPart(idx)}
              className={`min-h-[30px] px-2 py-0.5 text-xs rounded-md border transition-colors ${
                partIdx === idx ? 'bg-amber-500 text-slate-950 border-amber-400 font-medium' : 'bg-[#11151d] text-slate-300 border-[#232a38] hover:text-white'
              }`}
            >
              {part.name || `${part.shape} ${idx + 1}`}
            </button>
          ) : null
        )}
      </div>
    </div>
  );
}
