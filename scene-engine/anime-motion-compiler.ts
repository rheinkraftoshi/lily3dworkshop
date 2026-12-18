import * as THREE from 'three';
import { AnimationKeyframe, AnimationPreset, Vector3Tuple } from '../shared-contracts/scene-types';

export function deltaQuatTrack(
  node: THREE.Object3D,
  prefix: string,
  times: number[],
  eulers: Array<[number, number, number]>,
  mode: THREE.InterpolationModes = THREE.InterpolateLinear
): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  const base = node.quaternion.clone();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (const [x, y, z] of eulers) {
    q.copy(base).multiply(new THREE.Quaternion().setFromEuler(e.set(x, y, z)));
    values.push(q.x, q.y, q.z, q.w);
  }
  const quatMode = mode === THREE.InterpolateDiscrete ? THREE.InterpolateDiscrete : THREE.InterpolateLinear;
  return new THREE.QuaternionKeyframeTrack(`${prefix}.quaternion`, times, values, quatMode);
}

export function deltaPosTrack(
  node: THREE.Object3D,
  prefix: string,
  times: number[],
  offsets: Array<[number, number, number]>,
  mode: THREE.InterpolationModes = THREE.InterpolateSmooth
): THREE.VectorKeyframeTrack {
  const values: number[] = [];
  const base = node.position;
  for (const [x, y, z] of offsets) values.push(base.x + x, base.y + y, base.z + z);
  return new THREE.VectorKeyframeTrack(`${prefix}.position`, times, values, mode);
}

export function deltaScaleTrack(
  node: THREE.Object3D,
  prefix: string,
  times: number[],
  mults: Array<[number, number, number]>,
  mode: THREE.InterpolationModes = THREE.InterpolateSmooth
): THREE.VectorKeyframeTrack {
  const values: number[] = [];
  const base = node.scale;
  for (const [x, y, z] of mults) values.push(base.x * x, base.y * y, base.z * z);
  return new THREE.VectorKeyframeTrack(`${prefix}.scale`, times, values, mode);
}

function addBlinkTracks(animRoot: THREE.Object3D, d: number, tracks: THREE.KeyframeTrack[]): void {
  const tBlink = [0, d * 0.42, d * 0.46, d * 0.5, d * 0.88, d * 0.92, d];
  const blinkVals: Vector3Tuple[] = [[1, 1, 1], [1, 1, 1], [1, 0.1, 1], [1, 1, 1], [1, 1, 1], [1, 0.1, 1], [1, 1, 1]];
  for (const eyeName of ['eyeL', 'eyeR']) {
    const eye = animRoot.getObjectByName(eyeName);
    if (eye) tracks.push(deltaScaleTrack(eye, eyeName, tBlink, blinkVals, THREE.InterpolateLinear));
  }
}

