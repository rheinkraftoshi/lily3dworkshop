import { Pause, Play, RotateCcw, Save, Sparkles } from 'lucide-react';
import {
  AnimationLoopMode, AnimationPreset, ObjectAnimationSpec, SceneObjectSpec,
} from '../shared-contracts/scene-types';
import { AnimateKeyframeList } from './animate-keyframe-list';

interface PanelAnimateEditorProps {
  object: SceneObjectSpec | null;
  partNames: string[];
  embeddedClipNames: string[];
  playing: boolean;
  currentTime: number;
  onTogglePlaying: () => void;
  onSeekTime: (seconds: number) => void;
  onUpdateAnimation: (objectId: string, animation: ObjectAnimationSpec) => void;
  onBakePreset?: (object: SceneObjectSpec) => void;
  onSaveDefaultToCustomAsset?: (assetId: string, animation: ObjectAnimationSpec) => void;
}

const DEFAULT_ANIM: ObjectAnimationSpec = {
  enabled: false, preset: 'none', duration: 2.4, loop: 'repeat', speed: 1, keyframes: [],
};

const PRESETS: Array<{ id: AnimationPreset; label: string }> = [
  { id: 'none', label: 'Static' }, { id: 'idle-bob', label: 'Idle Bob' },
  { id: 'anime-idle', label: 'Anime Idle' }, { id: 'chibi-hop', label: 'Chibi Hop' },
  { id: 'wave-hi', label: 'Wave Hi' }, { id: 'blink-talk', label: 'Blink & Talk' },
  { id: 'tail-wag', label: 'Tail Wag' }, { id: 'walk-cycle', label: 'Walk Cycle' },
  { id: 'sway', label: 'Wind Sway' }, { id: 'bounce', label: 'Bounce' },
  { id: 'spin', label: 'Spin' }, { id: 'custom', label: 'Keyframes' },
];

