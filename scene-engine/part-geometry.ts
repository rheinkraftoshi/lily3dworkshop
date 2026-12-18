import * as THREE from 'three';
import type { AssetBlueprintPart, PartDeform } from '../shared-contracts/scene-types';

type Pt2 = [number, number];
type Pt3 = [number, number, number];

export type PartGeometryInput = Pick<
  AssetBlueprintPart,
  'shape' | 'taper' | 'profile' | 'outline' | 'depth' | 'bevel' | 'path' | 'radius' | 'mesh' | 'deform'
>;

/** Vase-like profile, listed bottom to top as [radius, y]. */
const DEFAULT_LATHE_PROFILE: Pt2[] = [[0.001, -0.5], [0.32, -0.5], [0.5, -0.15], [0.38, 0.2], [0.2, 0.38], [0.26, 0.5]];
const DEFAULT_EXTRUDE_OUTLINE: Pt2[] = [[0.5, 0], [0.25, 0.43], [-0.25, 0.43], [-0.5, 0], [-0.25, -0.43], [0.25, -0.43]];
const DEFAULT_TUBE_PATH: Pt3[] = [[0, -0.5, 0], [0.15, -0.15, 0], [-0.15, 0.15, 0], [0, 0.5, 0]];

function clamp(value: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, value));
}

function cleanPoints2(points: unknown, min: number): Pt2[] | null {
  if (!Array.isArray(points)) return null;
  const out: Pt2[] = [];
  for (const p of points) {
    if (Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])) out.push([p[0], p[1]]);
  }
  return out.length >= min ? out : null;
}

function cleanPoints3(points: unknown, min: number): Pt3[] | null {
  if (!Array.isArray(points)) return null;
  const out: Pt3[] = [];
  for (const p of points) {
    if (!Array.isArray(p) || p.length < 3 || !Number.isFinite(p[0]) || !Number.isFinite(p[1]) || !Number.isFinite(p[2])) continue;
    const prev = out[out.length - 1];
    // Consecutive duplicates break the spline's Frenet frames, so drop them.
    if (prev && Math.hypot(prev[0] - p[0], prev[1] - p[1], prev[2] - p[2]) < 1e-5) continue;
    out.push([p[0], p[1], p[2]]);
  }
  return out.length >= min ? out : null;
}

function fallbackBox(): THREE.BufferGeometry {
  return new THREE.BoxGeometry(1, 1, 1);
}

function hasDeform(deform?: PartDeform): deform is PartDeform {
  if (!deform) return false;
  return (deform.twist ?? 0) !== 0 || (deform.bend ?? 0) !== 0 || (deform.noise ?? 0) > 0;
}

function hash3(ix: number, iy: number, iz: number, seed: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(iz, 1442695041) ^ Math.imul(seed + 1, 362437);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function valueNoise3(x: number, y: number, z: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const z0 = Math.floor(z);
  const fx = smooth(x - x0);
  const fy = smooth(y - y0);
  const fz = smooth(z - z0);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash3(x0 + dx, y0 + dy, z0 + dz, seed);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), fx), lerp(c(0, 1, 0), c(1, 1, 0), fx), fy),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), fx), lerp(c(0, 1, 1), c(1, 1, 1), fx), fy),
    fz
  );
}

/** Two-octave noise in [-1, 1]. Position-based, so duplicated seam vertices move together. */
function fbm(x: number, y: number, z: number, seed: number): number {
  const n = 0.65 * valueNoise3(x, y, z, seed) + 0.35 * valueNoise3(x * 2 + 17, y * 2 + 17, z * 2 + 17, seed);
  return n * 2 - 1;
}

/**
 * Displaces vertices in place: radial noise, then twist around Y, then bend along Y.
 * twist/bend are total radians across the part height; noise is a fraction of the part size.
 */
