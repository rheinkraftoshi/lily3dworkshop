import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { OBJECT_PRESET_CATALOG } from '../project-store/preset-catalog';
import {
  CustomAssetDefinition,
  PresetCategory,
  PrimitiveKind,
} from '../shared-contracts/scene-types';

type CatalogFilter = 'all' | PresetCategory | 'ai-library';

const CATEGORY_TABS: Array<{ id: CatalogFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'ai-library', label: 'AI Library' },
  { id: 'people', label: 'People' },
  { id: 'animals', label: 'Animals' },
  { id: 'nature', label: 'Nature' },
  { id: 'landscape', label: 'Landscape' },
  { id: 'scene-setting', label: 'Scene' },
  { id: 'primitives', label: 'Basic' },
];

interface CatalogBrowserProps {
  customAssets: CustomAssetDefinition[];
  onAddPrimitive: (kind: PrimitiveKind) => void;
  onAddCustomAsset: (asset: CustomAssetDefinition) => void;
  onEditCustomAsset: (assetId: string | null) => void;
  onDeleteCustomAsset: (assetId: string) => void;
}

export function CatalogBrowser({
  customAssets,
  onAddPrimitive,
  onAddCustomAsset,
  onEditCustomAsset,
  onDeleteCustomAsset,
}: CatalogBrowserProps) {
  const [category, setCategory] = useState<CatalogFilter>('all');

  const visiblePresets =
    category === 'ai-library'
      ? []
      : category === 'all'
        ? OBJECT_PRESET_CATALOG
        : OBJECT_PRESET_CATALOG.filter((item) => item.category === category);

  const visibleCustomAssets =
    category === 'ai-library' || category === 'all' ? customAssets : [];

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-slate-400">Asset Library</h3>
        {customAssets.length > 0 && (
          <span className="text-xs text-slate-400 font-mono-tabular">
            {customAssets.length} stored
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-1 p-1 bg-[#0e1219] border border-[#232a38] rounded-lg">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCategory(tab.id)}
            className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              category === tab.id ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {category === 'ai-library' && customAssets.length === 0 ? (
        <div className="p-3 text-xs text-slate-400 border border-dashed border-[#283040] rounded-lg space-y-2 leading-relaxed">
          <p>
            No stored custom assets yet. Use the Asset Editor or MCP{' '}
            <span className="font-mono text-slate-200">build_custom_asset</span>.
          </p>
          <button
            type="button"
            onClick={() => onEditCustomAsset(null)}
            className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Create Custom Asset
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {visibleCustomAssets.map((asset) => (
            <div
              key={asset.id}
              className="flex items-center gap-1 px-2.5 py-1.5 min-h-[44px] bg-[#11151d] border border-[#232a38] hover:border-[#333d52] rounded-lg"
            >
              <button
                type="button"
                title={asset.description}
                onClick={() => onAddCustomAsset(asset)}
                className="flex-1 min-w-0 flex items-center gap-2 text-left"
              >
                <Plus className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-100 truncate">{asset.name}</div>
                  <div className="text-[11px] text-slate-400 capitalize truncate">
                    {asset.parts.length} parts · {asset.category.replace('-', ' ')}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onEditCustomAsset(asset.id)}
                aria-label={`Edit ${asset.name} in Asset Editor`}
                className="p-2 text-slate-400 hover:text-amber-300 shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteCustomAsset(asset.id)}
                aria-label={`Remove ${asset.name} from library`}
                className="p-2 text-slate-400 hover:text-rose-400 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}

          {visiblePresets.length > 0 && (
            <div className="grid grid-cols-2 gap-1.5">
              {visiblePresets.map((item) => (
                <button
                  key={item.kind}
                  type="button"
                  title={item.description}
                  onClick={() => onAddPrimitive(item.kind)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[42px] text-xs font-medium text-slate-200 bg-[#11151d] hover:bg-[#1e2534] border border-[#232a38] rounded-lg transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
