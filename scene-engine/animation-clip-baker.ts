import * as THREE from 'three';
import { AnimationKeyframe } from '../shared-contracts/scene-types';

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
          time: t,
          targetPart: partName || undefined,
          property: 'position',
          value: [round(vals[i * 3] - node.position.x), round(vals[i * 3 + 1] - node.position.y), round(vals[i * 3 + 2] - node.position.z)],
          interpolation: 'smooth',
        });
      } else if (prop === 'scale') {
        keyframes.push({
          id: `bake_${keyframes.length}_${i}`,
          time: t,
          targetPart: partName || undefined,
          property: 'scale',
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
          time: t,
          targetPart: partName || undefined,
          property: 'rotation',
          value: [round(eul.x), round(eul.y), round(eul.z)],
          interpolation: 'linear',
        });
      }
    }
  }
  return keyframes;
}
