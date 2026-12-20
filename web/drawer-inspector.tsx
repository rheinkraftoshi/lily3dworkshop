import { Film, Wrench } from 'lucide-react';
import { SceneObjectSpec, Vector3Tuple, VrmMaterialSlot } from '../shared-contracts/scene-types';
import { InspectorMaterialPhysics } from './inspector-material-physics';
import { InspectorVrmExpressions } from './inspector-vrm-expressions';
import { InspectorVrmMaterials } from './inspector-vrm-materials';

interface DrawerInspectorProps {
  object: SceneObjectSpec | null;
  vrmMaterials?: VrmMaterialSlot[];
  onUpdateObject: (updated: SceneObjectSpec) => void;
  onOpenAnimate?: () => void;
  onCustomizeObject?: (object: SceneObjectSpec) => void;
}

const AXES = ['X', 'Y', 'Z'] as const;

export function DrawerInspector({
  object,
  vrmMaterials = [],
  onUpdateObject,
  onOpenAnimate,
  onCustomizeObject,
}: DrawerInspectorProps) {
  if (!object) {
    return (
      <div className="py-10 text-center space-y-2">
        <p className="text-sm font-medium text-slate-200">No Object Selected</p>
        <p className="text-xs text-slate-400">
          Click any mesh in the 3D viewport or select an item from Hierarchy.
        </p>
      </div>
    );
  }

  const updateVectorField = (
    field: 'position' | 'rotation' | 'scale',
    index: 0 | 1 | 2,
    raw: string
  ) => {
    const val = Number.parseFloat(raw);
    if (Number.isNaN(val)) return;
    const nextTuple = [...object[field]] as Vector3Tuple;
    nextTuple[index] = field === 'scale' ? Math.max(0.05, val) : val;
    onUpdateObject({ ...object, [field]: nextTuple });
  };

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <label className="block text-xs font-semibold text-slate-400">Object Name</label>
        <input
          type="text"
          value={object.name}
          onChange={(e) => onUpdateObject({ ...object, name: e.target.value })}
          className="w-full px-3 py-1.5 text-sm bg-[#0e1219] border border-[#283040] rounded-lg text-slate-100 focus:outline-none focus:border-amber-400"
        />
      </section>

      <section className="space-y-3 pt-4 border-t border-[#232a38]">
        <h3 className="text-xs font-semibold text-slate-400">Transform</h3>
        {(['position', 'rotation', 'scale'] as const).map((field) => (
          <div key={field} className="space-y-1">
            <div className="text-xs text-slate-300 capitalize">{field}</div>
            <div className="grid grid-cols-3 gap-1.5">
              {AXES.map((axis, idx) => (
                <label
                  key={axis}
                  className="flex items-center gap-1 px-2 py-1 bg-[#0e1219] border border-[#283040] rounded-md"
                >
                  <span className="text-[11px] font-medium text-slate-400">{axis}</span>
                  <input
                    type="number"
                    step={field === 'scale' ? '0.1' : '0.05'}
                    value={Number(object[field][idx].toFixed(2))}
                    onChange={(e) => updateVectorField(field, idx as 0 | 1 | 2, e.target.value)}
                    className="w-full min-w-0 bg-transparent text-xs text-slate-100 font-mono-tabular focus:outline-none"
                  />
                </label>
              ))}
            </div>
          </div>
        ))}
      </section>

      <div className="flex gap-2">
        {onOpenAnimate && (
          <button
            type="button"
            onClick={onOpenAnimate}
            className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-300 bg-[#11151d] hover:bg-[#1e2534] border border-[#283040] rounded-lg"
          >
            <Film className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Animate</span>
          </button>
        )}
        {object.kind !== 'imported-glb' && onCustomizeObject && (
          <button
            type="button"
            onClick={() => onCustomizeObject(object)}
            className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#11151d] hover:bg-[#1e2534] border border-[#283040] rounded-lg"
          >
            <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit Parts</span>
          </button>
        )}
      </div>

      <InspectorMaterialPhysics object={object} onUpdateObject={onUpdateObject} />
      <InspectorVrmMaterials object={object} slots={vrmMaterials} onUpdateObject={onUpdateObject} />
      <InspectorVrmExpressions object={object} onUpdateObject={onUpdateObject} />
    </div>
  );
}
