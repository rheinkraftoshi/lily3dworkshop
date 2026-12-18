import * as THREE from 'three';
import {
  AnimationKeyframe,
  ObjectAnimationSpec,
  SceneObjectSpec,
} from '../shared-contracts/scene-types';
import {
  bakeClipToKeyframes,
  compileAnimePresetTracks,
  deltaPosTrack,
  deltaQuatTrack,
  deltaScaleTrack,
} from './anime-motion-compiler';

import { VRM } from '@pixiv/three-vrm';

export interface ImportedModelBundle {
  group: THREE.Group;
  animations: THREE.AnimationClip[];
  vrm?: VRM;
}

function compileCustomKeyframes(animRoot: THREE.Object3D, keyframes: AnimationKeyframe[], duration: number): THREE.KeyframeTrack[] {
  const grouped = new Map<string, AnimationKeyframe[]>();
  for (const kf of keyframes) {
    const key = `${kf.targetPart || ''}|${kf.property}`;
    const list = grouped.get(key) ?? [];
    list.push(kf);
    grouped.set(key, list);
  }
  const tracks: THREE.KeyframeTrack[] = [];
  for (const [key, list] of grouped.entries()) {
    const [partName, prop] = key.split('|') as [string, 'position' | 'rotation' | 'scale'];
    const node = partName ? animRoot.getObjectByName(partName) : animRoot;
    if (!node) continue;
    const sorted = [...list].sort((a, b) => a.time - b.time);
    const times = sorted.map((k) => Math.max(0, Math.min(duration, k.time)));
    const interp = sorted[0]?.interpolation;
    const mode = interp === 'step' ? THREE.InterpolateDiscrete : interp === 'linear' ? THREE.InterpolateLinear : THREE.InterpolateSmooth;
    const prefix = partName || '.';
    if (prop === 'position') tracks.push(deltaPosTrack(node, prefix, times, sorted.map((k) => k.value), mode));
    else if (prop === 'rotation') tracks.push(deltaQuatTrack(node, prefix, times, sorted.map((k) => k.value), mode));
    else tracks.push(deltaScaleTrack(node, prefix, times, sorted.map((k) => k.value), mode));
  }
  return tracks;
}

function compilePresetTracks(animRoot: THREE.Object3D, anim: ObjectAnimationSpec): THREE.KeyframeTrack[] {
  const d = Math.max(0.2, anim.duration || 2);
  const t3 = [0, d * 0.5, d];
  const t5 = [0, d * 0.25, d * 0.5, d * 0.75, d];
  const tracks: THREE.KeyframeTrack[] = [];

  if (anim.preset === 'idle-bob') {
    tracks.push(deltaPosTrack(animRoot, '.', t3, [[0, 0, 0], [0, 0.14, 0], [0, 0, 0]]));
    const flame = animRoot.getObjectByName('flame');
    if (flame) tracks.push(deltaScaleTrack(flame, 'flame', t5, [[1, 1, 1], [1.1, 1.24, 1.1], [0.95, 0.9, 0.95], [1.08, 1.18, 1.08], [1, 1, 1]]));
  } else if (anim.preset === 'spin') {
    tracks.push(deltaQuatTrack(animRoot, '.', t5, [[0, 0, 0], [0, Math.PI * 0.5, 0], [0, Math.PI, 0], [0, Math.PI * 1.5, 0], [0, Math.PI * 2, 0]]));
  } else if (anim.preset === 'sway') {
    const canopy = animRoot.getObjectByName('canopy');
    const target = canopy ?? animRoot;
    const prefix = canopy ? 'canopy' : '.';
    tracks.push(deltaQuatTrack(target, prefix, t5, [[0, 0, 0], [0.04, 0, 0.08], [0, 0, 0], [-0.04, 0, -0.08], [0, 0, 0]]));
  } else if (anim.preset === 'bounce') {
    tracks.push(deltaPosTrack(animRoot, '.', t3, [[0, 0, 0], [0, 0.65, 0], [0, 0, 0]]));
    tracks.push(deltaScaleTrack(animRoot, '.', t5, [[1.1, 0.88, 1.1], [0.94, 1.12, 0.94], [1, 1, 1], [0.94, 1.12, 0.94], [1.1, 0.88, 1.1]]));
  } else if (anim.preset === 'walk-cycle') {
    tracks.push(deltaPosTrack(animRoot, '.', t5, [[0, 0, 0], [0, 0.06, 0], [0, 0, 0], [0, 0.06, 0], [0, 0, 0]]));
    const swing = (name: string, amp: number, axis: 'x' | 'y' | 'z' = 'x') => {
      const node = animRoot.getObjectByName(name);
      if (!node) return;
      const v = (a: number): [number, number, number] => (axis === 'x' ? [a, 0, 0] : axis === 'y' ? [0, a, 0] : [0, 0, a]);
      tracks.push(deltaQuatTrack(node, name, t5, [v(0), v(amp), v(0), v(-amp), v(0)]));
    };
    swing('legL', 0.42);
    swing('legR', -0.42);
    swing('armL', -0.36);
    swing('armR', 0.36);
    swing('legFL', 0.38);
    swing('legBR', 0.38);
    swing('legFR', -0.38);
    swing('legBL', -0.38);
    swing('wingL', 0.55, 'z');
    swing('wingR', -0.55, 'z');
    swing('tail', 0.25, 'y');
    swing('head', 0.08, 'y');
  } else {
    return compileAnimePresetTracks(animRoot, anim.preset, d);
  }
  return tracks;
}

