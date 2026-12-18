import * as THREE from 'three';
import { ObjectAnimationSpec, SceneObjectSpec } from '../shared-contracts/scene-types';
import { ImportedModelBundle, compileObjectAnimationClip } from './animation-presets';

interface NodeRestPose {
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  scale: THREE.Vector3;
}

interface ActiveMixerEntry {
  mixer: THREE.AnimationMixer;
  action: THREE.AnimationAction;
  animRoot: THREE.Object3D;
  restPoses: Map<THREE.Object3D, NodeRestPose>;
  signature: string;
  speed: number;
  duration: number;
}

function captureRestPoses(root: THREE.Object3D): Map<THREE.Object3D, NodeRestPose> {
  const poses = new Map<THREE.Object3D, NodeRestPose>();
  root.traverse((node) => {
    poses.set(node, {
      pos: node.position.clone(),
      quat: node.quaternion.clone(),
      scale: node.scale.clone(),
    });
  });
  return poses;
}

function restoreRestPoses(poses: Map<THREE.Object3D, NodeRestPose>): void {
  for (const [node, pose] of poses.entries()) {
    node.position.copy(pose.pos);
    node.quaternion.copy(pose.quat);
    node.scale.copy(pose.scale);
  }
}

function mapLoopMode(loop: ObjectAnimationSpec['loop']): THREE.AnimationActionLoopStyles {
  if (loop === 'once') return THREE.LoopOnce;
  if (loop === 'pingpong') return THREE.LoopPingPong;
  return THREE.LoopRepeat;
}

export class SceneAnimationManager {
  private readonly entries = new Map<string, ActiveMixerEntry>();
  private playing = false;
  private currentTime = 0;

  isPlaying(): boolean {
    return this.playing && this.entries.size > 0;
  }

  getMaxDuration(): number {
    let max = 2;
    for (const entry of this.entries.values()) {
      if (entry.duration > max) max = entry.duration;
    }
    return max;
  }

  private importedModels: Map<string, ImportedModelBundle> = new Map();

  syncObjects(
    specs: Iterable<SceneObjectSpec>,
    meshMap: Map<string, THREE.Object3D>,
    importedModels: Map<string, ImportedModelBundle>,
    playing: boolean,
    seekTime?: number
  ): void {
    this.importedModels = importedModels;
    const activeIds = new Set<string>();
    for (const spec of specs) {
      activeIds.add(spec.id);
      const wrapper = meshMap.get(spec.id);
      const anim = spec.animation;
      const existing = this.entries.get(spec.id);
      if (!wrapper || !anim || !anim.enabled || anim.preset === 'none') {
        if (existing) {
          existing.mixer.stopAllAction();
          restoreRestPoses(existing.restPoses);
          this.entries.delete(spec.id);
        }
        continue;
      }

      const animRoot = wrapper.getObjectByName('animRoot') ?? wrapper;
      const sig = JSON.stringify({ anim, rootUuid: animRoot.uuid });
      if (existing && existing.signature === sig) {
        existing.action.timeScale = anim.speed;
        continue;
      }

      if (existing) {
        existing.mixer.stopAllAction();
        restoreRestPoses(existing.restPoses);
      }

      const restPoses = captureRestPoses(animRoot);
      const bundle = spec.importedAssetId ? importedModels.get(spec.importedAssetId) : undefined;
      const clip = compileObjectAnimationClip(spec, animRoot, bundle);
      if (!clip) {
        this.entries.delete(spec.id);
        continue;
      }

      const mixer = new THREE.AnimationMixer(animRoot);
      const action = mixer.clipAction(clip);
      action.setLoop(mapLoopMode(anim.loop), anim.loop === 'once' ? 1 : Infinity);
      action.clampWhenFinished = true;
      action.timeScale = anim.speed;
      action.play();
      mixer.setTime(this.currentTime * anim.speed);

      this.entries.set(spec.id, {
        mixer,
        action,
        animRoot,
        restPoses,
        signature: sig,
        speed: anim.speed,
        duration: clip.duration,
      });
    }

    for (const [id, entry] of this.entries.entries()) {
      if (!activeIds.has(id)) {
        entry.mixer.stopAllAction();
        this.entries.delete(id);
      }
    }

    this.playing = playing;
    if (!playing && typeof seekTime === 'number' && Math.abs(seekTime - this.currentTime) > 0.001) {
      this.seekTime(seekTime);
    }
  }

  seekTime(seconds: number): void {
    this.currentTime = Math.max(0, seconds);
    for (const entry of this.entries.values()) {
      entry.mixer.setTime(this.currentTime * entry.speed);
    }
  }

  update(dt: number): boolean {
    // Always update VRM spring bones for imported VRM avatars in scene
    for (const bundle of this.importedModels.values()) {
      bundle.vrm?.update(dt);
    }

    if (!this.playing || this.entries.size === 0) return false;
    this.currentTime += dt;
    for (const entry of this.entries.values()) {
      entry.mixer.update(dt);
    }
    return true;
  }

  dispose(): void {
    for (const entry of this.entries.values()) {
      entry.mixer.stopAllAction();
    }
    this.entries.clear();
  }
}
