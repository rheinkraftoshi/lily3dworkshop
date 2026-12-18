import { MATERIAL_PRESETS } from '../project-store/default-studio-scene';
import { MaterialPreset, SceneObjectSpec } from '../shared-contracts/scene-types';

interface InspectorMaterialPhysicsProps {
  object: SceneObjectSpec;
  onUpdateObject: (updated: SceneObjectSpec) => void;
}

const PRESET_LIST: Array<{ id: MaterialPreset; label: string }> = [
  { id: 'brushed-gold', label: 'Brushed Gold' },
  { id: 'anodized-slate', label: 'Anodized Slate' },
  { id: 'matte-ceramic', label: 'Matte Ceramic' },
  { id: 'cobalt-enamel', label: 'Cobalt Enamel' },
  { id: 'frosted-glass', label: 'Frosted Glass' },
];

export function InspectorMaterialPhysics({
  object,
  onUpdateObject,
}: InspectorMaterialPhysicsProps) {
  return (
    <>
      <section className="space-y-3 pt-4 border-t border-[#232a38]">
        <h3 className="text-xs font-semibold text-slate-400">Material</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {PRESET_LIST.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                onUpdateObject({
                  ...object,
                  material: { ...MATERIAL_PRESETS[item.id], preset: item.id },
                })
              }
              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border text-left transition-colors ${
                object.material.preset === item.id
                  ? 'bg-[#1d2433] border-amber-500/70 text-amber-300'
                  : 'bg-[#11151d] border-[#232a38] text-slate-300 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-slate-300">Base Color</span>
          <input
            type="color"
            value={object.material.color}
            onChange={(e) =>
              onUpdateObject({
                ...object,
                material: { ...object.material, preset: 'custom', color: e.target.value },
              })
            }
            className="w-9 h-7 rounded border border-[#283040] bg-transparent cursor-pointer"
          />
        </div>

        {(
          [
            { key: 'roughness', label: 'Roughness', min: 0.05, max: 1 },
            { key: 'metalness', label: 'Metalness', min: 0, max: 1 },
            { key: 'opacity', label: 'Opacity', min: 0.15, max: 1 },
          ] as const
        ).map((slider) => (
          <label key={slider.key} className="block space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300">{slider.label}</span>
              <span className="text-slate-400 font-mono-tabular">
                {object.material[slider.key].toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={slider.min}
              max={slider.max}
              step="0.02"
              value={object.material[slider.key]}
              onChange={(e) =>
                onUpdateObject({
                  ...object,
                  material: {
                    ...object.material,
                    preset: 'custom',
                    [slider.key]: Number.parseFloat(e.target.value),
                  },
                })
              }
              className="w-full accent-amber-500"
            />
          </label>
        ))}
      </section>

      <section className="space-y-3 pt-4 border-t border-[#232a38]">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-400">Rigid Body Physics</h3>
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={object.physics.enabled}
              onChange={(e) =>
                onUpdateObject({
                  ...object,
                  physics: { ...object.physics, enabled: e.target.checked },
                })
              }
              className="accent-amber-500"
            />
            <span>Active</span>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(['dynamic', 'static'] as const).map((bodyType) => (
            <button
              key={bodyType}
              type="button"
              onClick={() =>
                onUpdateObject({
                  ...object,
                  physics: { ...object.physics, bodyType },
                })
              }
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border capitalize ${
                object.physics.bodyType === bodyType
                  ? 'bg-[#1d2433] border-amber-500/70 text-amber-300'
                  : 'bg-[#11151d] border-[#232a38] text-slate-300'
              }`}
            >
              {bodyType}
            </button>
          ))}
        </div>

        <label className="block space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-300">Bounciness</span>
            <span className="text-slate-400 font-mono-tabular">
              {object.physics.restitution.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="0.95"
            step="0.05"
            value={object.physics.restitution}
            onChange={(e) =>
              onUpdateObject({
                ...object,
                physics: { ...object.physics, restitution: Number.parseFloat(e.target.value) },
              })
            }
            className="w-full accent-amber-500"
          />
        </label>
      </section>
    </>
  );
}