export function compileAnimePresetTracks(
  animRoot: THREE.Object3D,
  preset: AnimationPreset,
  d: number
): THREE.KeyframeTrack[] {
  const t7 = [0, d * 0.14, d * 0.3, d * 0.5, d * 0.64, d * 0.82, d];
  const tLag = [0, d * 0.22, d * 0.38, d * 0.58, d * 0.72, d * 0.9, d];
  const tracks: THREE.KeyframeTrack[] = [];
  const addRot = (name: string, eulers: Vector3Tuple[], times = t7) => {
    const node = animRoot.getObjectByName(name);
    if (node) tracks.push(deltaQuatTrack(node, name, times, eulers));
  };
  const addScl = (name: string, mults: Vector3Tuple[], times = t7) => {
    const node = animRoot.getObjectByName(name);
    if (node) tracks.push(deltaScaleTrack(node, name, times, mults));
  };

  if (preset === 'anime-idle') {
    addScl('torso', [[1, 1, 1], [1.02, 1.02, 1.02], [1, 0.99, 1], [1, 1, 1], [1.02, 1.02, 1.02], [1, 0.99, 1], [1, 1, 1]]);
    addRot('torso', [[0, 0, 0], [0.02, 0.04, 0.06], [0.01, 0.03, 0.04], [0, 0, 0], [0.02, -0.04, -0.06], [0.01, -0.03, -0.04], [0, 0, 0]]);
    addRot('head', [[0, 0, 0], [0.04, 0.1, -0.1], [0.02, 0.08, -0.08], [0, 0, 0], [0.04, -0.1, 0.1], [0.02, -0.08, 0.08], [0, 0, 0]]);
    addRot('armL', [[0, 0, 0], [0.08, 0, -0.1], [0.05, 0, -0.06], [0, 0, 0], [-0.06, 0, 0.12], [-0.04, 0, 0.08], [0, 0, 0]], tLag);
    addRot('armR', [[0, 0, 0], [-0.06, 0, -0.12], [-0.04, 0, -0.08], [0, 0, 0], [0.08, 0, 0.1], [0.05, 0, 0.06], [0, 0, 0]], tLag);
    addRot('ahoge', [[0, 0, 0], [0.12, 0, 0.12], [0.06, 0, 0.05], [0, 0, 0], [-0.1, 0, -0.12], [-0.05, 0, -0.05], [0, 0, 0]], tLag);
    addRot('hairTwinL', [[0, 0, 0], [0.05, 0, -0.14], [0.03, 0, -0.08], [0, 0, 0], [0.05, 0, 0.1], [0.03, 0, 0.05], [0, 0, 0]], tLag);
    addRot('hairTwinR', [[0, 0, 0], [0.05, 0, -0.1], [0.03, 0, -0.05], [0, 0, 0], [0.05, 0, 0.14], [0.03, 0, 0.08], [0, 0, 0]], tLag);
    addRot('ribbonTailL', [[0, 0, 0], [0.09, 0, -0.1], [0.05, 0, -0.06], [0, 0, 0], [-0.06, 0, 0.09], [-0.03, 0, 0.04], [0, 0, 0]], tLag);
    addRot('ribbonTailR', [[0, 0, 0], [-0.06, 0, -0.09], [-0.03, 0, -0.04], [0, 0, 0], [0.09, 0, 0.1], [0.05, 0, 0.06], [0, 0, 0]], tLag);
    addRot('tail', [[0, 0, 0], [0.04, 0.25, 0.12], [0.02, 0.15, 0.06], [0, 0, 0], [0.04, -0.25, -0.12], [0.02, -0.15, -0.06], [0, 0, 0]], tLag);
    addBlinkTracks(animRoot, d, tracks);
  } else if (preset === 'chibi-hop') {
    tracks.push(deltaPosTrack(animRoot, '.', t7, [[0, 0, 0], [0, -0.05, 0], [0, 0.48, 0], [0, 0.02, 0], [0, -0.03, 0], [0, 0.22, 0], [0, 0, 0]]));
    tracks.push(deltaScaleTrack(animRoot, '.', t7, [[1, 1, 1], [1.14, 0.82, 1.14], [0.91, 1.14, 0.91], [1.02, 0.98, 1.02], [1.1, 0.88, 1.1], [0.95, 1.08, 0.95], [1, 1, 1]]));
    addRot('head', [[0, 0, 0], [0.1, 0, 0.06], [-0.08, 0, -0.06], [0.04, 0, 0], [0.08, 0, -0.05], [-0.05, 0, 0.05], [0, 0, 0]]);
    addRot('armL', [[0, 0, 0], [-0.25, 0, -0.2], [0.1, 0, 0.95], [0.05, 0, 0.4], [-0.18, 0, -0.1], [0.08, 0, 0.65], [0, 0, 0]]);
    addRot('armR', [[0, 0, 0], [-0.25, 0, 0.2], [0.1, 0, -0.95], [0.05, 0, -0.4], [-0.18, 0, 0.1], [0.08, 0, -0.65], [0, 0, 0]]);
    addRot('hairTwinL', [[0, 0, 0], [0.08, 0, 0.08], [0.12, 0, -0.36], [0.05, 0, -0.22], [0.06, 0, 0.06], [0.08, 0, -0.22], [0, 0, 0]], tLag);
    addRot('hairTwinR', [[0, 0, 0], [0.08, 0, -0.08], [0.12, 0, 0.36], [0.05, 0, 0.22], [0.06, 0, -0.06], [0.08, 0, 0.22], [0, 0, 0]], tLag);
    addRot('ribbonTailL', [[0, 0, 0], [-0.1, 0, 0.08], [0.28, 0, -0.24], [0.12, 0, -0.1], [-0.08, 0, 0.05], [0.18, 0, -0.16], [0, 0, 0]], tLag);
    addRot('ribbonTailR', [[0, 0, 0], [-0.1, 0, -0.08], [0.28, 0, 0.24], [0.12, 0, 0.1], [-0.08, 0, -0.05], [0.18, 0, 0.16], [0, 0, 0]], tLag);
    addBlinkTracks(animRoot, d, tracks);
  } else if (preset === 'wave-hi') {
    addRot('torso', [[0, 0, 0], [0.03, 0.06, 0.07], [0.02, 0.04, 0.05], [0.03, 0.06, 0.07], [0.02, 0.04, 0.04], [0.01, 0.02, 0.02], [0, 0, 0]]);
    addRot('armR', [[0, 0, 0], [0, 0, 2.35], [0, 0, 2.02], [0, 0, 2.48], [0, 0, 2.02], [0, 0, 2.35], [0, 0, 0]]);
    addRot('armL', [[0, 0, 0], [0.12, 0, -0.18], [0.12, 0, -0.12], [0.12, 0, -0.2], [0.12, 0, -0.12], [0.08, 0, -0.1], [0, 0, 0]]);
    addRot('head', [[0, 0, 0], [0.06, 0.14, -0.18], [0.05, 0.1, -0.1], [0.06, 0.14, -0.18], [0.04, 0.1, -0.1], [0.02, 0.06, -0.06], [0, 0, 0]]);
    addRot('ahoge', [[0, 0, 0], [0.14, 0, 0.16], [0.05, 0, 0.04], [0.14, 0, 0.16], [0.04, 0, 0.04], [0.08, 0, 0.1], [0, 0, 0]], tLag);
    addRot('hairTwinL', [[0, 0, 0], [0.06, 0, -0.16], [0.03, 0, -0.06], [0.06, 0, -0.16], [0.03, 0, -0.06], [0.04, 0, -0.08], [0, 0, 0]], tLag);
    addRot('hairTwinR', [[0, 0, 0], [0.06, 0, 0.16], [0.03, 0, 0.06], [0.06, 0, 0.16], [0.03, 0, 0.06], [0.04, 0, 0.08], [0, 0, 0]], tLag);
    addBlinkTracks(animRoot, d, tracks);
  } else if (preset === 'blink-talk') {
    addRot('head', [[0, 0, 0], [0.1, 0.1, -0.12], [-0.04, -0.08, 0.08], [0.08, 0.08, -0.08], [-0.03, -0.06, 0.1], [0.06, 0.04, -0.04], [0, 0, 0]]);
    addScl('mouth', [[1, 0.6, 1], [1.35, 1.9, 1.1], [0.95, 0.45, 1], [1.3, 1.7, 1.1], [0.95, 0.5, 1], [1.25, 1.5, 1.05], [1, 0.6, 1]]);
    addRot('armL', [[0, 0, 0], [-0.35, 0.12, 0.25], [-0.15, 0, 0.1], [-0.32, 0.1, 0.22], [-0.12, 0, 0.08], [-0.24, 0, 0.16], [0, 0, 0]]);
    addRot('armR', [[0, 0, 0], [-0.15, 0, -0.15], [-0.34, -0.1, -0.24], [-0.15, 0, -0.12], [-0.3, -0.08, -0.2], [-0.12, 0, -0.1], [0, 0, 0]]);
    addRot('ahoge', [[0, 0, 0], [0.1, 0, 0.1], [-0.06, 0, -0.08], [0.08, 0, 0.08], [-0.05, 0, -0.06], [0.05, 0, 0.05], [0, 0, 0]], tLag);
    addBlinkTracks(animRoot, d, tracks);
  } else if (preset === 'tail-wag') {
    addRot('tail', [[0, 0, 0], [0.1, 0.52, 0.4], [0.04, 0.22, 0.18], [0, 0, 0], [0.1, -0.52, -0.4], [0.04, -0.22, -0.18], [0, 0, 0]]);
    addRot('earL', [[0, 0, 0], [0.14, 0, 0.24], [0.06, 0, 0.1], [0, 0, 0], [-0.08, 0, -0.12], [-0.04, 0, -0.05], [0, 0, 0]], tLag);
    addRot('earR', [[0, 0, 0], [0.14, 0, -0.24], [0.06, 0, -0.1], [0, 0, 0], [-0.08, 0, 0.12], [-0.04, 0, 0.05], [0, 0, 0]], tLag);
    addRot('head', [[0, 0, 0], [0.06, 0.14, 0.18], [0.03, 0.08, 0.1], [0, 0, 0], [0.06, -0.14, -0.18], [0.03, -0.08, -0.1], [0, 0, 0]]);
  } else if (preset === 'walk-run') {
    tracks.push(deltaPosTrack(animRoot, '.', t7, [[0, 0, 0], [0, 0.08, 0.3], [0, 0, 0.6], [0, 0.08, 0.9], [0, 0, 1.2], [0, 0.08, 1.5], [0, 0, 1.8]]));
    addRot('legL', [[0, 0, 0], [0.45, 0, 0], [-0.35, 0, 0], [0.45, 0, 0], [-0.35, 0, 0], [0.2, 0, 0], [0, 0, 0]]);
    addRot('legR', [[0, 0, 0], [-0.35, 0, 0], [0.45, 0, 0], [-0.35, 0, 0], [0.45, 0, 0], [-0.2, 0, 0], [0, 0, 0]]);
    addRot('armL', [[0, 0, 0], [-0.3, 0, 0.1], [0.3, 0, 0.1], [-0.3, 0, 0.1], [0.3, 0, 0.1], [0, 0, 0.05], [0, 0, 0]], tLag);
    addRot('armR', [[0, 0, 0], [0.3, 0, -0.1], [-0.3, 0, -0.1], [0.3, 0, -0.1], [-0.3, 0, -0.1], [0, 0, -0.05], [0, 0, 0]], tLag);
    addBlinkTracks(animRoot, d, tracks);
  } else if (preset === 'combat-strike') {
    addRot('torso', [[0, 0, 0], [0, 0.4, 0], [0, -0.6, 0], [0, 0.5, 0], [0, -0.2, 0], [0, 0.1, 0], [0, 0, 0]]);
    addRot('armR', [[0, 0, 0], [-0.5, -0.2, 0], [0.2, 1.5, 0.8], [-0.4, 1.2, 0.6], [0.1, 0.2, 0.1], [0, 0, 0], [0, 0, 0]], tLag);
    addRot('head', [[0, 0, 0], [0, -0.2, 0], [0, 0.3, 0], [0, -0.2, 0], [0, 0.1, 0], [0, 0, 0], [0, 0, 0]]);
    addBlinkTracks(animRoot, d, tracks);
  } else if (preset === 'dance-step') {
    addRot('torso', [[0, 0, 0], [0.1, 0.3, 0.1], [-0.1, -0.3, -0.1], [0.15, 0.4, 0.15], [-0.15, -0.4, -0.15], [0.05, 0.1, 0.05], [0, 0, 0]]);
    addRot('head', [[0, 0, 0], [-0.1, -0.2, 0.15], [0.1, 0.2, -0.15], [-0.1, -0.2, 0.2], [0.1, 0.2, -0.1], [0, 0, 0], [0, 0, 0]]);
    addRot('hairTwinL', [[0, 0, 0], [0.2, 0, -0.4], [-0.1, 0, 0.3], [0.25, 0, -0.5], [-0.1, 0, 0.2], [0.05, 0, -0.1], [0, 0, 0]], tLag);
    addRot('hairTwinR', [[0, 0, 0], [0.2, 0, 0.4], [-0.1, 0, -0.3], [0.25, 0, 0.5], [-0.1, 0, -0.2], [0.05, 0, 0.1], [0, 0, 0]], tLag);
    addBlinkTracks(animRoot, d, tracks);
  } else if (preset === 'acrobat-flip') {
    tracks.push(deltaPosTrack(animRoot, '.', t7, [[0, 0, 0], [0, 0.6, 0.2], [0, 1.4, 0.4], [0, 1.8, 0.6], [0, 1.0, 0.8], [0, 0.2, 1.0], [0, 0, 1.2]]));
    addRot('torso', [[0, 0, 0], [1.5, 0, 0], [3.14, 0, 0], [4.71, 0, 0], [6.28, 0, 0], [6.28, 0, 0], [6.28, 0, 0]]);
    addBlinkTracks(animRoot, d, tracks);
  } else if (preset === 'cinematic-pose') {
    addRot('torso', [[0, 0, 0], [0, 0.25, -0.1], [0, 0.25, -0.1], [0, 0.25, -0.1], [0, 0.25, -0.1], [0, 0.25, -0.1], [0, 0, 0]]);
    addRot('head', [[0, 0, 0], [-0.08, 0.35, -0.15], [-0.08, 0.35, -0.15], [-0.08, 0.35, -0.15], [-0.08, 0.35, -0.15], [-0.08, 0.35, -0.15], [0, 0, 0]]);
    addRot('armL', [[0, 0, 0], [-0.4, 0, 0.8], [-0.4, 0, 0.8], [-0.4, 0, 0.8], [-0.4, 0, 0.8], [-0.4, 0, 0.8], [0, 0, 0]], tLag);
    addRot('armR', [[0, 0, 0], [-0.4, 0, -0.8], [-0.4, 0, -0.8], [-0.4, 0, -0.8], [-0.4, 0, -0.8], [-0.4, 0, -0.8], [0, 0, 0]], tLag);
    addBlinkTracks(animRoot, d, tracks);
  }
  return tracks;
}

