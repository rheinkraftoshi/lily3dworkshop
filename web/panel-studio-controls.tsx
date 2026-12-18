import { Film, Move, Pause, Play, RotateCcw, RotateCw, Scaling, Sun, Upload } from 'lucide-react';
import {
  CameraPreset,
  LightingPreset,
  TransformMode,
} from '../shared-contracts/scene-types';

interface PanelStudioControlsProps {
  transformMode: TransformMode;
  physicsRunning: boolean;
  animationPlaying: boolean;
  lightingPreset: LightingPreset;
  showGrid: boolean;
  background: string;
  onChangeTransformMode: (mode: TransformMode) => void;
  onSelectCameraPreset: (preset: CameraPreset) => void;
  onTogglePhysics: () => void;
  onResetPhysics: () => void;
  onToggleAnimation: () => void;
  onChangeLighting: (preset: LightingPreset) => void;
  onToggleGrid: () => void;
  onChangeBackground: (hex: string) => void;
  onTriggerImport: () => void;
}

const TRANSFORM_BUTTONS = [
  { id: 'translate', label: 'Move', icon: Move },
  { id: 'rotate', label: 'Rotate', icon: RotateCw },
  { id: 'scale', label: 'Scale', icon: Scaling },
] as const;

const LIGHTING_BUTTONS = [
  { id: 'studio-neutral', label: 'Studio' },
  { id: 'warm-daylight', label: 'Warm' },
  { id: 'night-rim', label: 'Night' },
] as const;

export function PanelStudioControls(props: PanelStudioControlsProps) {
  return (
    <div className="space-y-5">
      <section className="space-y-2.5">
        <h3 className="text-xs font-semibold text-slate-400">Transform Gizmo</h3>
        <div className="grid grid-cols-3 gap-1.5">
          {TRANSFORM_BUTTONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => props.onChangeTransformMode(id)}
              className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
                props.transformMode === id
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-[#11151d] text-slate-200 border-[#232a38] hover:bg-[#1e2534]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2.5 pt-4 border-t border-[#232a38]">
        <h3 className="text-xs font-semibold text-slate-400">Camera Angle</h3>
        <div className="grid grid-cols-4 gap-1.5">
          {(['isometric', 'front', 'top', 'side'] as CameraPreset[]).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => props.onSelectCameraPreset(preset)}
              className="min-h-[42px] px-2 py-2 text-xs font-medium text-slate-200 bg-[#11151d] hover:bg-[#1e2534] border border-[#232a38] rounded-lg capitalize transition-colors"
            >
              {preset === 'isometric' ? 'Iso' : preset}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2.5 pt-4 border-t border-[#232a38]">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
          <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          <span>Scene Settings</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {LIGHTING_BUTTONS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => props.onChangeLighting(id)}
              className={`min-h-[42px] px-2 py-2 text-xs font-medium rounded-lg border transition-colors ${
                props.lightingPreset === id
                  ? 'bg-[#262f40] text-amber-300 border-amber-500/60'
                  : 'bg-[#11151d] text-slate-300 border-[#232a38] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between min-h-[42px] px-3 py-1.5 bg-[#11151d] border border-[#232a38] rounded-lg">
          <span className="text-xs text-slate-300">Studio Floor Grid</span>
          <input
            type="checkbox"
            checked={props.showGrid}
            onChange={props.onToggleGrid}
            className="w-4 h-4 accent-amber-500 cursor-pointer"
          />
        </div>
        <div className="flex items-center justify-between min-h-[42px] px-3 py-1.5 bg-[#11151d] border border-[#232a38] rounded-lg">
          <span className="text-xs text-slate-300">Environment Backdrop</span>
          <input
            type="color"
            value={props.background}
            onChange={(e) => props.onChangeBackground(e.target.value)}
            aria-label="Scene background color"
            className="w-8 h-6 rounded border border-[#283040] bg-transparent cursor-pointer"
          />
        </div>
      </section>

      <section className="space-y-2.5 pt-4 border-t border-[#232a38]">
        <h3 className="text-xs font-semibold text-slate-400">Physics & Import</h3>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={props.onTogglePhysics}
            className={`flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
              props.physicsRunning
                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                : 'bg-[#11151d] text-slate-200 border-[#232a38] hover:bg-[#1e2534]'
            }`}
          >
            {props.physicsRunning ? <Pause className="w-3.5 h-3.5" aria-hidden="true" /> : <Play className="w-3.5 h-3.5" aria-hidden="true" />}
            <span>{props.physicsRunning ? 'Pause Physics' : 'Simulate'}</span>
          </button>
          <button
            type="button"
            onClick={props.onResetPhysics}
            aria-label="Reset physics positions"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-slate-300 bg-[#11151d] hover:bg-[#1e2534] border border-[#232a38] rounded-lg"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <button
          type="button"
          onClick={props.onToggleAnimation}
          className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
            props.animationPlaying
              ? 'bg-amber-500 text-slate-950 border-amber-400'
              : 'bg-[#11151d] text-slate-200 border-[#232a38] hover:bg-[#1e2534]'
          }`}
        >
          <Film className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{props.animationPlaying ? 'Pause Scene Animations' : 'Play Scene Animations'}</span>
        </button>
        <button
          type="button"
          onClick={props.onTriggerImport}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-[#11151d] hover:bg-[#1e2534] border border-[#232a38] rounded-lg"
        >
          <Upload className="w-4 h-4 text-sky-400" aria-hidden="true" />
          <span>Import GLB / glTF Asset</span>
        </button>
      </section>
    </div>
  );
}
