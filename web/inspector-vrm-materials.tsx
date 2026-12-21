import { Palette } from 'lucide-react';
import { SceneObjectSpec, VrmMaterialSlot } from '../shared-contracts/scene-types';

interface InspectorVrmMaterialsProps {
  object: SceneObjectSpec;
  slots: VrmMaterialSlot[];
  onUpdateObject: (updated: SceneObjectSpec) => void;
}

export function InspectorVrmMaterials({ object, slots, onUpdateObject }: InspectorVrmMaterialsProps) {
  if (object.kind !== 'imported-glb' || slots.length === 0) return null;

  const overrides = object.vrmMaterialColors ?? {};
  const setColor = (name: string, hex: string) => {
    onUpdateObject({ ...object, vrmMaterialColors: { ...overrides, [name]: hex } });
  };
  const resetColor = (name: string) => {
    const rest = Object.fromEntries(Object.entries(overrides).filter(([key]) => key !== name));
    onUpdateObject({ ...object, vrmMaterialColors: rest });
  };

  return (
    <div className="space-y-3 pt-4 border-t border-[#232a38]">
      <h3 className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
        <Palette className="w-3.5 h-3.5" />
        <span>VRM Material Colors</span>
      </h3>

      <div className="space-y-2">
        {slots.map((slot) => {
          const tinted = overrides[slot.name] !== undefined;
          return (
            <div key={slot.name} className="flex items-center gap-2 text-[11px] text-slate-300">
              <input
                type="color"
                aria-label={`Color for ${slot.name}`}
                value={overrides[slot.name] ?? slot.color}
                onChange={(e) => setColor(slot.name, e.target.value)}
                className="w-8 h-8 shrink-0 p-0 bg-transparent border border-[#283040] rounded cursor-pointer"
              />
              <span className="flex-1 min-w-0 truncate" title={slot.name}>{slot.name}</span>
              {tinted && (
                <button
                  type="button"
                  onClick={() => resetColor(slot.name)}
                  className="px-2 py-1 text-[10px] font-medium rounded bg-[#181e29] text-slate-300 hover:bg-[#222a3a] border border-[#2d3648]"
                >
                  Reset
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="text-[11px] text-slate-500 bg-[#0d1017] p-2.5 rounded-lg border border-[#232a38] space-y-1">
        <p>A tint multiplies the material&apos;s texture, so it works best on light or flat-colored parts such as clothes. Textured parts like hair and skin shift hue instead of being replaced.</p>
        <p>Export VRM keeps the model&apos;s original author and license information.</p>
      </div>
    </div>
  );
}