export function applyDeform(geometry: THREE.BufferGeometry, deform: PartDeform): void {
  const pos = geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!pos) return;
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) return;

  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const height = Math.max(size.y, 1e-4);
  const maxDim = Math.max(size.x, size.y, size.z, 1e-4);
  const twist = Number.isFinite(deform.twist) ? (deform.twist as number) : 0;
  const bend = Number.isFinite(deform.bend) ? (deform.bend as number) : 0;
  const noise = Number.isFinite(deform.noise) ? clamp(deform.noise as number, 0, 0.5) : 0;
  const seed = Number.isFinite(deform.seed) ? Math.floor(deform.seed as number) : 0;
  const bendActive = Math.abs(bend) > 1e-3;
  const radius = bendActive ? height / bend : 0;

  const v = new THREE.Vector3();
  const dir = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const t = (v.y - box.min.y) / height;

    if (noise > 0) {
      dir.copy(v).sub(center);
      const len = dir.length();
      if (len > 1e-6) {
        dir.divideScalar(len);
        const n = fbm((v.x / maxDim) * 3, (v.y / maxDim) * 3, (v.z / maxDim) * 3, seed);
        v.addScaledVector(dir, n * noise * maxDim);
      }
    }

    if (twist !== 0) {
      const angle = twist * (t - 0.5);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const dx = v.x - center.x;
      const dz = v.z - center.z;
      v.x = center.x + dx * cos - dz * sin;
      v.z = center.z + dx * sin + dz * cos;
    }

    if (bendActive) {
      const phi = (t * height) / radius;
      const d = v.x - center.x;
      v.x = center.x + radius - (radius - d) * Math.cos(phi);
      v.y = box.min.y + (radius - d) * Math.sin(phi);
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }

  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}

function buildLathe(part: PartGeometryInput): THREE.BufferGeometry {
  const profile = cleanPoints2(part.profile, 2) ?? DEFAULT_LATHE_PROFILE;
  const points = profile.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y));
  const geometry = new THREE.LatheGeometry(points, 32);
  geometry.center();
  return geometry;
}

function buildExtrude(part: PartGeometryInput): THREE.BufferGeometry {
  const outline = cleanPoints2(part.outline, 3) ?? DEFAULT_EXTRUDE_OUTLINE;
  const xs = outline.map((p) => p[0]);
  const ys = outline.map((p) => p[1]);
  const extent = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-3);
  const depth = clamp(part.depth ?? 0.2, 0.01, 10);
  const bevel = clamp(part.bevel ?? 0, 0, Math.min(extent * 0.25, depth * 0.5));
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 1,
  });
  geometry.center();
  return geometry;
}

function buildTube(part: PartGeometryInput): THREE.BufferGeometry {
  const points = cleanPoints3(part.path, 2) ?? DEFAULT_TUBE_PATH;
  const radius = clamp(part.radius ?? 0.05, 0.005, 2);
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.5);
  const tubular = Math.min(256, Math.max(8, points.length * 12));
  const radial = 10;
  const geometry = new THREE.TubeGeometry(curve, tubular, radius, radial, false);

  // `taper` is the end/start radius ratio. TubeGeometry lays out (tubular + 1) rings of (radial + 1) vertices.
  const endRatio = clamp(part.taper ?? 1, 0.05, 2);
  if (Math.abs(endRatio - 1) > 1e-3) {
    const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
    const ringSize = radial + 1;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const t = Math.floor(i / ringSize) / tubular;
      const s = 1 + (endRatio - 1) * t;
      const c = curve.getPointAt(t);
      v.fromBufferAttribute(pos, i).sub(c).multiplyScalar(s).add(c);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = true;
  }
  return geometry;
}