export function compileObjectAnimationClip(
  spec: SceneObjectSpec,
  animRoot: THREE.Object3D,
  importedBundle?: ImportedModelBundle
): THREE.AnimationClip | null {
  const anim = spec.animation;
  if (!anim || !anim.enabled || anim.preset === 'none') return null;

  if (anim.preset === 'embedded' && importedBundle?.animations.length) {
    const match = anim.clipName
      ? importedBundle.animations.find((c) => c.name === anim.clipName)
      : importedBundle.animations[0];
    const source = match ?? importedBundle.animations[0];
    return source ? source.clone() : null;
  }

  const duration = Math.max(0.2, anim.duration || 2);
  const tracks = anim.preset === 'custom'
    ? compileCustomKeyframes(animRoot, anim.keyframes ?? [], duration)
    : compilePresetTracks(animRoot, anim);

  if (tracks.length === 0) return null;
  return new THREE.AnimationClip(`${spec.name}_${anim.preset}`, duration, tracks);
}

export function bakeObjectPresetKeyframes(spec: SceneObjectSpec, wrapperOrRoot: THREE.Object3D): AnimationKeyframe[] {
  const animRoot = wrapperOrRoot.getObjectByName('animRoot') ?? wrapperOrRoot;
  const clip = compileObjectAnimationClip(spec, animRoot);
  return clip ? bakeClipToKeyframes(clip, animRoot) : [];
}

export function listAnimatableParts(wrapper: THREE.Object3D): string[] {
  const animRoot = wrapper.getObjectByName('animRoot') ?? wrapper;
  const names: string[] = [];
  const seen = new Set<string>();
  animRoot.traverse((child) => {
    if (child === animRoot || !child.name || seen.has(child.name)) return;
    seen.add(child.name);
    names.push(child.name);
  });
  return names;
}

export function collectExportAnimationClips(
  objectsGroup: THREE.Group,
  specMap: Map<string, SceneObjectSpec>,
  importedModels: Map<string, ImportedModelBundle>
): THREE.AnimationClip[] {
  const clips: THREE.AnimationClip[] = [];
  for (const [id, spec] of specMap.entries()) {
    const wrapper = objectsGroup.getObjectByName(id);
    if (!wrapper) continue;
    const animRoot = wrapper.getObjectByName('animRoot') ?? wrapper;
    const bundle = spec.importedAssetId ? importedModels.get(spec.importedAssetId) : undefined;
    const clip = compileObjectAnimationClip(spec, animRoot, bundle);
    if (!clip) continue;
    const retargeted = clip.tracks.map((track) => {
      const parsed = THREE.PropertyBinding.parseTrackName(track.name);
      const nodeName = parsed.nodeName;
      const target = !nodeName || nodeName === '.' ? animRoot : animRoot.getObjectByName(nodeName);
      const cloned = track.clone();
      if (target) cloned.name = `${target.uuid}.${parsed.propertyName}${parsed.propertyIndex ? `[${parsed.propertyIndex}]` : ''}`;
      return cloned;
    });
    clips.push(new THREE.AnimationClip(clip.name, clip.duration, retargeted));
  }
  return clips;
}
