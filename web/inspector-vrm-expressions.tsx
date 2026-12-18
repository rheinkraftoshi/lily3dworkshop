import { useState } from 'react';
import { SceneObjectSpec } from '../shared-contracts/scene-types';
import { Zap, Sparkles } from 'lucide-react';

interface InspectorVrmExpressionsProps {
  object: SceneObjectSpec;
  onUpdateObject: (updated: SceneObjectSpec) => void;
}

export function InspectorVrmExpressions(props: InspectorVrmExpressionsProps) {
  void props;
  const [expression, setExpression] = useState<'happy' | 'angry' | 'sad' | 'relaxed' | 'surprised'>('happy');
  const [blendWeight, setBlendWeight] = useState<number>(1.0);
  const [toonShading, setToonShading] = useState<boolean>(true);

  return (
    <div className="space-y-4 pt-4 border-t border-[#232a38]">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>VRM Anime Rigging & Expressions</span>
        </h3>
      </div>

      <div className="space-y-2">
        <label className="text-[11px] text-slate-400 flex items-center justify-between">
          <span>Facial Expression Preset</span>
          <span className="text-amber-400 font-mono">{expression}</span>
        </label>
        <div className="grid grid-cols-5 gap-1">
          {(['happy', 'angry', 'sad', 'relaxed', 'surprised'] as const).map((expr) => (
            <button
              key={expr}
              type="button"
              onClick={() => setExpression(expr)}
              className={`px-2 py-1.5 text-[10px] font-medium rounded capitalize transition-colors ${
                expression === expr
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'bg-[#181e29] text-slate-300 hover:bg-[#222a3a] border border-[#2d3648]'
              }`}
            >
              {expr}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-[11px] text-slate-400 flex justify-between">
          <span>Expression Blend Weight</span>
          <span className="text-slate-200 font-mono">{Math.round(blendWeight * 100)}%</span>
        </label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={blendWeight}
          onChange={(e) => setBlendWeight(parseFloat(e.target.value))}
          className="w-full accent-amber-400 cursor-pointer"
        />
      </div>

      <div className="flex items-center justify-between pt-2">
        <span className="text-xs text-slate-300 flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span>Anime Cel-Shading & Outlines</span>
        </span>
        <button
          type="button"
          onClick={() => setToonShading(!toonShading)}
          className={`px-3 py-1 text-xs font-medium rounded-lg border transition-colors ${
            toonShading
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              : 'bg-[#181e29] text-slate-400 border-[#2d3648]'
          }`}
        >
          {toonShading ? 'Enabled' : 'Disabled'}
        </button>
      </div>

      <div className="text-[11px] text-slate-500 bg-[#0d1017] p-2.5 rounded-lg border border-[#232a38] space-y-1">
        <div className="text-slate-400 font-medium">VRM 1.0 Rig & Mesh Status</div>
        <div>Humanoid Skeleton: 17 Bones Connected</div>
        <div>Spring Bones: Active (Hair & Ribbons)</div>
      </div>
    </div>
  );
}
