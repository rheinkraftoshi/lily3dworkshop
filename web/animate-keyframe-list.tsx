import { useState } from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';
import {
  AnimationInterpolation,
  AnimationKeyframe,
  AnimationTargetProperty,
  ObjectAnimationSpec,
  Vector3Tuple,
} from '../shared-contracts/scene-types';

interface AnimateKeyframeListProps {
  animation: ObjectAnimationSpec;
  currentTime: number;
  partNames: string[];
  onSeekTime: (seconds: number) => void;
  onUpdateAnimation: (next: ObjectAnimationSpec) => void;
}

const AXES = ['X', 'Y', 'Z'] as const;

export function AnimateKeyframeList({
  animation,
  currentTime,
  partNames,
  onSeekTime,
  onUpdateAnimation,
}: AnimateKeyframeListProps) {
  const [targetPart, setTargetPart] = useState<string>('');
  const [property, setProperty] = useState<AnimationTargetProperty>('rotation');
  const [interpolation, setInterpolation] = useState<AnimationInterpolation>('smooth');
  const [vec, setVec] = useState<Vector3Tuple>([0, 0.5, 0]);

  const sorted = [...animation.keyframes].sort((a, b) => a.time - b.time);

  const handleAddKeyframe = () => {
    const t = Number(Math.max(0, Math.min(animation.duration, currentTime)).toFixed(2));
    const entry: AnimationKeyframe = {
      id: `kf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      time: t,
      targetPart: targetPart || undefined,
      property,
      value: [...vec] as Vector3Tuple,
      interpolation,
    };
    const filtered = animation.keyframes.filter(
      (k) => !(Math.abs(k.time - t) < 0.01 && (k.targetPart || '') === targetPart && k.property === property)
    );
    onUpdateAnimation({
      ...animation,
      enabled: true,
      preset: 'custom',
      keyframes: [...filtered, entry],
    });
  };

  return (
    <div className="space-y-3 pt-3 border-t border-[#232a38]">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-300">Keyframe Authoring</span>
        <span className="text-[11px] text-slate-400 font-mono-tabular">t = {currentTime.toFixed(2)}s</span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] text-slate-400">Joint / Part</span>
          <select
            value={targetPart}
            onChange={(e) => setTargetPart(e.target.value)}
            className="w-full px-2 py-1.5 text-xs bg-[#0e1219] border border-[#283040] rounded-lg text-slate-100"
          >
            <option value="">Whole Object</option>
            {partNames.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[11px] text-slate-400">Property</span>
          <select
            value={property}
            onChange={(e) => {
              const p = e.target.value as AnimationTargetProperty;
              setProperty(p);
              setVec(p === 'scale' ? [1, 1, 1] : [0, 0, 0]);
            }}
            className="w-full px-2 py-1.5 text-xs bg-[#0e1219] border border-[#283040] rounded-lg text-slate-100"
          >
            <option value="position">Position Offset</option>
            <option value="rotation">Rotation (rad)</option>
            <option value="scale">Scale Mult</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {AXES.map((axis, idx) => (
          <label key={axis} className="flex items-center gap-1 px-2 py-1 bg-[#0e1219] border border-[#283040] rounded-md">
            <span className="text-[10px] text-slate-400">{axis}</span>
            <input
              type="number" step="0.1"
              value={vec[idx]}
              onChange={(e) => {
                const v = Number.parseFloat(e.target.value);
                if (Number.isNaN(v)) return;
                const next = [...vec] as Vector3Tuple;
                next[idx] = v;
                setVec(next);
              }}
              className="w-full min-w-0 bg-transparent text-xs text-slate-100 font-mono-tabular focus:outline-none"
            />
          </label>
        ))}
      </div>

      <div className="flex gap-2">
        <select
          value={interpolation}
          onChange={(e) => setInterpolation(e.target.value as AnimationInterpolation)}
          aria-label="Keyframe interpolation curve"
          className="px-2 py-1.5 text-xs bg-[#0e1219] border border-[#283040] rounded-lg text-slate-200"
        >
          <option value="smooth">Smooth</option>
          <option value="linear">Linear</option>
          <option value="step">Step</option>
        </select>
        <button
          type="button"
          onClick={handleAddKeyframe}
          className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add Key at {currentTime.toFixed(2)}s</span>
        </button>
      </div>

      {sorted.length === 0 ? (
        <p className="text-xs text-slate-400">
          Scrub the timeline and add 2 or more keys to interpolate motion.
        </p>
      ) : (
        <div className="space-y-1.5 max-h-40 overflow-y-auto">
          {sorted.map((kf) => (
            <div key={kf.id} className="flex items-center gap-2 px-2.5 py-1.5 bg-[#11151d] border border-[#232a38] rounded-lg text-xs">
              <button
                type="button"
                onClick={() => {
                  onSeekTime(kf.time);
                  setTargetPart(kf.targetPart ?? '');
                  setProperty(kf.property);
                  setVec([...kf.value] as Vector3Tuple);
                }}
                className="flex-1 min-w-0 text-left truncate text-slate-200 hover:text-amber-300"
              >
                <span className="font-mono-tabular text-amber-400">{kf.time.toFixed(2)}s</span>
                {' · '}
                <span>{kf.targetPart || 'Object'}.{kf.property}</span>
                {' · '}
                <span className="font-mono-tabular text-slate-400">[{kf.value.map((n) => n.toFixed(1)).join(', ')}]</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const t = Number(Math.max(0, Math.min(animation.duration, currentTime)).toFixed(2));
                  const copy: AnimationKeyframe = {
                    ...kf, id: `kf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`, time: t,
                  };
                  onUpdateAnimation({ ...animation, keyframes: [...animation.keyframes, copy] });
                }}
                aria-label="Duplicate keyframe to current time"
                className="p-1 text-slate-400 hover:text-amber-300"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateAnimation({
                    ...animation,
                    keyframes: animation.keyframes.filter((item) => item.id !== kf.id),
                  })
                }
                aria-label="Delete keyframe"
                className="p-1 text-slate-400 hover:text-rose-400"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