export function PanelAnimateEditor({
  object, partNames, embeddedClipNames, playing, currentTime,
  onTogglePlaying, onSeekTime, onUpdateAnimation, onBakePreset, onSaveDefaultToCustomAsset,
}: PanelAnimateEditorProps) {
  const anim = object?.animation ?? DEFAULT_ANIM;
  const maxDur = Math.max(0.5, anim.duration || 2.4);
  const patchAnim = (patch: Partial<ObjectAnimationSpec>) => {
    if (object) onUpdateAnimation(object.id, { ...anim, ...patch });
  };
  const canBake = Boolean(object && onBakePreset && anim.enabled && anim.preset !== 'none' && anim.preset !== 'custom' && anim.preset !== 'embedded');

  return (
    <div className="space-y-4">
      <section className="space-y-2.5 p-3 bg-[#11151d] border border-[#232a38] rounded-xl">
        <div className="flex items-center gap-2">
          <button
            type="button" onClick={onTogglePlaying}
            className={`flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              playing ? 'bg-amber-500 text-slate-950' : 'bg-[#1e2534] text-slate-100 hover:bg-[#273145]'
            }`}
          >
            {playing ? <Pause className="w-3.5 h-3.5" aria-hidden="true" /> : <Play className="w-3.5 h-3.5" aria-hidden="true" />}
            <span>{playing ? 'Pause Scene' : 'Play Animation'}</span>
          </button>
          <button
            type="button" onClick={() => onSeekTime(0)} aria-label="Reset timeline to start"
            className="min-w-[42px] min-h-[42px] inline-flex items-center justify-center text-slate-300 bg-[#171d29] hover:bg-[#222a3a] border border-[#283040] rounded-lg"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
            <span>Timeline</span>
            <span>{currentTime.toFixed(2)}s / {maxDur.toFixed(2)}s</span>
          </div>
          <input
            type="range" min="0" max={maxDur} step="0.05" value={Math.min(maxDur, currentTime)}
            onChange={(e) => onSeekTime(Number.parseFloat(e.target.value))}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </div>
      </section>

      {!object ? (
        <div className="py-8 text-center space-y-1.5">
          <p className="text-sm font-medium text-slate-200">Select an Object to Animate</p>
          <p className="text-xs text-slate-400">Tap any anime figure, chibi, cat, tree, custom asset, or GLB.</p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-200 truncate">{object.name}</span>
            <span className="font-mono-tabular shrink-0">{partNames.length} joints</span>
          </div>

          <section className="space-y-2">
            <span className="text-xs font-semibold text-slate-400">Motion Preset</span>
            <div className="grid grid-cols-2 gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.id} type="button"
                  onClick={() => patchAnim({ preset: p.id, enabled: p.id !== 'none' })}
                  className={`min-h-[36px] px-2 py-1 text-xs font-medium rounded-lg border whitespace-nowrap transition-colors ${
                    anim.preset === p.id ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-[#11151d] text-slate-300 border-[#232a38] hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
              {embeddedClipNames.length > 0 && (
                <button
                  type="button"
                  onClick={() => patchAnim({ preset: 'embedded', enabled: true, clipName: anim.clipName || embeddedClipNames[0] })}
                  className={`min-h-[36px] px-2 py-1 text-xs font-medium rounded-lg border transition-colors ${
                    anim.preset === 'embedded' ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-[#11151d] text-slate-300 border-[#232a38] hover:text-white'
                  }`}
                >
                  GLB Clip
                </button>
              )}
            </div>
            {canBake && (
              <button
                type="button" onClick={() => onBakePreset!(object)}
                className="w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-300 bg-[#11151d] hover:bg-[#1e2534] border border-[#283040] rounded-lg"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Bake Preset to Keyframes</span>
              </button>
            )}
          </section>

          {anim.preset === 'embedded' && embeddedClipNames.length > 0 && (
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Embedded GLB Clip</span>
              <select
                value={anim.clipName ?? embeddedClipNames[0]}
                onChange={(e) => patchAnim({ clipName: e.target.value, enabled: true })}
                className="w-full px-2.5 py-1.5 text-xs bg-[#0e1219] border border-[#283040] rounded-lg text-slate-100"
              >
                {embeddedClipNames.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
          )}

          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1">
              <span className="text-[11px] text-slate-400">Duration</span>
              <input
                type="number" min="0.2" max="20" step="0.2" value={anim.duration}
                onChange={(e) => patchAnim({ duration: Math.max(0.2, Number.parseFloat(e.target.value) || 2) })}
                className="w-full px-2 py-1 text-xs bg-[#0e1219] border border-[#283040] rounded-md text-slate-100 font-mono-tabular"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-slate-400">Speed</span>
              <input
                type="number" min="0.1" max="4" step="0.25" value={anim.speed}
                onChange={(e) => patchAnim({ speed: Math.max(0.1, Number.parseFloat(e.target.value) || 1) })}
                className="w-full px-2 py-1 text-xs bg-[#0e1219] border border-[#283040] rounded-md text-slate-100 font-mono-tabular"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-slate-400">Loop</span>
              <select
                value={anim.loop}
                onChange={(e) => patchAnim({ loop: e.target.value as AnimationLoopMode })}
                className="w-full px-1.5 py-1 text-xs bg-[#0e1219] border border-[#283040] rounded-md text-slate-100"
              >
                <option value="repeat">Repeat</option><option value="once">Once</option><option value="pingpong">PingPong</option>
              </select>
            </label>
          </div>
          <div className="flex items-center gap-1">
            {[0.5, 1, 1.5, 2].map((spd) => (
              <button
                key={spd} type="button" onClick={() => patchAnim({ speed: spd })}
                className={`flex-1 py-1 text-[11px] font-mono-tabular rounded border ${
                  Math.abs(anim.speed - spd) < 0.01 ? 'bg-[#1e2636] text-amber-300 border-amber-500/40' : 'bg-[#0e1219] text-slate-400 border-[#232a38]'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <AnimateKeyframeList
            animation={anim} currentTime={currentTime} partNames={partNames}
            onSeekTime={onSeekTime} onUpdateAnimation={(next) => onUpdateAnimation(object.id, next)}
          />

          {object.kind === 'custom-asset' && object.customAssetId && onSaveDefaultToCustomAsset && (
            <button
              type="button" onClick={() => onSaveDefaultToCustomAsset(object.customAssetId!, anim)}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-amber-300 bg-[#11151d] hover:bg-[#1e2534] border border-[#283040] rounded-lg"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Motion as Library Default</span>
            </button>
          )}
        </>
      )}
    </div>
  );
}
