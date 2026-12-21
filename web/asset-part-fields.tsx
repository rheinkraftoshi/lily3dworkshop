import { AssetBlueprintPart, BlueprintPartShape, Vector3Tuple } from '../shared-contracts/scene-types';
import { DeformFields, ShapeDataFields, shapeSeed } from './part-shape-fields';

interface AssetPartFieldsProps {
  part: AssetBlueprintPart;
  jointNames: string[];
  onChange: (updated: AssetBlueprintPart) => void;
}

const SHAPES: BlueprintPartShape[] = [
  'box', 'sphere', 'cylinder', 'cone', 'torus', 'octahedron', 'dodecahedron', 'capsule',
  'lathe', 'extrude', 'tube', 'mesh',
];
const AXES = ['X', 'Y', 'Z'] as const;

export function AssetPartFields({ part, jointNames, onChange }: AssetPartFieldsProps) {
  const updateVec = (field: 'position' | 'rotation' | 'scale', idx: 0 | 1 | 2, raw: string) => {
    const val = Number.parseFloat(raw);
    if (Number.isNaN(val)) return;
    const next = [...part[field]] as Vector3Tuple;
    next[idx] = field === 'scale' ? Math.max(0.02, val) : val;
    onChange({ ...part, [field]: next });
  };

  return (
    <div className="space-y-3 pt-3 border-t border-[#232a38]">
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] text-slate-400">Part Name (Joint)</span>
          <input
            type="text" value={part.name ?? ''} placeholder="e.g. head, eyeL"
            onChange={(e) => onChange({ ...part, name: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs bg-[#0e1219] border border-[#283040] rounded-lg text-slate-100"
          />
        </label>
        <label className="space-y-1">
          <span className="text-[11px] text-slate-400">Shape</span>
          <select
            value={part.shape}
            onChange={(e) => {
              const shape = e.target.value as BlueprintPartShape;
              onChange({ ...part, ...shapeSeed(shape, part), shape });
            }}
            className="w-full px-2 py-1.5 text-xs bg-[#0e1219] border border-[#283040] rounded-lg text-slate-100 capitalize"
          >
            {SHAPES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-[11px] text-slate-400">Parent Joint (e.g. eyes/ears follow head)</span>
        <select
          value={part.parent ?? ''}
          onChange={(e) => onChange({ ...part, parent: e.target.value || undefined })}
          className="w-full px-2 py-1.5 text-xs bg-[#0e1219] border border-[#283040] rounded-lg text-slate-100"
        >
          <option value="">Root Object</option>
          {jointNames.filter((n) => n !== part.name).map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </label>

      {part.shape === 'cylinder' && (
        <label className="block space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>Top Taper Ratio</span>
            <span className="font-mono-tabular text-slate-200">{(part.taper ?? 1).toFixed(2)}</span>
          </div>
          <input
            type="range" min="0.05" max="2" step="0.05" value={part.taper ?? 1}
            onChange={(e) => onChange({ ...part, taper: Number.parseFloat(e.target.value) })}
            className="w-full accent-amber-500"
          />
        </label>
      )}

      <ShapeDataFields part={part} onChange={onChange} />

      {(['position', 'rotation', 'scale'] as const).map((field) => (
        <div key={field} className="space-y-1">
          <span className="text-[11px] text-slate-400 capitalize">{field}</span>
          <div className="grid grid-cols-3 gap-1.5">
            {AXES.map((axis, idx) => (
              <label key={axis} className="flex items-center gap-1 px-2 py-1 bg-[#0e1219] border border-[#283040] rounded-md">
                <span className="text-[10px] text-slate-400">{axis}</span>
                <input
                  type="number" step="0.05"
                  value={Number(part[field][idx].toFixed(2))}
                  onChange={(e) => updateVec(field, idx as 0 | 1 | 2, e.target.value)}
                  className="w-full min-w-0 bg-transparent text-xs text-slate-100 font-mono-tabular focus:outline-none"
                />
              </label>
            ))}
          </div>
        </div>
      ))}

      <DeformFields part={part} onChange={onChange} />

      <div className="flex items-center justify-between gap-3 pt-1">
        <label className="flex items-center gap-2 text-xs text-slate-300">
          <input
            type="color" value={part.color}
            onChange={(e) => onChange({ ...part, color: e.target.value })}
            className="w-7 h-6 rounded border border-[#283040] bg-transparent cursor-pointer"
          />
          <span>Base Color</span>
        </label>
        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
          <input
            type="checkbox" checked={Boolean(part.tintable)}
            onChange={(e) => onChange({ ...part, tintable: e.target.checked })}
            className="w-4 h-4 accent-amber-500"
          />
          <span>Tintable</span>
        </label>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <label className="space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>Rough</span><span className="font-mono-tabular">{part.roughness.toFixed(2)}</span>
          </div>
          <input
            type="range" min="0.05" max="1" step="0.05" value={part.roughness}
            onChange={(e) => onChange({ ...part, roughness: Number.parseFloat(e.target.value) })}
            className="w-full accent-amber-500"
          />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>Metal</span><span className="font-mono-tabular">{part.metalness.toFixed(2)}</span>
          </div>
          <input
            type="range" min="0" max="1" step="0.05" value={part.metalness}
            onChange={(e) => onChange({ ...part, metalness: Number.parseFloat(e.target.value) })}
            className="w-full accent-amber-500"
          />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>Opacity</span><span className="font-mono-tabular">{(part.opacity ?? 1).toFixed(2)}</span>
          </div>
          <input
            type="range" min="0.1" max="1" step="0.05" value={part.opacity ?? 1}
            onChange={(e) => onChange({ ...part, opacity: Number.parseFloat(e.target.value) })}
            className="w-full accent-amber-500"
          />
        </label>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <label className="flex items-center gap-1.5 text-xs text-slate-300 shrink-0">
          <input
            type="color" value={part.emissive ?? '#000000'}
            onChange={(e) => onChange({ ...part, emissive: e.target.value, emissiveIntensity: part.emissiveIntensity ?? 0.6 })}
            className="w-7 h-6 rounded border border-[#283040] bg-transparent cursor-pointer"
          />
          <span>Glow</span>
        </label>
        <input
          type="range" min="0" max="3" step="0.1" value={part.emissiveIntensity ?? 0}
          onChange={(e) => onChange({ ...part, emissive: part.emissive ?? part.color, emissiveIntensity: Number.parseFloat(e.target.value) })}
          aria-label="Emissive glow intensity"
          className="flex-1 accent-amber-500"
        />
        <span className="text-[11px] font-mono-tabular text-slate-400 w-7 text-right">
          {(part.emissiveIntensity ?? 0).toFixed(1)}
        </span>
      </div>
    </div>
  );
}
