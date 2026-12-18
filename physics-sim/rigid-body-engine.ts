import { SceneObjectSpec, Vector3Tuple } from '../shared-contracts/scene-types';

interface BodyVelocity {
  linear: Vector3Tuple;
  angular: Vector3Tuple;
}

export class RigidBodyEngine {
  private velocities = new Map<string, BodyVelocity>();
  private snapshot = new Map<string, { position: Vector3Tuple; rotation: Vector3Tuple }>();

  captureSnapshot(objects: SceneObjectSpec[]): void {
    this.snapshot.clear();
    this.velocities.clear();
    for (const obj of objects) {
      this.snapshot.set(obj.id, {
        position: [...obj.position],
        rotation: [...obj.rotation],
      });
      this.velocities.set(obj.id, {
        linear: [0, 0, 0],
        angular: [0, 0, 0],
      });
    }
  }

  restoreSnapshot(objects: SceneObjectSpec[]): SceneObjectSpec[] {
    this.velocities.clear();
    return objects.map((obj) => {
      const saved = this.snapshot.get(obj.id);
      if (!saved) return obj;
      return {
        ...obj,
        position: [...saved.position],
        rotation: [...saved.rotation],
      };
    });
  }

  private getHalfHeight(obj: SceneObjectSpec): number {
    switch (obj.kind) {
      case 'plane':
        return 0.06 * obj.scale[1];
      case 'sphere':
        return 0.55 * obj.scale[1];
      case 'cylinder':
      case 'cone':
        return 0.57 * obj.scale[1];
      case 'torus':
        return 0.7 * obj.scale[1];
      case 'gyro-sculpture':
      case 'studio-lamp':
      case 'oak-tree':
      case 'pine-tree':
      case 'grass-patch':
      case 'shrub-bush':
      case 'boulder':
      case 'rock-cluster':
      case 'stone-arch':
      case 'timber-bench':
      case 'lantern-post':
      case 'explorer-figure':
      case 'villager-figure':
      case 'woodland-deer':
      case 'red-fox':
      case 'songbird':
      case 'grassy-hill':
      case 'brook-pond':
      case 'campfire-hearth':
      case 'wooden-fence':
      case 'custom-asset':
      case 'imported-glb':
        return 0;
      case 'wooden-crate':
      case 'box':
      default:
        return 0.5 * obj.scale[1];
    }
  }

  private getRadius(obj: SceneObjectSpec): number {
    const avgScale = (obj.scale[0] + obj.scale[1] + obj.scale[2]) / 3;
    return 0.55 * Math.max(0.2, avgScale);
  }

  step(objects: SceneObjectSpec[], gravity: number, dt: number): SceneObjectSpec[] {
    const clampedDt = Math.min(dt, 0.033);
    const next = objects.map((obj) => ({
      ...obj,
      position: [...obj.position] as Vector3Tuple,
      rotation: [...obj.rotation] as Vector3Tuple,
    }));

    for (const obj of next) {
      if (!obj.physics.enabled || obj.physics.bodyType === 'static' || !obj.visible) continue;
      const vel = this.velocities.get(obj.id) ?? { linear: [0, 0, 0], angular: [0, 0, 0] };

      vel.linear[1] += gravity * clampedDt;
      obj.position[0] += vel.linear[0] * clampedDt;
      obj.position[1] += vel.linear[1] * clampedDt;
      obj.position[2] += vel.linear[2] * clampedDt;

      obj.rotation[0] += vel.angular[0] * clampedDt;
      obj.rotation[1] += vel.angular[1] * clampedDt;
      obj.rotation[2] += vel.angular[2] * clampedDt;

      const minY = this.getHalfHeight(obj);
      if (obj.position[1] <= minY) {
        obj.position[1] = minY;
        if (Math.abs(vel.linear[1]) > 0.25) {
          vel.linear[1] = -vel.linear[1] * obj.physics.restitution;
        } else {
          vel.linear[1] = 0;
        }
        vel.linear[0] *= 0.92;
        vel.linear[2] *= 0.92;
        vel.angular[0] *= 0.9;
        vel.angular[1] *= 0.9;
        vel.angular[2] *= 0.9;
      }

      this.velocities.set(obj.id, vel);
    }

    for (let i = 0; i < next.length; i++) {
      for (let j = i + 1; j < next.length; j++) {
        const a = next[i];
        const b = next[j];
        if (!a.visible || !b.visible) continue;
        if (a.physics.bodyType === 'static' && b.physics.bodyType === 'static') continue;

        const dx = b.position[0] - a.position[0];
        const dy = b.position[1] - a.position[1];
        const dz = b.position[2] - a.position[2];
        const distSq = dx * dx + dy * dy + dz * dz;
        const minDist = this.getRadius(a) + this.getRadius(b);

        if (distSq > 0.0001 && distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          const overlap = minDist - dist;
          const nx = dx / dist;
          const ny = dy / dist;
          const nz = dz / dist;

          const aDynamic = a.physics.enabled && a.physics.bodyType === 'dynamic';
          const bDynamic = b.physics.enabled && b.physics.bodyType === 'dynamic';
          const share = aDynamic && bDynamic ? 0.5 : 1;

          if (aDynamic) {
            a.position[0] -= nx * overlap * share;
            a.position[1] = Math.max(this.getHalfHeight(a), a.position[1] - ny * overlap * share);
            a.position[2] -= nz * overlap * share;
          }
          if (bDynamic) {
            b.position[0] += nx * overlap * share;
            b.position[1] = Math.max(this.getHalfHeight(b), b.position[1] + ny * overlap * share);
            b.position[2] += nz * overlap * share;
          }
        }
      }
    }

    return next;
  }
}