function buildMesh(part: PartGeometryInput): THREE.BufferGeometry {
  const data = part.mesh;
  if (!data || !Array.isArray(data.positions)) return fallbackBox();
  const positions = data.positions;
  if (positions.length < 9 || positions.length % 3 !== 0 || !positions.every((n) => Number.isFinite(n))) return fallbackBox();
  const vertexCount = positions.length / 3;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

  if (Array.isArray(data.indices) && data.indices.length >= 3) {
    const valid: number[] = [];
    const idx = data.indices;
    for (let i = 0; i + 2 < idx.length; i += 3) {
      const a = idx[i];
      const b = idx[i + 1];
      const c = idx[i + 2];
      const ok = [a, b, c].every((n) => Number.isInteger(n) && n >= 0 && n < vertexCount);
      if (ok) valid.push(a, b, c);
    }
    if (valid.length === 0) return fallbackBox();
    geometry.setIndex(valid);
  } else if (vertexCount % 3 !== 0) {
    return fallbackBox();
  }

  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds the geometry for one blueprint part.
 * Primitives are unit-sized and centered; lathe/extrude are re-centered on their bounding box;
 * tube/mesh keep their authored coordinates (relative to the part position).
 */
export function createPartGeometry(part: PartGeometryInput): THREE.BufferGeometry {
  const deformed = hasDeform(part.deform);
  const seg = deformed ? 8 : 1;
  let geometry: THREE.BufferGeometry;

  switch (part.shape) {
    case 'sphere':
      geometry = new THREE.SphereGeometry(0.5, 28, 20);
      break;
    case 'cylinder': {
      const topScale = Math.min(2, Math.max(0.05, part.taper ?? 1));
      geometry = new THREE.CylinderGeometry(0.5 * topScale, 0.5, 1, 28, deformed ? 12 : 1);
      break;
    }
    case 'cone':
      geometry = new THREE.ConeGeometry(0.5, 1, 28, deformed ? 12 : 1);
      break;
    case 'torus':
      geometry = new THREE.TorusGeometry(0.4, 0.12, 18, 42);
      break;
    case 'octahedron':
      geometry = new THREE.OctahedronGeometry(0.5, deformed ? 2 : 0);
      break;
    case 'dodecahedron':
      geometry = new THREE.DodecahedronGeometry(0.5, deformed ? 2 : 0);
      break;
    case 'capsule':
      geometry = new THREE.CapsuleGeometry(0.3, 0.4, 8, 18);
      break;
    case 'lathe':
      geometry = buildLathe(part);
      break;
    case 'extrude':
      geometry = buildExtrude(part);
      break;
    case 'tube':
      geometry = buildTube(part);
      break;
    case 'mesh':
      geometry = buildMesh(part);
      break;
    case 'box':
    default:
      geometry = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg);
      break;
  }

  if (deformed && part.deform) applyDeform(geometry, part.deform);
  return geometry;
}

function yRange(values: number[]): number {
  return Math.max(...values) - Math.min(...values);
}

/** Approximate world-space bottom of a part (ignores rotation, like the original estimate). */
export function estimatePartBottomY(
  part: Pick<AssetBlueprintPart, 'shape' | 'position' | 'scale' | 'profile' | 'outline' | 'path' | 'radius' | 'mesh'>
): number {
  const sy = Math.abs(part.scale[1]);
  const py = part.position[1];
  switch (part.shape) {
    case 'lathe': {
      const pts = cleanPoints2(part.profile, 2) ?? DEFAULT_LATHE_PROFILE;
      return py - sy * yRange(pts.map((p) => p[1])) * 0.5;
    }
    case 'extrude': {
      const pts = cleanPoints2(part.outline, 3) ?? DEFAULT_EXTRUDE_OUTLINE;
      return py - sy * yRange(pts.map((p) => p[1])) * 0.5;
    }
    case 'tube': {
      const pts = cleanPoints3(part.path, 2) ?? DEFAULT_TUBE_PATH;
      const minY = Math.min(...pts.map((p) => p[1]));
      return py + sy * (minY - clamp(part.radius ?? 0.05, 0.005, 2));
    }
    case 'mesh': {
      const positions = part.mesh?.positions;
      if (!Array.isArray(positions) || positions.length < 9 || positions.length % 3 !== 0) return py - sy * 0.5;
      let minY = Number.POSITIVE_INFINITY;
      for (let i = 1; i < positions.length; i += 3) {
        if (Number.isFinite(positions[i]) && positions[i] < minY) minY = positions[i];
      }
      return Number.isFinite(minY) ? py + sy * minY : py - sy * 0.5;
    }
    default:
      return py - sy * 0.5;
  }
}