export function bakeClipToKeyframes(clip: THREE.AnimationClip, animRoot: THREE.Object3D): AnimationKeyframe[] {
  const keyframes: AnimationKeyframe[] = [];
  const qTemp = new THREE.Quaternion();
  const qInvBase = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const round = (n: number) => Number(n.toFixed(3));

  for (const track of clip.tracks) {
    const parsed = THREE.PropertyBinding.parseTrackName(track.name);
    const partName = parsed.nodeName && parsed.nodeName !== '.' ? parsed.nodeName : '';
    const node = partName ? animRoot.getObjectByName(partName) : animRoot;
    if (!node) continue;
    const prop = parsed.propertyName;
    const times = track.times;
    const vals = track.values;

    for (let i = 0; i < times.length; i++) {
      if (keyframes.length >= 64) break;
      const t = round(times[i]);
      if (prop === 'position') {
        keyframes.push({
          id: `bake_${keyframes.length}_${i}`,
          time: t, targetPart: partName || undefined, property: 'position',
          value: [round(vals[i * 3] - node.position.x), round(vals[i * 3 + 1] - node.position.y), round(vals[i * 3 + 2] - node.position.z)],
          interpolation: 'smooth',
        });
      } else if (prop === 'scale') {
        keyframes.push({
          id: `bake_${keyframes.length}_${i}`,
          time: t, targetPart: partName || undefined, property: 'scale',
          value: [
            round(vals[i * 3] / (node.scale.x || 1)),
            round(vals[i * 3 + 1] / (node.scale.y || 1)),
            round(vals[i * 3 + 2] / (node.scale.z || 1)),
          ],
          interpolation: 'linear',
        });
      } else if (prop === 'quaternion') {
        qTemp.set(vals[i * 4], vals[i * 4 + 1], vals[i * 4 + 2], vals[i * 4 + 3]);
        qInvBase.copy(node.quaternion).invert();
        qTemp.premultiply(qInvBase);
        eul.setFromQuaternion(qTemp, 'XYZ');
        keyframes.push({
          id: `bake_${keyframes.length}_${i}`,
          time: t, targetPart: partName || undefined, property: 'rotation',
          value: [round(eul.x), round(eul.y), round(eul.z)],
          interpolation: 'linear',
        });
      }
    }
  }
  return keyframes;
}
