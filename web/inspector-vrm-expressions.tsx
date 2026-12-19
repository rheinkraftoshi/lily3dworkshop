import { Sparkles } from 'lucide-react';
import { SceneObjectSpec } from '../shared-contracts/scene-types';

interface InspectorVrmExpressionsProps {
  object: SceneObjectSpec;
  onUpdateObject: (updated: SceneObjectSpec) => void;
}

// Standard VRM expression names. A model only reacts to the ones it defines; the rest are ignored.
const EXPRESSION_GROUPS: Array<{ label: string; names: string[] }> = [
  { label: 'Emotions', names: ['happy', 'angry', 'sad', 'relaxed', 'surprised'] },
  { label: 'Eyes', names: ['blink', 'blinkLeft', 'blinkRight'] },
  { label: 'Mouth', names: ['aa', 'ih', 'ou', 'ee', 'oh'] },
];

export function InspectorVrmExpressions({ object, onUpdateObject }: InspectorVrmExpressionsProps) {
  if (object.kind !== 'imported-glb') return null;

  const weights = object.vrmExpressions ?? {};
  const setWeight = (name: string, value: number) => {
    onUpdateObject({ ...object, vrmExpressions: { ...weights, [name]: value } });
  };
  const resetAll = () => {
    const cleared: Record<string, number> = {};
    for (const name of Object.keys(weights)) cleared[name] = 0;
    onUpdateObject({ ...object, vrmExpressions: cleared });
  };

  return (
    <div className="space-y-4 pt-4 border-t border-[#232a38]">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>VRM Expressions</span>
        </h3>
        <button
          type="button"
          onClick={resetAll}
          className="px-2 py-1 text-[10px] font-medium rounded bg-[#181e29] text-slate-300 hover:bg-[#222a3a] border border-[#2d3648]"
        >
          Reset
        </button>
      </div>

      {EXPRESSION_GROUPS.map((group) => (
        <div key={group.label} className="space-y-2">
          <div className="text-[11px] font-medium text-slate-400">{group.label}</div>
          {group.names.map((name) => {
            const value = weights[name] ?? 0;
            return (
              <label key={name} className="flex items-center gap-2 text-[11px] text-slate-300">
                <span className="w-20 shrink-0">{name}</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={value}
                  onChange={(e) => setWeight(name, Number.parseFloat(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <span className="w-9 text-right font-mono text-slate-200">{Math.round(value * 100)}%</span>
              </label>
            );
          })}
        </div>
      ))}

      <div className="text-[11px] text-slate-500 bg-[#0d1017] p-2.5 rounded-lg border border-[#232a38]">
        These only affect imported VRM models, and only the expressions the model defines.
      </div>
    </div>
  );
}
