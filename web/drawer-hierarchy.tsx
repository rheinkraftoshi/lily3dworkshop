import { Copy, Eye, EyeOff, Trash2 } from 'lucide-react';
import { SceneObjectSpec } from '../shared-contracts/scene-types';

interface DrawerHierarchyProps {
  objects: SceneObjectSpec[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export function DrawerHierarchy({
  objects,
  selectedId,
  onSelect,
  onToggleVisible,
  onDuplicate,
  onDelete,
}: DrawerHierarchyProps) {
  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-slate-400">Scene Objects</h3>
        <span className="text-xs text-slate-400 font-mono-tabular">{objects.length}</span>
      </div>

      {objects.length === 0 ? (
        <div className="py-6 px-3 text-center text-xs text-slate-400 border border-dashed border-[#283040] rounded-lg">
          No objects in scene. Switch to Catalog to spawn assets.
        </div>
      ) : (
        <div className="space-y-1.5">
          {objects.map((obj) => {
            const selected = obj.id === selectedId;
            return (
              <div
                key={obj.id}
                className={`flex items-center gap-1.5 px-2.5 py-2 min-h-[46px] rounded-lg border transition-colors ${
                  selected
                    ? 'bg-[#1d2433] border-amber-500/60'
                    : 'bg-[#11151d] border-[#232a38] hover:border-[#333d52]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(obj.id)}
                  className="flex-1 text-left min-w-0"
                >
                  <div className="text-sm font-medium text-slate-100 truncate">{obj.name}</div>
                  <div className="text-xs text-slate-400 capitalize truncate">
                    {obj.kind.replace(/-/g, ' ')} · {obj.physics.bodyType}{obj.animation?.enabled ? ' · Anim' : ''}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleVisible(obj.id)}
                  aria-label={obj.visible ? `Hide ${obj.name}` : `Show ${obj.name}`}
                  className="p-2 text-slate-400 hover:text-slate-100 shrink-0"
                >
                  {obj.visible ? <Eye className="w-3.5 h-3.5" aria-hidden="true" /> : <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicate(obj.id)}
                  aria-label={`Duplicate ${obj.name}`}
                  className="p-2 text-slate-400 hover:text-slate-100 shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(obj.id)}
                  aria-label={`Delete ${obj.name}`}
                  className="p-2 text-slate-400 hover:text-rose-400 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
